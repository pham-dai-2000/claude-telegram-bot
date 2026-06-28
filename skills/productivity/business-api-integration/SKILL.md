---
name: business-api-integration
description: Integrate business/SaaS APIs such as POS, CRM, commerce, and reporting systems via authenticated HTTP calls.
platforms: [linux, macos, windows]
created_by: agent
---

# Business API Integration

Use this skill when connecting Hermes to an external business system API: POS, CRM, ecommerce, inventory, accounting, reporting dashboards, or other SaaS tools.

## Workflow

1. **Identify the minimal read endpoint first.** Prefer a low-risk endpoint such as `GET /shops`, `GET /me`, `GET /accounts`, or `GET /health` before touching orders, customers, or write APIs.
2. **Keep credentials out of chat and code.** Store secrets in Hermes `.env` using provider-specific env vars, then verify by printing only booleans or redacted prefixes.
3. **Make one real probe.** Call the endpoint with the provided credential and capture:
   - HTTP status
   - `success` / error fields
   - top-level JSON shape
   - stable IDs needed for later calls
4. **Summarize without dumping sensitive business data.** For lists of shops, customers, orders, or products, print counts and a few non-sensitive fields only.
5. **Persist stable configuration names.** Use explicit env var names such as `<SERVICE>_API_KEY`, `<SERVICE>_SHOP_ID`, `<SERVICE>_BASE_URL`.
6. **Build reusable scripts only after the first probe works.** Start with listing shops/accounts, then add targeted functions for orders, inventory, customers, revenue, etc.

## Secret-handling rules

- Never include the full API key in final responses.
- Avoid saving raw API keys in skills, memory, examples, or references.
- It is okay to store credentials in the user's `.env` when explicitly asked.
- Set `.env` permissions to `0600` when writing secrets on POSIX systems.
- When verifying, report `API_KEY_set=True`, not the value.

## Verification checklist

- [ ] Endpoint returns expected HTTP status.
- [ ] JSON parses successfully.
- [ ] Authentication works with real credential.
- [ ] Required stable IDs are captured or stored.
- [ ] The final answer redacts secrets.
- [ ] If env changed under a running gateway, remind user to restart/reload so Hermes picks up new variables.

## Provider notes

- Pancake POS / POS Pages API notes: see `references/pancake-pos.md`.
- Pancake POS paid-revenue reporting pattern: see `references/pancake-pos-revenue-reporting.md`.
- Pancake POS compact daily result-only reports: see `references/pancake-pos-compact-daily-report.md`.
