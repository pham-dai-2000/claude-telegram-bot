import fs from 'node:fs';
import { Zalo, ThreadType } from '/opt/data/.openclaw/npm/projects/openclaw-zalouser-23f4f34fca/node_modules/@openclaw/zalouser/node_modules/zca-js/dist/index.js';

const seconds = Number(process.argv[2] || 20);
const credentials = JSON.parse(fs.readFileSync('/opt/data/.openclaw/credentials/zalouser/credentials.json', 'utf8'));
const api = await new Zalo().login(credentials);
const collected = [];
console.log('LISTEN_OLD_USER_START');
api.listener.on('connected', () => {
  console.log('CONNECTED_REQUEST_OLD_USER');
  api.listener.requestOldMessages(ThreadType.User, null);
});
api.listener.on('old_messages', (messages, type) => {
  console.log('OLD_MESSAGES_EVENT type=' + type + ' count=' + messages.length);
  for (const m of messages) {
    const content = typeof m.data?.content === 'string' ? m.data.content : (m.data?.content?.title || m.data?.content?.text || JSON.stringify(m.data?.content ?? null));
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
api.listener.on('message', (m) => {
  const content = typeof m.data?.content === 'string' ? m.data.content : (m.data?.content?.title || m.data?.content?.text || JSON.stringify(m.data?.content ?? null));
  collected.push({event:'new', threadId:m.threadId, type:m.type, isSelf:m.isSelf===true, uidFrom:m.data?.uidFrom, dName:m.data?.dName, ts:m.data?.ts, content});
});
api.listener.on('error', e => console.log('ERROR ' + (e?.stack || e?.message || String(e))));
api.listener.start({retryOnClose:false});
await new Promise(r => setTimeout(r, seconds*1000));
try { api.listener.stop(); } catch {}
collected.sort((a,b)=>(Number(b.ts)||0)-(Number(a.ts)||0));
console.log('RESULT ' + JSON.stringify({count:collected.length, latest:collected.slice(0,10)}, null, 2));
