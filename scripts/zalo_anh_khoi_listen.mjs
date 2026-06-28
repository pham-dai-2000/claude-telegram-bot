import fs from 'node:fs';
import { Zalo, ThreadType } from '/opt/data/.openclaw/npm/projects/openclaw-zalouser-23f4f34fca/node_modules/@openclaw/zalouser/node_modules/zca-js/dist/index.js';

const target = '6857267363275473372';
const seconds = Number(process.argv[2] || 50);
const credentials = JSON.parse(fs.readFileSync('/opt/data/.openclaw/credentials/zalouser/credentials.json', 'utf8'));
const api = await new Zalo().login(credentials);
const events = [];
function contentOf(m) {
  return typeof m.data?.content === 'string'
    ? m.data.content
    : (m.data?.content?.title || m.data?.content?.text || JSON.stringify(m.data?.content ?? null));
}
function collect(kind, m) {
  if (String(m.threadId) !== target) return;
  const item = {
    kind,
    msgId: m.data?.msgId || m.msgId,
    threadId: m.threadId,
    type: m.type,
    isSelf: m.isSelf === true,
    uidFrom: m.data?.uidFrom,
    dName: m.data?.dName,
    ts: m.data?.ts || m.data?.timestamp || String(Date.now()),
    content: contentOf(m),
    receivedAt: new Date().toISOString()
  };
  events.push(item);
  console.log('EVENT ' + JSON.stringify(item));
}
api.listener.on('message', (m) => collect('message', m));
api.listener.on('error', (e) => console.log('LISTENER_ERROR ' + (e?.message || String(e))));
api.listener.on('closed', (code, reason) => console.log('LISTENER_CLOSED ' + code + ' ' + reason));
api.listener.start({ retryOnClose: false });
await new Promise(resolve => setTimeout(resolve, seconds * 1000));
try { api.listener.stop(); } catch {}
const inbound = events.filter(e => !e.isSelf).sort((a,b)=>(Number(a.ts)||0)-(Number(b.ts)||0));
console.log('SUMMARY ' + JSON.stringify({ target, seconds, inbound_count: inbound.length, inbound }, null, 2));
