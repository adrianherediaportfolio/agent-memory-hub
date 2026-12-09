import { Router, Request, Response } from "express";
import { VERSION } from "./version";
import { timingSafeEqual } from "node:crypto";
import { z } from "zod/v3";
import { MemoryCategory } from "./types";
import { formatProjectContext } from "./context";
import {
  createProject,
  getProject,
  listProjects,
  updateProject,
  deleteProject,
  createMemory,
  getMemory,
  listMemories,
  updateMemory,
  deleteMemory,
  searchMemories,
  getStats,
} from "./store";
import {
  CreateProjectSchema,
  UpdateProjectSchema,
  CreateMemorySchema,
  UpdateMemorySchema,
  SearchQuerySchema,
} from "./types";

const router = Router();

const integerQuery = z.string().regex(/^\d+$/).transform(Number);
const limitQuery = integerQuery.pipe(z.number().int().min(1).max(100));
const offsetQuery = integerQuery.pipe(z.number().int().min(0).max(Number.MAX_SAFE_INTEGER));
const ContextQuerySchema = z.object({
  category: MemoryCategory.optional(),
  limit: limitQuery.optional(),
});
const ListQuerySchema = ContextQuerySchema.extend({
  project_id: z.string().uuid().optional(),
  offset: offsetQuery.optional(),
});

const UuidParamSchema = z.string().uuid();

function parseUuidParam(raw: unknown, res: Response): string | null {
  const parsed = UuidParamSchema.safeParse(raw);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues });
    return null;
  }
  return parsed.data;
}

function isUniqueConstraintError(err: unknown): boolean {
  return err instanceof Error && err.message.includes("UNIQUE constraint");
}

// ── Health ──

router.get("/health", (_req: Request, res: Response) => {
  const stats = getStats();
  res.json({
    status: "healthy",
    version: VERSION,
    uptime: process.uptime(),
    ...stats,
  });
});

router.use((req: Request, res: Response, next) => {
  const apiKey = process.env.API_KEY;
  if (apiKey === undefined || apiKey.trim() === "") {
    next();
    return;
  }

  const expected = Buffer.from(apiKey, "utf8");
  const bearer = req
    .get("authorization")
    ?.match(/^Bearer\s+(.+)$/i)?.[1];
  const candidates = [bearer, req.get("x-api-key")];
  const authorized = candidates.some((candidate) => {
    if (!candidate) return false;
    const provided = Buffer.from(candidate, "utf8");
    return (
      provided.length === expected.length &&
      timingSafeEqual(provided, expected)
    );
  });

  if (!authorized) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  next();
});

// ── Projects ──

router.post("/projects", (req: Request, res: Response) => {
  const parsed = CreateProjectSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues });
    return;
  }

  try {
    const project = createProject(parsed.data.name, parsed.data.description);
    res.status(201).json(project);
  } catch (err: unknown) {
    if (isUniqueConstraintError(err)) {
      res.status(409).json({ error: "Project with this name already exists" });
      return;
    }
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/projects", (_req: Request, res: Response) => {
  const projects = listProjects();
  res.json(projects);
});

router.get("/projects/:id", (req: Request, res: Response) => {
  const id = parseUuidParam(req.params.id, res);
  if (!id) return;
  const project = getProject(id);
  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }
  res.json(project);
});

router.put("/projects/:id", (req: Request, res: Response) => {
  const id = parseUuidParam(req.params.id, res);
  if (!id) return;

  const parsed = UpdateProjectSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues });
    return;
  }

  try {
    const project = updateProject(id, parsed.data);
    if (!project) {
      res.status(404).json({ error: "Project not found" });
      return;
    }
    res.json(project);
  } catch (err: unknown) {
    if (isUniqueConstraintError(err)) {
      res.status(409).json({ error: "Project with this name already exists" });
      return;
    }
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/projects/:id", (req: Request, res: Response) => {
  const id = parseUuidParam(req.params.id, res);
  if (!id) return;
  const deleted = deleteProject(id);
  if (!deleted) {
    res.status(404).json({ error: "Project not found" });
    return;
  }
  res.status(204).send();
});

// ── Memories ──

router.post("/memories", (req: Request, res: Response) => {
  const parsed = CreateMemorySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues });
    return;
  }

  const project = getProject(parsed.data.project_id);
  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }

  const memory = createMemory(parsed.data);
  res.status(201).json(memory);
});

router.get("/memories", (req: Request, res: Response) => {
  const parsed = ListQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues });
    return;
  }
  const memories = listMemories(parsed.data);
  res.json(memories);
});

router.get("/memories/:id", (req: Request, res: Response) => {
  const memId = parseUuidParam(req.params.id, res);
  if (!memId) return;
  const memory = getMemory(memId);
  if (!memory) {
    res.status(404).json({ error: "Memory not found" });
    return;
  }
  res.json(memory);
});

router.put("/memories/:id", (req: Request, res: Response) => {
  const memId = parseUuidParam(req.params.id, res);
  if (!memId) return;

  const parsed = UpdateMemorySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues });
    return;
  }

  const memory = updateMemory(memId, parsed.data);
  if (!memory) {
    res.status(404).json({ error: "Memory not found" });
    return;
  }
  res.json(memory);
});

router.delete("/memories/:id", (req: Request, res: Response) => {
  const memId = parseUuidParam(req.params.id, res);
  if (!memId) return;
  const deleted = deleteMemory(memId);
  if (!deleted) {
    res.status(404).json({ error: "Memory not found" });
    return;
  }
  res.status(204).send();
});

// ── Search ──

router.post("/search", (req: Request, res: Response) => {
  const parsed = SearchQuerySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues });
    return;
  }

  const results = searchMemories(parsed.data);
  res.json({
    query: parsed.data.query,
    count: results.length,
    results: results.map((r) => ({
      ...r.memory,
      relevance_score: Math.round(r.score * 1000) / 1000,
    })),
  });
});

// ── Context (for agents) ──

router.get("/context/:project_id", (req: Request, res: Response) => {
  const projectId = parseUuidParam(req.params.project_id, res);
  if (!projectId) return;
  const project = getProject(projectId);
  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }

  const parsed = ContextQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues });
    return;
  }
  const memories = listMemories({
    project_id: projectId,
    category: parsed.data.category,
    limit: parsed.data.limit ?? 10,
  });

  const contextText = formatProjectContext(project, memories);

  if (req.accepts(["text/markdown", "application/json"]) === "application/json") {
    res.json({ project, memories, context: contextText });
  } else {
    res.type("text/markdown").send(contextText);
  }
});

export default router;
