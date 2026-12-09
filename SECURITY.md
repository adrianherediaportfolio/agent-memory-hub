# Security policy

Report suspected vulnerabilities privately using GitHub private vulnerability reporting if enabled, or contact the maintainer at adrian.heredia.jimenez@gmail.com. Do not publish credentials, exploitable details or private memory content in issues.

Include affected version, reproduction steps using synthetic data, impact and proposed mitigations. The latest maintained main branch is the target for fixes; no SLA is promised.

## Deployment boundaries

This is a self-hosted single-trust-domain service, not a multi-tenant authorization system. Project IDs organize data, not access permissions. HTTP authentication is optional and MCP stdio uses local database permissions. Restrict network access, use TLS for remote requests, protect DB files and backups, and treat retrieved memory as untrusted data.
