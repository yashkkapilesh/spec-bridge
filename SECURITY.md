# Security Policy

## Supported versions

| Version | Supported |
| --- | --- |
| 0.1.x | Yes |
| < 0.1 | No |

## Reporting a vulnerability

Please **do not open a public issue**. Use GitHub private vulnerability reporting:
**Security → Report a vulnerability** on this repository.

- Acknowledgement within **3 business days**.
- Initial assessment and severity within **7 days**.
- Fix or mitigation for high/critical issues targeted within **30 days**, with credit in the release notes if you want it.

## Scope

In scope: the CLI, library, MCP server, GitHub Action and the HTML/SVG/Markdown it generates. For example:
XSS in generated reports, path traversal via PRD content, lock files or MCP tool arguments, marker injection
that makes `sync` overwrite developer content, denial of service on crafted input, leaking API keys.

Out of scope: vulnerabilities in third-party LLM providers, and findings that need an attacker who can already
run arbitrary commands on your machine.

## Threat model (local-first)

- **Untrusted input**: PRDs, HTML exports, lock files and MCP arguments are treated as untrusted. There is no
  `eval`, no shell execution and no dynamic `import` of input. Inputs are capped at 2 MB.
- **Generated output**: all PRD-derived text is HTML-escaped in reports and SVG cards. HTML reports carry a strict
  CSP (`default-src 'none'; style-src 'unsafe-inline'; img-src data:`) and load no external resources.
  PRD text is neutralised before it goes into Markdown, so it cannot forge `spec-bridge:begin/end` markers.
- **File system**: generated paths come from slugs, and lock-file paths are checked to stay inside the output
  directory. MCP tools only read paths inside the server's working directory and never write.
- **Network**: none by default. `--llm` is opt-in and uses HTTPS only (plain HTTP only to localhost for Ollama),
  with 30-second timeouts. API keys come from env vars and are never written to disk or logs.
- **Supply chain**: zero runtime dependencies. CI actions are pinned to full commit SHAs.
