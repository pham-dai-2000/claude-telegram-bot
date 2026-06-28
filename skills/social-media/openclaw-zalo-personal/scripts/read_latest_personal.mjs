#!/usr/bin/env node
// Read recent one-to-one Zalo messages through zca-js listener backfill.
// Usage:
//   node scripts/read_latest_personal.mjs [seconds=15] [limit=20] [targetPeerId]
// Env overrides:
//   ZALOUSER_CREDENTIALS=/path/to/credentials.json
//   ZALOUSER_ZCA_JS_INDEX=/path/to/zca-js/dist/index.js
import fs from 'node:fs';

const seconds = Number(process.argv[2] || 15);
const limit = Number(process.argv[3] || 20);
const targetPeerId = process.argv[4] || '';
const credentialsPath = process.env.ZALOUSER_CREDENTIALS || `${process.env.HOME}/.openclaw/credentials/zalouser/credentials.json`;
const zcaIndex = process.env.ZALOUSER_ZCA_JS_INDEX || `${process.env.HOME}/.openclaw/npm/projects/openclaw-zalouser-23f4f34fca/node_modules/@openclaw/zalouser/node_modules/zca-js/dist/index.js`;

const { Zalo, ThreadType } = await import(zcaIndex);
const credentials = JSON.parse(fs.readFileSync(credentialsPath, 'utf8'));
const api = await new Zalo().login(credentials);
const collected = [];

function contentOf(m) {
  return typeof m.data?.content === 'string'
    ? m.data.content
    : (m.data?.content?.title || m.data?.content?.text || JSON.stringify(m.data?.content ?? null));
}

api.listener.on('connected', () => api.listener.requestOldMessages(ThreadType.User, null));
api.listener.on('old_messages', (messages, type) => {
  for (const m of messages) {
    if (targetPeerId && String(m.threadId) !== String(targetPeerId)) continue;
    collected.push({
      msgId: m.data?.msgId || m.msgId,
      threadId: m.threadId,
      type,
      isSelf: m.isSelf === true,
      uidFrom: m.data?.uidFrom,
      dName: m.data?.dName,
      ts: m.data?.ts || m.data?.timestamp,
      content: contentOf(m)
    });
  }
});
api.listener.on('message', (m) => {
  if (targetPeerId && String(m.threadId) !== String(targetPeerId)) return;
  collected.push({
    event: 'new',
    msgId: m.data?.msgId || m.msgId,
    threadId: m.threadId,
    type: m.type,
    isSelf: m.isSelf === true,
    uidFrom: m.data?.uidFrom,
    dName: m.data?.dName,
    ts: m.data?.ts || m.data?.timestamp,
    content: contentOf(m)
  });
});
api.listener.start({ retryOnClose: false });
await new Promise(r => setTimeout(r, seconds * 1000));
try { api.listener.stop(); } catch {}
collected.sort((a, b) => (Number(b.ts) || 0) - (Number(a.ts) || 0));
console.log(JSON.stringify({ count: collected.length, messages: collected.slice(0, limit) }, null, 2));
