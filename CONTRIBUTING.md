# Contributing to Agent Memory Hub

Contributions are welcome! Start with the [roadmap](ROADMAP.md) or open an issue to discuss a change. For vulnerabilities follow [SECURITY.md](SECURITY.md), not a public issue.

## Local development

Use Node.js 22.12+ (or a supported newer LTS), npm and optionally Docker. Fork and clone the repository, then:

```sh
npm ci
npm run typecheck
npm run lint
npm test
npm run build
npm run dev
```

Create a branch from main, use focused commits, and add tests for behavior changes. For database tests use a temporary DB_PATH; never commit real memory databases, tokens or private project context.

## Pull requests

- Describe the problem, solution and any compatibility impact.
- Link the relevant issue; include reproducible test steps and actual results.
- Update both README languages and configuration examples when behavior changes.
- Keep changes small, avoid unnecessary dependencies and preserve existing REST/MCP contracts unless explicitly agreed.
- Wait for CI (typecheck, lint, tests, build and Docker smoke test) and address review feedback.

By submitting contributions you agree to license your original contribution under MIT and confirm that you have the right to submit it. Preserve third-party notices and identify any externally sourced code or assets. Be respectful and constructive.
