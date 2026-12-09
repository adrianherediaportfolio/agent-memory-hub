# Roadmap

The project aims to give coding agents durable, local-first memory without a paid external model. This roadmap is a proposal, not a release promise. Each item has acceptance criteria in its issue and should be delivered through an independently reviewed PR.

| Priority | Work | Issue |
| --- | --- | --- |
| P0 | Validate REST query parameters and error handling | [#8](https://github.com/adrianherediaportfolio/agent-memory-hub/issues/8) |
| P0 | Secure self-hosted deployments by default | [#9](https://github.com/adrianherediaportfolio/agent-memory-hub/issues/9) |
| P1 | Portable project backup and restore | [#10](https://github.com/adrianherediaportfolio/agent-memory-hub/issues/10) |
| P1 | Reproducible retrieval quality benchmarks | [#11](https://github.com/adrianherediaportfolio/agent-memory-hub/issues/11) |
| P1 | Compiled MCP integration smoke tests | [#12](https://github.com/adrianherediaportfolio/agent-memory-hub/issues/12) |

## Future exploration

- Optional local embedding providers, compared against the TF-IDF baseline.
- Memory deduplication and user-controlled retention.
- Read-only dashboard and audit history.
- OpenAPI specification and generated client examples.

## Definition of done

Issue linked; regression tests added; lint/typecheck/build/test pass; Docker smoke test passes; documentation updated; no real user data in fixtures. Review security and backward compatibility before merging. Priorities may change with community feedback.
