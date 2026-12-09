import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

function getToolText(result: { content: unknown }): string {
  const blocks = result.content as Array<{ type: string; text?: string }>;
  return blocks[0]?.text ?? "";
}

describe("MCP server", () => {
  let testDirectory: string;
  let client: Client;
  let closeServer: () => Promise<void>;
  let closeDatabase: () => void;

  beforeEach(async () => {
    testDirectory = fs.mkdtempSync(
      path.join(os.tmpdir(), "agent-memory-hub-mcp-")
    );
    process.env.DB_PATH = path.join(testDirectory, "test.db");
    vi.resetModules();

    const [{ createMcpServer }, database] = await Promise.all([
      import("../mcp"),
      import("../database"),
    ]);
    closeDatabase = database.closeDatabase;

    const [clientTransport, serverTransport] =
      InMemoryTransport.createLinkedPair();
    const server = createMcpServer();
    await server.connect(serverTransport);

    client = new Client({ name: "agent-memory-hub-test", version: "1.0.0" });
    await client.connect(clientTransport);
    closeServer = () => server.close();
  });

  afterEach(async () => {
    await client.close();
    await closeServer();
    closeDatabase();
    fs.rmSync(testDirectory, { recursive: true, force: true });
  });

  it("lists the registered tools", async () => {
    const result = await client.listTools();

    expect(result.tools.map((tool) => tool.name)).toEqual([
      "list_projects",
      "create_project",
      "remember",
      "recall",
      "get_context",
      "update_memory",
      "forget",
    ]);
  });

  it("creates, recalls, formats, updates, and forgets memories", async () => {
    const projectResult = await client.callTool({
      name: "create_project",
      arguments: { name: "MCP test project", description: "Test context" },
    });
    const project = JSON.parse(getToolText(projectResult));
    const memoryResult = await client.callTool({
      name: "remember",
      arguments: {
        project_id: project.id,
        title: "Use safe migrations",
        content: "Apply additive database migrations before removing columns.",
        category: "decision",
        tags: ["sqlite", "migrations"],
        importance: 8,
      },
    });
    const memory = JSON.parse(getToolText(memoryResult));

    const recallResult = await client.callTool({
      name: "recall",
      arguments: { query: "safe migrations", project_id: project.id },
    });
    const recalled = JSON.parse(getToolText(recallResult));
    expect(recalled[0].id).toBe(memory.id);
    expect(recalled[0].score).toBeGreaterThan(0);

    const contextResult = await client.callTool({
      name: "get_context",
      arguments: { project_id: project.id },
    });
    expect(getToolText(contextResult)).toContain("# Project: MCP test project");
    expect(getToolText(contextResult)).toContain("Use safe migrations");

    const updateResult = await client.callTool({
      name: "update_memory",
      arguments: { memory_id: memory.id, title: "Use safe schema migrations" },
    });
    expect(JSON.parse(getToolText(updateResult)).title).toBe(
      "Use safe schema migrations"
    );

    const forgetResult = await client.callTool({
      name: "forget",
      arguments: { memory_id: memory.id },
    });
    expect(forgetResult.isError).toBeUndefined();

    const recallAfterForget = await client.callTool({
      name: "recall",
      arguments: { query: "safe migrations", project_id: project.id },
    });
    expect(JSON.parse(getToolText(recallAfterForget))).toEqual([]);
  });

  it("returns a tool error for an unknown project", async () => {
    const result = await client.callTool({
      name: "remember",
      arguments: {
        project_id: "00000000-0000-0000-0000-000000000000",
        title: "Unknown project",
        content: "This should not be saved.",
      },
    });

    expect(result.isError).toBe(true);
    expect(getToolText(result)).toContain("Unknown project");
  });

  it("returns a tool error for an unknown memory", async () => {
    const result = await client.callTool({
      name: "forget",
      arguments: {
        memory_id: "00000000-0000-0000-0000-000000000000",
      },
    });

    expect(result.isError).toBe(true);
    expect(getToolText(result)).toContain("Unknown memory");
  });
});
