# Security Policy

## Supported versions

| Version | Supported |
|---|---|
| 0.1.x | Yes |
| Older | No |

## Reporting a vulnerability

Please do **not** open a public issue with exploit details.

Use GitHub private vulnerability reporting for this repository:

<https://github.com/Velubby/kelo/security/advisories/new>

If private reporting is unavailable, open a minimal public issue that only says
a security report is ready to share privately — do not include reproduction
steps, payloads, private keys, or personal data.

Please include, if you can:

- affected version and operating system;
- summary and impact;
- reproduction steps or proof of concept;
- the relevant file, endpoint, or update artifact.

## Scope notes

Particularly relevant areas are the Tauri updater signature flow, installer
behavior, local data import/export, and anything that could cause Kelo to load
untrusted data or execute unexpected code. Kelo is local-first: normal timer,
task, and stats use should not require network access except a user-initiated
update check.
