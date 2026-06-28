#!/usr/bin/env node
// Listen for new Zalo group messages for a bounded window. This does not backfill old group history.
// Usage:
//   node scripts/listen_group_once.mjs <groupId|group:groupId> [seconds=120]
// Env overrides:
//   ZALOUSER_CREDENTIALS=/path/...
//   ZALOUSER_ZCA_JS_INDEX=/path/to/zca-js/dist/index.js
import fs from 'node:fs';

const targetGroupId = (process.argv[2] || '').replace(/^group:/, '');
if (!targetGroupId) throw new Error('Usage: node listen_group_once.mjs <groupId|group:groupId> [seconds]');
const seconds = Number(process.argv[3] || 120);
const credentialsPath = process.env.ZALOUSER_CREDENTIALS || `${process.env.HOME}/.openclaw/credentials/zalouser/credentials.json`;
const zcaIndex = process.env.ZALOUSER_ZCA_JS_INDEX || `${process.env.HOME}/.openclaw/npm/projects/openclaw-zalouser-23f4f34fca/node_modules/@openclaw/zalouser/node_modules/zca-js/dist/index.js`;

const { Zalo, ThreadType } = await import(zcaIndex);
const credentials = JSON.parse(fs.readFileSync(credentialsPath, 'utf8'));
const api = await new Zalo().login(credentials);
const messages = [];

function contentOf(m) {
  return typeof m.data?.content === 'string'
    ? m.data.content
    : (m.data?.content?.title || m.data?.content?.text || JSON.stringify(m.data?.content ?? null));
}

api.listener.on('message', (message) => {
  const threadId = String(message.threadId || message.data?.groupId || message.data?.idTo || '');
  const isGroup = message.type === ThreadType.Group || String(message.type).toLowerCase().includes('group');
  if (!isGroup || threadId !== targetGroupId) return;
  messages.push({
    at: new Date().toISOString(),
    threadId,
    senderId: message.data?.uidFrom || message.senderId || message.data?.fromId,
    senderName: message.data?.dName || message.senderName || message.data?.fromName,
    content: contentOf(message),
    msgId: message.data?.msgId || message.msgId,
    isSelf: message.isSelf === true
  });
});
api.listener.start({ retryOnClose: false });
await new Promise(resolve => setTimeout(resolve, seconds * 1000));
try { api.listener.stop(); } catch {}
console.log(JSON.stringify({ group: targetGroupId, count: messages.length, messages }, null, 2));
