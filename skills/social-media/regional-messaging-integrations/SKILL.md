---
name: regional-messaging-integrations
description: Integrate regional/personal messaging platforms via official or community gateway channels, with Zalo/OpenClaw notes.
platforms: [linux, macos, windows]
created_by: agent
---

# Regional Messaging Integrations

Use this skill when the user wants Hermes/OpenClaw to connect to a regional messaging platform such as Zalo, WeChat/Weixin, Line, or a personal-account gateway that is not a standard official bot API.

## Principles

1. **Prefer the documented gateway/plugin path over ad-hoc browser automation.** If a project provides a channel plugin, use its login/config commands instead of scraping QR codes with a headless browser.
2. **Be explicit about risk.** Personal-account automation is often unofficial and can risk account suspension. Recommend a secondary/operations account when possible.
3. **Do not claim access until verified.** A QR image being generated is not a successful login. Confirm session/cookie/channel status before reporting success.
4. **Clean up failed experiments.** If a prototype creates QR screenshots, venvs, cookies, or session files, remove them on user request and verify no matching files remain.
5. **Use respectful Vietnamese style for this user.** Address the user as “sếp”, self-refer as “em”, and avoid mày/tao even during troubleshooting.

## Zalo personal via OpenClaw

For Zalo personal account support, see `references/openclaw-zalouser.md`.

Key lesson: do **not** reproduce failed browser/pyppeteer QR scraping unless the user explicitly asks for a throwaway experiment. The OpenClaw `zalouser` integration uses `@openclaw/zalouser` / `zca-js` and the command:

```bash
openclaw channels login --channel zalouser
```

## Verification checklist

- [ ] Confirm the gateway CLI is installed or runnable (`openclaw --version` or `npx -y openclaw@latest --version`).
- [ ] Confirm/install the relevant plugin.
- [ ] Run the official login command and deliver the generated QR path/image.
- [ ] Wait for the login process to complete or check channel status.
- [ ] Configure allowlist/pairing before exposing the account to arbitrary inbound messages.
- [ ] Store no unnecessary raw chat exports unless the user asks.
