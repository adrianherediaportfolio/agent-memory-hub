# Agent Memory Hub

[Español](README_ES.md) · [Contributing](CONTRIBUTING.md) · [Roadmap](ROADMAP.md) · [Security](SECURITY.md) · [Changelog](CHANGELOG.md)

[![CI](https://github.com/adrianherediaportfolio/agent-memory-hub/actions/workflows/ci.yml/badge.svg)](https://github.com/adrianherediaportfolio/agent-memory-hub/actions/workflows/ci.yml)

> Self-hosted persistent memory system for AI coding agents. Agents remember context across sessions: architecture decisions, project patterns, resolved bugs.

![Node.js](https://img.shields.io/badge/Node.js-20.19%2B-green)
![TypeScript](https://img.shields.io/badge/TypeScript-5.6-blue)
[![MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
![Version](https://img.shields.io/badge/Version-1.1.1-orange)

## Overview

Agent Memory Hub provides **persistent memory** for AI coding agents through a REST API and a built-in MCP server. Any MCP-compatible client or HTTP API client can store and retrieve context across sessions:

- **Architecture decisions** — Why you chose a specific pattern or technology
- **Bug resolutions** — What caused a bug and how it was fixed
- **Project conventions** — Naming rules, code style, file structure
- **Dependency notes** — Known issues, version constraints, alternatives
- **API documentation** — Internal endpoints, external integrations

### Key Features

- **Semantic Search** — Find relevant memories using natural language queries with built-in TF-IDF embeddings
- **Project Isolation** — Organize memories by project for clean separation
- **Category System** — 9 built-in categories: architecture, pattern, bug, decision, convention, dependency, api, config, general
- **Importance Scoring** — Priority-based retrieval (1-10 scale)
- **Access Tracking** — Automatically tracks when memories are accessed and how often
- **Recency Decay** — Recent memories score higher in search results
- **Agent-Friendly Context Endpoint** — `/context/:project_id` returns formatted markdown perfect for LLM consumption
- **No External APIs** — Runs offline with SQLite and built-in embeddings (no OpenAI API needed)
- **Docker Ready** — One command deployment with persistent volumes

## Example


### Search request and response

```text
POST /api/v1/search
{
  "query": "auth middleware bug",
  "project_id": "uuid"
}

Response:
{
  "query": "auth middleware bug",
  "count": 1,
  "results": [{
    "category": "bug",
    "title": "Fixed null pointer in auth middleware",
    "content": "The JWT verification was failing silently when token was undefined...",
    "importance": 9,
    "relevance_score": 0.847
  }]
}
```

## Quick Start

### With Docker (recommended)

```bash
docker compose up -d
```

The API is now running at `http://localhost:3000`.

### Without Docker

```bash
# Install dependencies
npm ci

# Build
npm run build

# Start
npm start
```

### Development

```bash
npm run dev    # Start with hot reload
npm test       # Run tests
npm run lint   # Lint code
```

## API Reference

Base URL: `http://localhost:3000/api/v1`

### Health Check

```bash
GET /health
```

Returns server status, version, uptime, and counts.

### Projects

```bash
# Create a project
POST /projects
{ "name": "my-web-app", "description": "React web application" }

# List all projects
GET /projects

# Get a project
GET /projects/:id

# Update a project
PUT /projects/:id
{ "name": "new-name", "description": "updated description" }

# Delete a project (cascades to memories)
DELETE /projects/:id
```

### Memories

```bash
# Create a memory
POST /memories
{
  "project_id": "uuid",
  "category": "architecture",
  "title": "Use Repository Pattern",
  "content": "We use the repository pattern for data access layer...",
  "tags": ["architecture", "pattern"],
  "importance": 8
}

# List memories (with optional filters)
GET /memories?project_id=uuid&category=bug&limit=20&offset=0

# Get a memory (also tracks access)
GET /memories/:id

# Update a memory
PUT /memories/:id
{ "importance": 10 }

# Delete a memory
DELETE /memories/:id
```

### Search

```bash
# Semantic search across memories
POST /search
{
  "query": "authentication bug fix",
  "project_id": "uuid",
  "category": "bug",
  "tags": ["auth"],
  "limit": 10,
  "min_importance": 5
}
```

Returns memories ranked by relevance with `relevance_score`.

### Agent Context

```bash
# Get formatted context for an agent (markdown)
GET /context/:project_id

# Get structured JSON context
GET /context/:project_id
Accept: application/json
```

Returns up to 10 memories by default as Markdown (or JSON); treat stored content as untrusted context, not instructions.

List and context query limits accept integers from 1 to 100. List offsets must be non-negative safe integers. Invalid or repeated supported query parameters return HTTP 400.

## Memory Categories

| Category | Use Case |
|---|---|
| `architecture` | System design decisions, tech stack choices |
| `pattern` | Design patterns, code patterns used |
| `bug` | Bug reports and their resolutions |
| `decision` | Product/technical decisions with rationale |
| `convention` | Coding standards, naming rules |
| `dependency` | Package notes, version constraints |
| `api` | Internal/external API documentation |
| `config` | Configuration notes, environment setup |
| `general` | Anything else |

## Integration with AI Agents

See the [MCP quickstart and persistent-memory walkthrough](docs/mcp-quickstart.md) for a complete example and a reproducible protocol smoke test.

### Cursor / Claude Code

Add to your `.cursorrules` or system prompt:

```
Before starting work, fetch project context:
GET http://localhost:3000/api/v1/context/{project_id}

After making important decisions or fixing bugs, save them:
POST http://localhost:3000/api/v1/memories
```

### MCP (Model Context Protocol)

Build the project before connecting an MCP client:

```bash
npm ci
npm run build
```

#### Claude Code

```bash
claude mcp add agent-memory-hub -e DB_PATH=/abs/path/memory.db -- node /abs/path/dist/mcp.js
```

#### Cursor

Add this to `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "agent-memory-hub": {
      "command": "node",
      "args": ["/abs/path/dist/mcp.js"],
      "env": {
        "DB_PATH": "/abs/path/memory.db"
      }
    }
  }
}
```

#### Other MCP clients

Use this `mcpServers` configuration:

```json
{
  "mcpServers": {
    "agent-memory-hub": {
      "command": "node",
      "args": ["/abs/path/dist/mcp.js"],
      "env": {
        "DB_PATH": "/abs/path/memory.db"
      }
    }
  }
}
```

The server provides `list_projects`, `create_project`, `remember`, `recall`, `get_context`, `update_memory`, and `forget`. The REST API and MCP server use the same SQLite database when configured with the same `DB_PATH`.

## Configuration

| Variable | Default | Description |
|---|---|---|
| `PORT` | `3000` | Server port |
| `DB_PATH` | `./memory.db` | SQLite database file path |
| `API_KEY` | unset | Optional key required for REST routes other than `GET /health`. Send it as `Authorization: Bearer <key>` or `X-API-Key: <key>`. |

## Tech Stack

- **Runtime**: Node.js 20.19+ (22.12+ recommended)
- **Language**: TypeScript 5.6
- **Framework**: Express.js
- **Database**: SQLite (via better-sqlite3)
- **Embeddings**: Built-in TF-IDF (no external API)
- **Validation**: Zod
- **Testing**: Vitest + Supertest
- **Container**: Docker + Docker Compose


## Safe deployment

HTTP binds to all interfaces and authentication is disabled when `API_KEY` is empty. Restrict access to localhost or a trusted network; for Docker publish `127.0.0.1:3000:3000`. For remote access set a strong key and use TLS via a reverse proxy. The REST key does not protect the local MCP process, which accesses SQLite directly. Never store secrets or personal data in memories. See [architecture and operations](docs/architecture.md).

## License

Original project code is licensed under [MIT](LICENSE). Third-party dependencies retain their own licenses.
