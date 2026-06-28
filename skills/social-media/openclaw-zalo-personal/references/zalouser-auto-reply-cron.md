# Zalo Personal Auto-Reply Cron Pattern

Session-derived pattern for automatically replying to one authorized Zalo personal contact through OpenClaw `zalouser`.

## Use case

The account owner explicitly authorizes Hermes to answer messages from a specific personal Zalo peer. Example from session:

- Peer name: Anh Khôi / Minh Khôi
- Peer ID / thread ID: `6857267363275473372`
- Style: Vietnamese, xưng `em`, call peer `anh`

Do not generalize this permission to any other contact or group.

## Minimal read command

Use the bundled helper script and filter by peer ID:

```bash
HOME=/opt/data node /opt/data/skills/social-media/openclaw-zalo-personal/scripts/read_latest_personal.mjs 12 20 6857267363275473372
```

The command may print `INFO` lines before JSON. Parse the final JSON object:

```json
{
  "count": 4,
  "messages": [
    {
      "msgId": "...",
      "threadId": "6857267363275473372",
      "isSelf": false,
      "dName": "Minh Khôi",
      "ts": "...",
      "content": "Hello"
    }
  ]
}
```

Messages are sorted newest-first.

## Safe auto-reply logic

Keep a state file, e.g.:

```text
/opt/data/.zalo_anh_khoi_autoreply_state.json
```

State should track at least:

```json
{
  "last_handled_inbound_msg_id": "...",
  "last_sent_msg_id": "...",
  "last_inbound_content": "...",
  "last_reply": "...",
  "updated_at": "..."
}
```

Only send a reply when:

1. The newest message for the target peer is inbound (`isSelf == false`).
2. Its `msgId` differs from `last_handled_inbound_msg_id`.
3. The peer/thread ID matches the authorized target exactly.

If the newest message is from self, do nothing. Do not send duplicate replies to older inbound messages that are already followed by a self reply.

## Send command

```bash
npx -y openclaw@latest message send \
  --channel zalouser \
  --target '6857267363275473372' \
  --message 'Dạ anh cần em hỗ trợ gì ạ?'
```

Only update the state file after the CLI reports success and, if available, capture the returned message ID.

## Cron job guidance

For a durable monitor, create a local-delivery cron job every minute. The cron prompt must be self-contained because it runs in a fresh session. Include:

- Authorized peer ID.
- Reply persona/style.
- Exact read command.
- Exact send command.
- State file path.
- Deduping rule.
- Explicit restriction: never send to any other peer/group.

Use `deliver: local` for logs-only jobs so routine checks do not spam the user. Output `No new Anh Khôi message.` when no reply was sent.

## Pitfalls

- `zalouser` personal backfill returns a recent window, not guaranteed full history. If the user says a message exists but the filtered window does not show it, run the targeted read again and optionally a short live listener before concluding.
- `read_latest_personal.mjs` can show a sticker/non-text payload as JSON such as `{ "id": 50629, "catId": 12658, "type": 7 }`. Treat that as a sticker/emoji and acknowledge naturally if it is the newest inbound item.
- Avoid replying to an inbound message that already has a newer self message after it; this causes duplicate or out-of-context responses.
- Do not persist Zalo cookies/tokens in memory or skills.
