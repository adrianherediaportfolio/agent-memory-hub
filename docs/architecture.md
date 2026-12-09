# Architecture and operations

REST clients → Express routes → Zod validation / store → SQLite (WAL).
MCP clients → stdio server → same store → SQLite.

The REST API and MCP share project and memory records when DB_PATH points to the same database. TF-IDF retrieval is local, with importance and recency ranking. This is logical project grouping, not a security boundary.

## Local quickstart

Use a supported Node version (22.12+ recommended), run npm ci, npm run build, then npm start. Set DB_PATH to an absolute writable path if you need to share the database with an MCP process. Supply environment variables explicitly (the example file is documentation, not automatically loaded by Node).

Health: GET http://localhost:3000/api/v1/health.
REST resources: see the README. For MCP run node dist/mcp.js; stdout belongs to the protocol.

## Deployment and recovery

Set API_KEY through a secret/environment mechanism for non-local access, put HTTP behind TLS, and restrict trusted users and network exposure. Docker's default published port is accessible beyond localhost unless restricted. Do not expose unauthenticated service publicly.

SQLite uses WAL. Stop all writers before copying the database and associated WAL state, or use a SQLite-aware backup procedure. Verify restores to a separate directory before replacing live data. Keep backups private.

## Troubleshooting

If npm ci fails building better-sqlite3, use a supported Node version and install the platform's native build toolchain. If MCP and REST show different records, verify their absolute DB_PATH and file permissions. If REST returns 401, check the Authorization or X-API-Key header. Never paste actual keys into logs.
