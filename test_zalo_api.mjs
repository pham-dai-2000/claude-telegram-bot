import fs from 'node:fs';
import { Zalo } from '/opt/data/.openclaw/npm/projects/openclaw-zalouser-23f4f34fca/node_modules/@openclaw/zalouser/node_modules/zca-js/dist/index.js';
const groupId = process.argv[2] || '8799309421442437352';
const credentials = JSON.parse(fs.readFileSync('/opt/data/.openclaw/credentials/zalouser/credentials.json', 'utf8'));
const api = await new Zalo().login(credentials);
for (const [name, fn] of [
  ['getGroupInfo', () => api.getGroupInfo(groupId)],
  ['getAllGroups', () => api.getAllGroups()],
  ['getGroupChatHistory', () => api.getGroupChatHistory(groupId, 5)],
]) {
  try {
    const res = await fn();
    console.log('---', name, 'OK');
    console.log(JSON.stringify(res, null, 2).slice(0, 5000));
  } catch (e) {
    console.log('---', name, 'ERR', e.name, e.message, e.code);
  }
}
