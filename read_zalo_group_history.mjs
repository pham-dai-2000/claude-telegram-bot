import fs from 'node:fs';
import { Zalo } from '/opt/data/.openclaw/npm/projects/openclaw-zalouser-23f4f34fca/node_modules/@openclaw/zalouser/node_modules/zca-js/dist/index.js';

const groupId = process.argv[2] || '8799309421442437352';
const count = Number(process.argv[3] || 20);
const credsPath = '/opt/data/.openclaw/credentials/zalouser/credentials.json';
const credentials = JSON.parse(fs.readFileSync(credsPath, 'utf8'));

const zalo = new Zalo();
const api = await zalo.login(credentials);
const history = await api.getGroupChatHistory(groupId.replace(/^group:/, ''), count);
const msgs = history.groupMsgs || [];
console.log(JSON.stringify({
  groupId,
  count: msgs.length,
  more: history.more,
  lastActionId: history.lastActionId,
  messages: msgs.map(m => ({
    msgId: m.msgId ?? m.msg_id ?? m.id,
    cliMsgId: m.cliMsgId,
    ts: m.ts ?? m.timestamp ?? m.time,
    uidFrom: m.uidFrom ?? m.fromId ?? m.senderId,
    dName: m.dName ?? m.senderName ?? m.fromName,
    msgType: m.msgType ?? m.type,
    content: typeof m.content === 'string' ? m.content : (m.content?.title || m.content?.text || JSON.stringify(m.content ?? null)),
    rawKeys: Object.keys(m).slice(0, 30)
  }))
}, null, 2));
