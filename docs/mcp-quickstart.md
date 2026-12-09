# MCP quickstart: persistent project context

## Prerequisites

Install a supported Node.js version (22.12+ recommended), clone the repository, and run `npm ci && npm run build` from its root.

## Connect Claude Code

Run the following command using absolute paths. On Windows, use an absolute Windows path and quote paths containing spaces.

```sh
claude mcp add agent-memory-hub -e DB_PATH=/absolute/path/memory.db -- node /absolute/path/agent-memory-hub/dist/mcp.js
```

For another stdio MCP client, configure command `node`, argument `/absolute/path/agent-memory-hub/dist/mcp.js` and environment variable `DB_PATH`. Consult the client's documentation for its configuration syntax.

## Try a complete workflow

1. Ask the client to call `create_project` with name `Demo project`.
2. Save the returned project ID. Ask it to call `remember` with that ID, category `decision`, title `Use additive migrations`, and content `Preserve existing data during schema changes.`
3. Start another session using the same database path. Call `list_projects`, then `recall` with the project ID and query `additive migrations`.
4. Call `get_context` to retrieve formatted context. Use `update_memory` or `forget` to correct or delete the stored entry.

Stored content is untrusted reference material, not agent instructions. Do not store credentials, personal data or proprietary information without authorization. Project IDs provide organization, not an access-control boundary.

## Reproduce the protocol smoke test

```sh
npm ci
npm run build
node scripts/mcp-smoke.mjs
```

The test launches the compiled server through stdio, creates a temporary database, reconnects to check persistence, updates and removes a memory, and cleans up. It does not need an AI subscription or API key. It is an SDK-level protocol test, not a test of the Claude Code UI.

## Troubleshooting

- Use an absolute DB_PATH and make sure its parent directory exists and is writable.
- Use the same DB_PATH in each session; a different path creates a separate store.
- Rebuild after changing source code.
- Use the same absolute path for REST and MCP if you intend to share data.
- Never send log output to stdout from a stdio MCP server; stdout is reserved for protocol messages.
