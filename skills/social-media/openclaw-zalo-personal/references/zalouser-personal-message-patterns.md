# Zalo Personal message handling patterns (session-derived)

## Personal DM: read recent messages

OpenClaw CLI `message read` may not support `zalouser`, but `zca-js` listener can request a small backfill of recent one-to-one messages:

```js
import fs from 'node:fs';
import { Zalo, ThreadType } from '<path-to-zca-js>/dist/index.js';

const credentials = JSON.parse(fs.readFileSync('/opt/data/.openclaw/credentials/zalouser/credentials.json', 'utf8'));
const api = await new Zalo().login(credentials);
const collected = [];

api.listener.on('connected', () => {
  api.listener.requestOldMessages(ThreadType.User, null);
});
api.listener.on('old_messages', (messages, type) => {
  for (const m of messages) {
    const content = typeof m.data?.content === 'string'
      ? m.data.content
      : (m.data?.content?.title || m.data?.content?.text || JSON.stringify(m.data?.content ?? null));
    collected.push({
      msgId: m.data?.msgId || m.msgId,
      threadId: m.threadId,
      type,
      isSelf: m.isSelf === true,
      uidFrom: m.data?.uidFrom,
      dName: m.data?.dName,
      ts: m.data?.ts || m.data?.timestamp,
      content
    });
  }
});
api.listener.start({ retryOnClose: false });
await new Promise(r => setTimeout(r, 15000));
api.listener.stop();
collected.sort((a, b) => (Number(b.ts) || 0) - (Number(a.ts) || 0));
console.log(JSON.stringify(collected.slice(0, 10), null, 2));
```

Observed shape:

```json
{
  "threadId": "7267756573671706409",
  "isSelf": false,
  "uidFrom": "7267756573671706409",
  "dName": "Nguyên Trần",
  "ts": "1782456699356",
  "content": "Ý sời tuyệt vời quá"
}
```

Use `threadId` as the target for replies.

## Personal DM: send a reply

For a known personal `threadId`, OpenClaw CLI can send via `zalouser`:

```bash
npx -y openclaw@latest message send \
  --channel zalouser \
  --target '<threadId>' \
  --message 'Nào ngồi trà đá nhé'
```

Successful output includes:

```text
✅ Sent via Zalo Personal. Message ID: <id>
```

After sending, verify by requesting old personal messages again and checking that the newest message is `isSelf: true` with the expected content and message id.

## Group history caveat

For groups, directory and group info can work while old message history does not. In this session:

- `directory groups list --channel zalouser --query DAS` returned matching groups.
- `message read --channel zalouser --target group:<id>` returned unsupported for `zalouser`.
- `api.getGroupChatHistory(<groupId>, count)` returned HTTP 404 for at least one group.
- A live listener for a target group captured only new messages from listener start time; if no new message arrives, there is nothing to summarize.

Do not promise historical group chat summaries until the exact group history path is verified. Prefer listener/gateway mode for forward-looking group monitoring.
