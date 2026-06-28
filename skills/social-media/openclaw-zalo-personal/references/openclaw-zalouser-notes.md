# OpenClaw `zalouser` session notes

These notes capture a verified OpenClaw-based Zalo personal-account workflow. Do not store cookies, QR images, or account credentials here.

## Authoritative docs excerpt

OpenClaw docs for `zalouser` describe it as:

- an experimental, unofficial personal Zalo account integration;
- implemented through native `zca-js` inside OpenClaw;
- QR-login based;
- intended for personal-account use cases when the official Zalo Bot/OA API is unavailable.

Quick setup from docs:

```bash
openclaw channels login --channel zalouser
```

Then enable:

```json5
{
  channels: {
    zalouser: {
      enabled: true,
      dmPolicy: "pairing"
    }
  }
}
```

Directory commands:

```bash
openclaw directory self --channel zalouser
openclaw directory peers list --channel zalouser --query "name"
openclaw directory groups list --channel zalouser --query "work"
```

## Verified command pattern in Hermes/Linux environment

OpenClaw was not installed as a global binary, but `npx` worked:

```bash
npx -y openclaw@latest --version
npx -y openclaw@latest channels login --channel zalouser
```

The login command may prompt:

```text
Install Zalo Personal plugin?
● Download from npm (@openclaw/zalouser)
○ Skip for now
```

Use PTY/background mode and submit Enter to accept the default install option.

After installation/login, the CLI prints a QR path:

```text
Scan QR image: /tmp/openclaw/openclaw-zalouser-qr-default.png
```

Send it to Telegram as:

```text
MEDIA:/tmp/openclaw/openclaw-zalouser-qr-default.png
```

Observed success text:

```text
Login successful.
Local login saved auth for zalouser/default
```

OpenClaw config/state paths observed:

```text
/opt/data/.openclaw/openclaw.json
/opt/data/.openclaw/credentials/zalouser/credentials.json
```

Do not print the credentials file; it contains cookies.

## Verified Zalo directory behavior

After successful login:

```bash
npx -y openclaw@latest directory self --channel zalouser
```

prints the logged-in Zalo account ID/name.

Group filtering works:

```bash
npx -y openclaw@latest directory groups list --channel zalouser --query DAS
```

In the verified session, this returned 40 groups whose names contained `DAS`.

## Message-read limitation observed

Attempting direct historical reads through OpenClaw CLI:

```bash
npx -y openclaw@latest message read --channel zalouser --target 'group:<id>' --limit 20 --json
```

returned:

```text
Error: Message action read not supported for channel zalouser.
```

`zca-js` exposes `api.getGroupChatHistory(groupId, count)`, but a direct test against a specific group returned:

```text
ZaloApiError: Request failed with status code 404
```

So future agents should not promise old-message backfill merely because directory listing works. Prefer listener/gateway mode for new incoming messages, and verify any historical-read workaround on the exact account/group before reporting it as available.

## Cleanup lesson

If an attempted Zalo approach is abandoned, remove generated QR/session scripts, temp images, venvs, and any custom narrow skills. Verify no `*zalo*` files remain outside intentionally installed OpenClaw plugin/state paths.
