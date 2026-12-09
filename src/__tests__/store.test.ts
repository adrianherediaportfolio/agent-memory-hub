import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type StoreModule = typeof import("../store");
type DatabaseModule = typeof import("../database");

describe("Store", () => {
  const originalDbPath = process.env.DB_PATH;
  let testDir: string;
  let store: StoreModule;
  let database: DatabaseModule;

  beforeEach(async () => {
    testDir = fs.mkdtempSync(path.join(os.tmpdir(), "agent-memory-hub-store-"));
    process.env.DB_PATH = path.join(testDir, "store.db");
    vi.resetModules();
    [store, database] = await Promise.all([
      import("../store"),
      import("../database"),
    ]);
  });

  afterEach(() => {
    database.closeDatabase();
    fs.rmSync(testDir, { recursive: true, force: true });
    if (originalDbPath === undefined) {
      delete process.env.DB_PATH;
    } else {
      process.env.DB_PATH = originalDbPath;
    }
  });

  it("creates, lists, updates, and cascade-deletes projects", () => {
    const project = store.createProject("My Project", "A test project");
    expect(project.name).toBe("My Project");
    expect(project.description).toBe("A test project");

    expect(() => store.createProject("My Project")).toThrow();

    const updated = store.updateProject(project.id, {
      description: "Updated",
    });
    expect(updated?.description).toBe("Updated");
    expect(store.listProjects()).toHaveLength(1);

    store.createMemory({
      project_id: project.id,
      category: "general",
      title: "Cascade memory",
      content: "Should be removed when project is deleted",
      tags: ["test"],
      importance: 5,
    });

    expect(store.deleteProject(project.id)).toBe(true);
    expect(store.getProject(project.id)).toBeNull();
    expect(store.listMemories({ project_id: project.id })).toHaveLength(0);
  });

  it("creates, filters, updates, searches, and deletes memories", () => {
    const project = store.createProject("Memory Project");

    const arch = store.createMemory({
      project_id: project.id,
      category: "architecture",
      title: "Use Repository Pattern",
      content: "Abstract database access behind repository functions.",
      tags: ["architecture", "sqlite"],
      importance: 8,
    });

    const bug = store.createMemory({
      project_id: project.id,
      category: "bug",
      title: "Fix auth token check",
      content: "Reject empty bearer tokens in auth middleware.",
      tags: ["auth", "security"],
      importance: 6,
    });

    const bugs = store.listMemories({
      project_id: project.id,
      category: "bug",
    });
    expect(bugs).toHaveLength(1);
    expect(bugs[0].id).toBe(bug.id);

    const updated = store.updateMemory(arch.id, { importance: 10 });
    expect(updated?.importance).toBe(10);

    const firstRead = store.getMemory(bug.id);
    const secondRead = store.getMemory(bug.id);
    expect(firstRead).not.toBeNull();
    expect(secondRead).not.toBeNull();
    expect(secondRead!.access_count).toBe(firstRead!.access_count + 1);

    const results = store.searchMemories({
      query: "repository database",
      project_id: project.id,
      tags: ["sqlite"],
      min_importance: 7,
    });
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].memory.id).toBe(arch.id);

    expect(store.getStats()).toEqual({
      project_count: 1,
      memory_count: 2,
    });

    expect(store.deleteMemory(bug.id)).toBe(true);
    expect(store.getMemory(bug.id)).toBeNull();
  });
});
