---
name: openclaw-zalo-personal
description: Connect and inspect a personal Zalo account via OpenClaw's unofficial zalouser channel (QR login, directories, groups, and listener-based message handling).
platforms: [linux, macos, windows]
created_by: agent
---

# OpenClaw Zalo Personal

Use this skill when the user asks to connect Hermes/OpenClaw to a personal Zalo account, generate a Zalo QR login, list Zalo contacts/groups, or read/report Zalo group activity through OpenClaw's `zalouser` channel.

> Safety note: `zalouser` is unofficial and automates a personal Zalo account through `zca-js`. It can risk account restrictions. Prefer a secondary/operations Zalo account when possible, and only access the account the user explicitly authorizes.

## Prefer OpenClaw `zalouser` over ad-hoc browser automation

Do **not** implement Zalo login by manually screenshotting `chat.zalo.me` with Playwright/Pyppeteer unless the user specifically asks for an experiment. The durable path is OpenClaw's packaged `zalouser` plugin:

```bash
npx -y openclaw@latest channels login --channel zalouser
```

If prompted to install the plugin, choose **Download from npm (@openclaw/zalouser)**. The login command prints a QR image path such as:

```text
/tmp/openclaw/openclaw-zalouser-qr-default.png
```

Send that image to the user with `MEDIA:/tmp/openclaw/openclaw-zalouser-qr-default.png` and ask them to scan promptly and confirm on the phone.

## Quick workflow

1. **Check OpenClaw availability**

   ```bash
   npx -y openclaw@latest --version
   ```

2. **Generate QR login**

   ```bash
   npx -y openclaw@latest channels login --channel zalouser
   ```

   Use a PTY/background process if the CLI is interactive. If it asks to install `@openclaw/zalouser`, submit Enter on the default download option.

3. **Verify login/config**

   ```bash
   npx -y openclaw@latest channels status --probe --channel zalouser
   npx -y openclaw@latest directory self --channel zalouser
   ```

   `channels status --probe` may complain the gateway is not reachable if gateway auth is not configured; that does not necessarily mean the local Zalo credentials failed. `directory self` is a stronger proof for directory access.

4. **List contacts/groups**

   ```bash
   npx -y openclaw@latest directory groups list --channel zalouser
   npx -y openclaw@latest directory groups list --channel zalouser --query DAS
   npx -y openclaw@latest directory peers list --channel zalouser --query "name"
   ```

5. **Reading messages**

   Current OpenClaw CLI can list Zalo groups through `directory`, but `message read` may report:

   ```text
   Message action read not supported for channel zalouser.
   ```

   The reliable OpenClaw pattern is to run the gateway/listener and capture **new incoming messages from that point forward**. Historical group backfill may require `zca-js` internals and is not guaranteed.

## Gateway/listener mode

For ongoing reports from Zalo, configure and run OpenClaw Gateway with `channels.zalouser.enabled = true`. Then set access policies:

```json5
{
  channels: {
    zalouser: {
      enabled: true,
      dmPolicy: "pairing",
      groupPolicy: "allowlist",
      groups: {
        "group:123456789": { allow: true, requireMention: false }
      }
    }
  }
}
```

Pair/approve authorized users if needed:

```bash
npx -y openclaw@latest pairing list zalouser
npx -y openclaw@latest pairing approve zalouser <code>
```

## Reading and sending personal DMs

For personal one-to-one chats, `zalouser` can do more than the generic OpenClaw `message read` path exposes:

1. Use `zca-js` listener backfill for recent personal messages:

   ```js
   api.listener.on('connected', () => {
     api.listener.requestOldMessages(ThreadType.User, null);
   });
   api.listener.on('old_messages', (messages, type) => { /* collect messages */ });
   api.listener.start({ retryOnClose: false });
   ```

2. The returned message `threadId` is the target id for replies.
3. Send replies with:

   ```bash
   npx -y openclaw@latest message send --channel zalouser --target '<threadId>' --message '<text>'
   ```

4. Verify by requesting old personal messages again; the sent message should appear as `isSelf: true` with the expected content and message id.

See `references/zalouser-personal-message-patterns.md` for a complete session-derived snippet and observed output shape.

## Reading latest personal messages with `zca-js`

The OpenClaw CLI may not expose historical reads for `zalouser`, but `zca-js` listener backfill can retrieve recent personal/direct messages:

```js
import fs from 'node:fs';
import { Zalo, ThreadType } from '/opt/data/.openclaw/npm/projects/openclaw-zalouser-23f4f34fca/node_modules/@openclaw/zalouser/node_modules/zca-js/dist/index.js';

const credentials = JSON.parse(fs.readFileSync('/opt/data/.openclaw/credentials/zalouser/credentials.json', 'utf8'));
const api = await new Zalo().login(credentials);
const collected = [];
api.listener.on('connected', () => api.listener.requestOldMessages(ThreadType.User, null));
api.listener.on('old_messages', (messages, type) => {
  for (const m of messages) collected.push({
    msgId: m.data?.msgId || m.msgId,
    threadId: m.threadId,
    isSelf: m.isSelf === true,
    uidFrom: m.data?.uidFrom,
    dName: m.data?.dName,
    ts: m.data?.ts || m.data?.timestamp,
    content: typeof m.data?.content === 'string'
      ? m.data.content
      : (m.data?.content?.title || m.data?.content?.text || JSON.stringify(m.data?.content ?? null))
  });
});
api.listener.start({ retryOnClose: false });
await new Promise(r => setTimeout(r, 15000));
api.listener.stop();
collected.sort((a, b) => (Number(b.ts) || 0) - (Number(a.ts) || 0));
console.log(JSON.stringify(collected.slice(0, 10), null, 2));
```

In testing, this returned the latest direct chat history and allowed sending a reply via:

```bash
npx -y openclaw@latest message send --channel zalouser --target '<peer-id>' --message '...'
```

## Reusable helper scripts

The skill includes two scripts for patterns that are easy to mistype:

```bash
# Recent one-to-one direct messages; optionally filter by peer id.
node <skill_dir>/scripts/read_latest_personal.mjs 15 20 6857267363275473372

# Listen for new group messages for a bounded window; does not backfill old group history.
node <skill_dir>/scripts/listen_group_once.mjs group:8799309421442437352 120
```

Set `ZALOUSER_CREDENTIALS` and `ZALOUSER_ZCA_JS_INDEX` if OpenClaw's state path differs from the defaults used in the scripts.

## Unread group reports

For requests like “Báo cáo các nhóm Zalo mà tôi chưa đọc”, use `zca-js` `api.getUnreadMark()` rather than scanning all groups. Read `data.convsGroup`, map group IDs to names with `api.getGroupInfo(ids)`, and return only the result. If no unread groups are present, answer exactly in Vietnamese, result-only:

```text
Không có nhóm Zalo nào đang ở trạng thái chưa đọc.
```

See `references/zalouser-unread-groups-and-result-only.md` for the observed response shape and a minimal script pattern.

## Group inventory and health/status reports

For requests like “các nhóm Zalo hiện tại có gặp vấn đề gì không, liệt kê các nhóm ra”, distinguish between **group inventory health** and **message-history access**:

- Use the group directory/list endpoint to verify the account can still enumerate groups.
- Report the verified result only: count + whether the list call succeeded.
- If the user asks to list groups, return names only by default; include IDs only if requested.
- Do not imply old group messages are readable just because the group list works. Historical group content can still be unavailable via `zalouser`.
- Keep the final Telegram reply result-only; do not include tool traces, commands, file paths, or implementation details.

See `references/zalouser-group-inventory-health.md` for the session-derived group inventory/health pattern and caveat wording.

## Result-only notification style

For Zalo reports and cron-style updates for this user, keep the user-facing message result-only. Do not include command lines, job IDs, `Cronjob Response:` headers, “To stop/manage this job…” boilerplate, or implementation details. Script-only cron jobs should print exactly the desired message when there is something to report and print nothing when there is not.

## Keyword-based group monitoring

When the user asks to monitor all groups whose names contain a keyword (for example all groups with `DAS` in the name), discover candidates with the group directory query, save a small allowlist of `{id, numeric_id, name}`, and run **one unified persistent listener** for the Zalo account. Do not spawn separate long-running listeners per group or per automation; `zalouser`/Zalo Web can close duplicate sessions. Normalize group IDs because directory rows use `group:<id>` while listener events may carry the numeric ID. Capture live messages to a JSONL queue for later daily summaries, alerts, or rule-based replies. Historical group messages before listener activation remain unreliable.

See `references/zalouser-das-group-monitoring.md` for the session-derived unified listener pattern and DAS group reporting constraints.

## DAS group monitoring and Digital HUB Plus automations

When the user asks to monitor Zalo groups whose names contain `DAS`, resolve the exact group IDs, persist an allowlist, and use **one unified persistent listener** for the account. Do not start one listener per group/contact; duplicate Zalo Web connections can close each other and cause missed messages. The listener should append only inbound allowlisted group messages to a JSONL queue for reporting/summarization. Historical group messages before the listener starts are not guaranteed.

For scheduled Digital HUB Plus coaching messages, use script-only cron jobs that send to the resolved group ID and stay silent on success. If cron is UTC and the intended timezone is Vietnam time, schedule Tuesday 09:00 as `0 2 * * 2` and Tuesday 14:00 as `0 7 * * 2`. See `references/zalouser-das-groups-and-digital-hub-automation.md` for the current group ID, message templates, and queue/listener pattern.

## Auto-reply for one authorized personal contact

When the user explicitly authorizes ongoing replies for a specific personal Zalo contact, use a narrow allowlist and stateful dedupe:

1. Resolve and hard-code the peer/thread ID; never infer permission for other peers.
2. For a one-off catch-up, read recent messages with the personal helper filtered to that peer:

   ```bash
   HOME=/opt/data node <skill_dir>/scripts/read_latest_personal.mjs 12 20 <peer-id>
   ```

3. Keep a state file outside the skill, e.g. `/opt/data/.zalo_<peer>_autoreply_state.json`, recording `last_handled_inbound_msg_id` and `last_sent_msg_id`.
4. Only reply if the newest filtered message is inbound (`isSelf == false`) and not already handled. If the newest message is from self, do nothing.
5. Send via `openclaw message send --channel zalouser --target '<peer-id>' --message '<reply>'` and update state only after success.

For cron prompts, include the authorized peer ID, style/persona, exact read/send commands, state path, dedupe rule, and an explicit “never send to any other peer/group” restriction. Use local delivery for routine logs. See `references/zalouser-auto-reply-cron.md` for a concrete session-derived pattern and pitfalls.

**Important live-reply pitfall:** periodic history backfill can miss messages that appear in the Zalo app or keep returning a self-sent message as newest. For ongoing auto-reply, prefer a persistent live listener that appends inbound messages to a JSONL queue, then let cron process that queue with stateful dedupe. See `references/zalouser-live-autoreply.md` for the listener + queue architecture and cron script path pitfall.

## Known pitfalls

- **QR expiry:** QR sessions expire quickly. Generate a fresh QR and send it immediately.
- **Headless browser QR is not equivalent:** Zalo may reject QR screenshots produced by generic browser automation. OpenClaw's `zalouser` QR path is the preferred one.
- **Gateway auth warning:** After successful `channels login`, OpenClaw may print a warning like “running gateway did not restart it: gateway channels.start requires credentials before opening a websocket.” Treat login as successful if local auth was saved; configure gateway auth later if you need live message routing.
- **Personal DM backfill differs from group history:** Recent one-to-one messages can be requested via `listener.requestOldMessages(ThreadType.User, null)`, but that does not imply historical group chat is readable.
- **One active web listener per account:** Starting ad-hoc read/listener scripts while the persistent listener is running can trigger duplicate-connection closure and break live capture. For debugging auto-reply, pause/kill the persistent listener first or use only the queue output.
- **App shows messages but API misses them:** If a screenshot/app proves new messages exist but `zalouser` history/listener does not see them, treat it as a stale/desynced Zalo Web session. Recovery is: pause auto-reply cron, kill listener, `openclaw channels logout --channel zalouser`, QR-login again, then restart listener and verify with a fresh inbound test.
- **Group history is not the same as group directory:** Being able to list a group does not mean `message read` supports old messages. Use listener mode for new messages, or verify any historical API call before promising content access.
- **Do not store Zalo tokens in skills or memory.** Keep credentials under OpenClaw's state directory and avoid printing cookie values.

## Reference

- See `references/openclaw-zalouser-notes.md` for session-derived command examples, observed outputs, and API limitations.
- See `references/zalouser-personal-message-patterns.md` for personal DM backfill, reply, and verification patterns.
- See `references/zalouser-live-autoreply.md` for the persistent listener + JSONL queue pattern for authorized live auto-replies.
- See `references/zalouser-reporting-and-recovery.md` for live-reporting-to-user patterns, stale session recovery, screenshot-vs-API mismatch handling, and cron script path pitfalls.
- See `references/zalouser-unread-groups-and-result-only.md` for unread group reporting via `getUnreadMark()` and the user's result-only notification style.
- See `references/zalouser-das-groups-and-digital-hub-automation.md` for DAS-group live monitoring, unified listener guidance, and Digital HUB Plus scheduled coaching messages.
- See `references/zalouser-das-group-monitoring.md` for keyword-based group monitoring, unified listener design, and DAS group reporting constraints.
- See `references/zalouser-das-operations-automation-planning.md` for DAS-group monitoring, CEO-action safety tiers, coach reminders, reply-based attendance voting, and fanpage-to-Zalo repost planning.
