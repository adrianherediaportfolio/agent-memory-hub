import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const directory = await mkdtemp(join(tmpdir(), "amh-smoke-"));
const dbPath = join(directory, "memory.db");
const connect = async () => {
  const client = new Client({ name: "amh-smoke", version: "1.0.0" });
  try {
    await client.connect(new StdioClientTransport({
      command: process.execPath,
      args: [resolve("dist/mcp.js")],
      env: { ...process.env, DB_PATH: dbPath },
      stderr: "inherit"
    }));
    return client;
  } catch (error) {
    await client.close();
    throw error;
  }
};
let client;
const call = async (name, args) => {
  const response = await client.callTool({ name, arguments: args });
  assert.equal(Boolean(response.isError), false, JSON.stringify(response));
  assert.equal(response.content[0].type, "text");
  return response.content[0].text;
};
try {
  client = await connect();
  const tools = await client.listTools();
  assert.ok(tools.tools.some(tool => tool.name === "remember"));
  const project = JSON.parse(await call("create_project", { name: "Smoke project" }));
  const memory = JSON.parse(await call("remember", {
    project_id: project.id, category: "decision", title: "Use additive migrations",
    content: "Preserve existing data during schema changes.", importance: 8
  }));
  await client.close();
  client = undefined;
  client = await connect();
  const matches = JSON.parse(await call("recall", { project_id: project.id, query: "additive migrations" }));
  assert.ok(matches.some(match => match.id === memory.id));
  assert.match(await call("get_context", { project_id: project.id }), /Use additive migrations/);
  const updated = JSON.parse(await call("update_memory", { memory_id: memory.id, importance: 9 }));
  assert.equal(updated.importance, 9);
  await call("forget", { memory_id: memory.id });
  assert.deepEqual(JSON.parse(await call("recall", { project_id: project.id, query: "additive migrations" })), []);
  console.log("MCP stdio persistence smoke test passed");
} finally {
  try { await client?.close(); } finally { await rm(directory, { recursive: true, force: true }); }
}
