# Zalo DAS group monitoring pattern

Session-derived pattern for monitoring a class of Zalo groups by name keyword.

## Trigger

Use this when the user asks to monitor or report on all Zalo groups whose names contain a keyword such as `DAS`.

## Key constraints

- `directory groups list --channel zalouser --query DAS` can discover matching groups.
- Historical group messages are not reliable. Treat monitoring as **live from listener start onward**.
- Zalo Web / `zca-js` effectively supports one active web listener per account. Do not start separate persistent listeners for each group or for each use case; use one unified listener and filter messages into queues.
- Group message `threadId` may arrive as the numeric ID, while the directory list displays `group:<id>`. Normalize by stripping/adding the `group:` prefix before matching.
- Only auto-reply in groups after explicit allowlist/rules. Reporting-only capture is safer by default.

## Recommended workflow

1. Discover matching groups and ask/record which ones are in scope if the user needs curation:

   ```bash
   npx -y openclaw@latest directory groups list --channel zalouser --query DAS
   ```

2. Store a small JSON allowlist such as:

   ```json
   [
     {"id":"group:4428917487641574531", "numeric_id":"4428917487641574531", "name":"Meet DAS CNV"}
   ]
   ```

3. Run one persistent unified listener that:

   - logs existing authorized one-to-one automations, e.g. Anh Khôi DM, to their existing queue;
   - logs matching DAS group messages to a separate JSONL queue;
   - appends only inbound messages;
   - includes `groupId`, `groupName`, `msgId`, `uidFrom`, `dName`, `ts`, `content`, and `receivedAt`.

4. Use scheduled jobs for downstream behavior:

   - daily summary of captured DAS group messages;
   - urgent keyword/CEO mention alerts;
   - draft replies or send replies only under explicit rules.

## Unified listener skeleton

```js
import fs from 'node:fs';
import { Zalo } from '<zca-js/dist/index.js>';

const credentials = JSON.parse(fs.readFileSync('<credentials.json>', 'utf8'));
const groups = JSON.parse(fs.readFileSync('/opt/data/zalo_das_groups.json', 'utf8'));
const dasMap = new Map(groups.map(g => [String(g.numeric_id || String(g.id).replace(/^group:/, '')), g]));

function contentOf(m) {
  return typeof m.data?.content === 'string'
    ? m.data.content
    : (m.data?.content?.title || m.data?.content?.text || JSON.stringify(m.data?.content ?? null));
}

const api = await new Zalo().login(credentials);
api.listener.on('message', (m) => {
  if (m.isSelf === true) return;
  const threadId = String(m.threadId).replace(/^group:/, '');
  const group = dasMap.get(threadId);
  if (!group) return;
  fs.appendFileSync('/opt/data/zalo_das_groups_inbox.jsonl', JSON.stringify({
    kind: 'das_group',
    groupId: 'group:' + threadId,
    groupName: group.name,
    msgId: m.data?.msgId || m.msgId || `${Date.now()}`,
    threadId,
    uidFrom: m.data?.uidFrom,
    dName: m.data?.dName,
    ts: m.data?.ts || m.data?.timestamp || String(Date.now()),
    content: contentOf(m),
    receivedAt: new Date().toISOString()
  }) + '\n');
});
api.listener.start({ retryOnClose: true });
```

## User-facing style

For this user, reports should be result-only: summarize what happened in the groups and what needs attention. Do not include commands, script paths, process IDs, cron IDs, or implementation details unless asked.
