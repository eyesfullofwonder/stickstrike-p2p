# Security Policy

## Reporting a Vulnerability

If you discover a security issue in Stick Strike, please report it responsibly by opening a private security advisory on GitHub (or contacting the repository maintainers directly) instead of posting sensitive details in a public issue.

## Scope & Secrets

- Do **not** commit `.env` files, API tokens, or local Cloudflare credentials (`cf-signal/.dev.vars`).
- Official release builds are produced via GitHub Actions from the public source code in this repository.
