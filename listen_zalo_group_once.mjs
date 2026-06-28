import fs from 'node:fs';
import { Zalo, ThreadType } from '/opt/data/.openclaw/npm/projects/openclaw-zalouser-23f4f34fca/node_modules/@openclaw/zalouser/node_modules/zca-js/dist/index.js';

const targetGroupId = (process.argv[2] || '8799309421442437352').replace(/^group:/, '');
const seconds = Number(process.argv[3] || 120);
const credsPath = '/opt/data/.openclaw/credentials/zalouser/credentials.json';
const credentials = JSON.parse(fs.readFileSync(credsPath, 'utf8'));

const zalo = new Zalo();
const api = await zalo.login(credentials);
console.log(`LISTEN_START group=${targetGroupId} seconds=${seconds}`);

const messages = [];
api.listener.on('message', (message) => {
  try {
    const threadId = String(message.threadId || message.data?.groupId || message.data?.idTo || '');
    const type = message.type;
    const isGroup = type === ThreadType.Group || String(type).toLowerCase().includes('group');
    if (!isGroup || threadId !== targetGroupId) return;
    const content = typeof message.data?.content === 'string'
      ? message.data.content
      : (message.data?.content?.title || message.data?.content?.text || JSON.stringify(message.data?.content ?? null));
    const item = {
      at: new Date().toISOString(),
      threadId,
      senderId: message.data?.uidFrom || message.senderId || message.data?.fromId,
      senderName: message.data?.dName || message.senderName || message.data?.fromName,
      content,
      msgId: message.data?.msgId || message.msgId,
      isSelf: message.isSelf === true
    };
    messages.push(item);
    console.log('MESSAGE ' + JSON.stringify(item, null, 0));
  } catch (e) {
    console.log('MESSAGE_PARSE_ERROR ' + (e?.message || String(e)));
  }
});

api.listener.start();
await new Promise(resolve => setTimeout(resolve, seconds * 1000));
try { api.listener.stop?.(); } catch {}
console.log('LISTEN_DONE ' + JSON.stringify({ group: targetGroupId, count: messages.length, messages }, null, 2));
