# Zalo Personal live auto-reply notes

Session-derived pattern for an authorized one-to-one Zalo auto-reply.

## Problem observed

Polling recent personal history with:

```bash
HOME=/opt/data node scripts/read_latest_personal.mjs 12 20 <peer-id>
```

can miss messages that the user sees in the Zalo app. In this session, the helper kept returning the last self-sent message as newest, so the cron job correctly did nothing under its dedupe rule even though the user said the peer had messaged.

Lesson: **do not rely on periodic history backfill alone for ongoing auto-replies.** Use a long-running listener to capture live inbound messages, then have a separate cron job process the captured queue.

## More robust architecture

1. Start a persistent `zca-js` listener in a tracked background process.
2. Filter hard by the authorized peer/thread ID.
3. Append only inbound messages to a JSONL queue, e.g. `/opt/data/zalo_<peer>_inbox.jsonl`.
4. A cron job runs every minute, reads the queue, dedupes against a state file, sends a reply, and updates state only after send succeeds.

This splits live capture from reasoning/replying:

- Listener: low-latency message capture, no LLM needed.
- Cron: stateful dedupe, reply generation, send verification.

## Listener skeleton

```js
import fs from 'node:fs';
import { Zalo } from '/opt/data/.openclaw/npm/projects/openclaw-zalouser-23f4f34fca/node_modules/@openclaw/zalouser/node_modules/zca-js/dist/index.js';

const target = '<peer-id>';
const inbox = `/opt/data/zalo_${target}_inbox.jsonl`;
const credentials = JSON.parse(fs.readFileSync('/opt/data/.openclaw/credentials/zalouser/credentials.json', 'utf8'));

function contentOf(m) {
  return typeof m.data?.content === 'string'
    ? m.data.content
    : (m.data?.content?.title || m.data?.content?.text || JSON.stringify(m.data?.content ?? null));
}

while (true) {
  try {
    const api = await new Zalo().login(credentials);
    await new Promise((resolve) => {
      api.listener.on('message', (m) => {
        if (String(m.threadId) !== target || m.isSelf === true) return;
        fs.appendFileSync(inbox, JSON.stringify({
          msgId: m.data?.msgId || m.msgId || `${Date.now()}`,
          threadId: m.threadId,
          uidFrom: m.data?.uidFrom,
          dName: m.data?.dName,
          ts: m.data?.ts || m.data?.timestamp || String(Date.now()),
          content: contentOf(m),
          receivedAt: new Date().toISOString()
        }) + '\n');
      });
      api.listener.on('closed', resolve);
      api.listener.on('error', (e) => console.log('LISTENER_ERROR', e?.message || e));
      api.listener.start({ retryOnClose: true });
    });
  } catch (e) {
    console.log('RUN_ERROR', e?.message || e);
  }
  await new Promise(r => setTimeout(r, 5000));
}
```

Run it with `terminal(background=true)` so Hermes can track lifecycle. Use a watch pattern such as `QUEUED` only for rare events; otherwise poll logs/process state.

## Cron processor pattern

Use a tiny script to print unhandled queued messages based on a state file:

- Inbox: `/opt/data/zalo_<peer>_inbox.jsonl`
- State: `/opt/data/.zalo_<peer>_autoreply_state.json`
- State keys: `last_handled_inbound_msg_id`, `last_sent_msg_id`, `reply_text`, `updated_at`

Then the cron prompt should:

1. Parse script JSON.
2. If no unhandled messages: output `No new <name> message.`
3. Generate one concise reply in the approved persona.
4. Send with `npx -y openclaw@latest message send --channel zalouser --target '<peer-id>' --message '<reply>'`.
5. Update state only after the send succeeds.

## Cron script path pitfall

Hermes cron `script` paths are relative to its script directory. In this environment, an update with an absolute path was rejected, and a relative script name resolved to `/opt/data/scripts/<name>`. Put cron scripts where the scheduler resolves them, or verify with a manual cron run and inspect `/opt/data/cron/output/<job_id>/...` for `Script not found` before trusting the automation.

## Desync recovery: app shows messages, API does not

Observed failure: the user shared a Zalo app screenshot showing multiple new inbound messages from the target contact, but both the helper backfill and live listener still returned only older messages and the last self-sent message. In this state, continuing to poll just repeats stale data.

Recovery workflow:

1. Pause the auto-reply cron so stale reads do not produce wrong replies.
2. Kill any persistent `zca-js` listener. Zalo Web allows only one active web listener/session; ad-hoc readers can also cause duplicate-connection closures.
3. Run:

   ```bash
   npx -y openclaw@latest channels logout --channel zalouser
   npx -y openclaw@latest channels login --channel zalouser
   ```

4. Send the new QR image immediately to the user and have them confirm login.
5. Restart the persistent listener and resume cron only after a fresh inbound test appears in the queue.

Do not claim auto-reply is fixed until a new inbound message is captured through the queue/listener, not merely visible in the phone app.

## Safety constraints

- Hard-code the authorized peer ID in both listener and cron prompt.
- Never send to any peer/group other than the explicitly authorized target.
- Do not store Zalo cookies or credentials in the skill, memory, or cron output.
- Maintain a user-facing escape hatch: be ready to pause/remove the cron and kill the listener process if the user asks to stop auto-replies.
