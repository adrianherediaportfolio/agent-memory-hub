# Agent Memory Hub

[English](README.md) · [Contribuir](CONTRIBUTING.md) · [Roadmap](ROADMAP.md) · [Seguridad](SECURITY.md) · [Cambios](CHANGELOG.md)

[![CI](https://github.com/adrianherediaportfolio/agent-memory-hub/actions/workflows/ci.yml/badge.svg)](https://github.com/adrianherediaportfolio/agent-memory-hub/actions/workflows/ci.yml)

> Sistema self-hosted de memoria persistente para agentes de IA de desarrollo. Los agentes recuerdan el contexto entre sesiones: decisiones de arquitectura, patrones del proyecto, bugs resueltos.

![Node.js](https://img.shields.io/badge/Node.js-20.19%2B-green)
![TypeScript](https://img.shields.io/badge/TypeScript-5.6-blue)
[![MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
![Version](https://img.shields.io/badge/Version-1.1.1-orange)

## Descripcion General

Agent Memory Hub proporciona **memoria persistente** para agentes de IA mediante una API REST y un servidor MCP integrado. Cualquier cliente compatible con MCP o API HTTP puede almacenar y recuperar contexto entre sesiones:

- **Decisiones de arquitectura** — Por que elegiste un patron o tecnologia especifica
- **Resoluciones de bugs** — Que causo un bug y como se soluciono
- **Convenciones del proyecto** — Reglas de nomenclatura, estilo de codigo, estructura de archivos
- **Notas de dependencias** — Problemas conocidos, restricciones de version, alternativas
- **Documentacion de API** — Endpoints internos, integraciones externas

### Caracteristicas Principales

- **Busqueda Semantica** — Encuentra memorias relevantes usando lenguaje natural con embeddings TF-IDF integrados
- **Aislamiento por Proyecto** — Organiza memorias por proyecto para separacion limpia
- **Sistema de Categorias** — 9 categorias integradas: architecture, pattern, bug, decision, convention, dependency, api, config, general
- **Puntuacion de Importancia** — Recuperacion basada en prioridad (escala 1-10)
- **Seguimiento de Accesos** — Rastrea automaticamente cuando y cuantas veces se accede a cada memoria
- **Decaimiento por Tiempo** — Las memorias recientes obtienen mayor puntuacion en busquedas
- **Endpoint de Contexto para Agentes** — `/context/:project_id` devuelve markdown formateado perfecto para consumo de LLMs
- **Sin APIs Externas** — Funciona offline con SQLite y embeddings integrados (no necesita API de OpenAI)
- **Docker Ready** — Despliegue con un solo comando con volumenes persistentes

## Ejemplo


### Ejemplo de solicitud y respuesta

```text
POST /api/v1/search
{
  "query": "auth middleware bug",
  "project_id": "uuid"
}

Respuesta:
{
  "query": "auth middleware bug",
  "count": 1,
  "results": [{
    "category": "bug",
    "title": "Fixed null pointer in auth middleware",
    "content": "The JWT verification was failing silently...",
    "importance": 9,
    "relevance_score": 0.847
  }]
}
```

## Inicio Rapido

### Con Docker (recomendado)

```bash
docker compose up -d
```

La API estara corriendo en `http://localhost:3000`.

### Sin Docker

```bash
# Instalar dependencias
npm ci

# Compilar
npm run build

# Iniciar
npm start
```

### Desarrollo

```bash
npm run dev    # Iniciar con hot reload
npm test       # Ejecutar tests
npm run lint   # Verificar codigo
```

## Referencia de API

URL base: `http://localhost:3000/api/v1`

### Health Check

```bash
GET /health
```

Devuelve estado del servidor, version, uptime y conteos.

### Proyectos

```bash
# Crear un proyecto
POST /projects
{ "name": "mi-app-web", "description": "Aplicacion web React" }

# Listar todos los proyectos
GET /projects

# Obtener un proyecto
GET /projects/:id

# Actualizar un proyecto
PUT /projects/:id

# Eliminar un proyecto (elimina memorias en cascada)
DELETE /projects/:id
```

### Memorias

```bash
# Crear una memoria
POST /memories
{
  "project_id": "uuid",
  "category": "architecture",
  "title": "Usar Patron Repository",
  "content": "Usamos el patron repository para la capa de acceso a datos...",
  "tags": ["arquitectura", "patron"],
  "importance": 8
}

# Listar memorias (con filtros opcionales)
GET /memories?project_id=uuid&category=bug&limit=20&offset=0

# Obtener una memoria (tambien rastrea acceso)
GET /memories/:id

# Actualizar una memoria
PUT /memories/:id

# Eliminar una memoria
DELETE /memories/:id
```

### Busqueda

```bash
# Busqueda semantica en memorias
POST /search
{
  "query": "fix de bug de autenticacion",
  "project_id": "uuid",
  "category": "bug",
  "limit": 10
}
```

Devuelve memorias ordenadas por relevancia con `relevance_score`.

### Contexto para Agentes

```bash
# Obtener contexto formateado para un agente (markdown)
GET /context/:project_id

# Obtener contexto JSON estructurado
GET /context/:project_id
Accept: application/json
```

Los límites de listado y contexto aceptan enteros entre 1 y 100. El desplazamiento del listado debe ser un entero seguro no negativo. Los parámetros admitidos inválidos o repetidos devuelven HTTP 400.

## Categorias de Memoria

| Categoria | Uso |
|---|---|
| `architecture` | Decisiones de diseno de sistema, elecciones de stack |
| `pattern` | Patrones de diseno, patrones de codigo utilizados |
| `bug` | Reportes de bugs y sus resoluciones |
| `decision` | Decisiones de producto/tecnicas con justificacion |
| `convention` | Estandares de codigo, reglas de nomenclatura |
| `dependency` | Notas de paquetes, restricciones de version |
| `api` | Documentacion de API interna/externa |
| `config` | Notas de configuracion, setup de entorno |
| `general` | Todo lo demas |

## MCP (Model Context Protocol)

Consulta la [guía de inicio rápido de MCP (en inglés)](docs/mcp-quickstart.md) para un ejemplo completo y una prueba reproducible del protocolo.

Compila el proyecto antes de conectar un cliente MCP:

```bash
npm ci
npm run build
```

### Claude Code

```bash
claude mcp add agent-memory-hub -e DB_PATH=/abs/path/memory.db -- node /abs/path/dist/mcp.js
```

### Cursor

Añade esta configuración a `.cursor/mcp.json`:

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

### Otros clientes MCP

Usa esta configuración `mcpServers`:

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

El servidor ofrece `list_projects`, `create_project`, `remember`, `recall`, `get_context`, `update_memory` y `forget`. La API REST y el servidor MCP comparten la base SQLite si usan el mismo `DB_PATH`.

## Configuración

| Variable | Valor predeterminado | Descripción |
|---|---|---|
| `PORT` | `3000` | Puerto del servidor |
| `DB_PATH` | `./memory.db` | Ruta del archivo SQLite |
| `API_KEY` | Sin definir | Clave opcional para las rutas REST, excepto `GET /health`. Envíala como `Authorization: Bearer <key>` o `X-API-Key: <key>`. |

## Stack Tecnologico

- **Runtime**: Node.js 20.19+ (22.12+ recommended)
- **Lenguaje**: TypeScript 5.6
- **Framework**: Express.js
- **Base de datos**: SQLite (via better-sqlite3)
- **Embeddings**: TF-IDF integrado (sin API externa)
- **Validacion**: Zod
- **Testing**: Vitest + Supertest
- **Contenedor**: Docker + Docker Compose


## Uso seguro

El servidor HTTP escucha en todas las interfaces y no exige clave si `API_KEY` está vacío. Limita el acceso a localhost o una red de confianza; con Docker publica `127.0.0.1:3000:3000`. Para acceso remoto configura una clave fuerte y HTTPS mediante un proxy. La clave REST no protege el proceso MCP local, que accede directamente a SQLite. No almacenes secretos ni datos personales en memorias. Consulta [arquitectura y operación](docs/architecture.md).

## Licencia

Código original bajo [MIT](LICENSE). Las dependencias conservan sus propias licencias.
