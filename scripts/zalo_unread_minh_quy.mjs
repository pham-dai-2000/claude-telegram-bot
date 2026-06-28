import fs from 'node:fs';
import { Zalo } from '/opt/data/.openclaw/npm/projects/openclaw-zalouser-23f4f34fca/node_modules/@openclaw/zalouser/node_modules/zca-js/dist/index.js';
const credentials = JSON.parse(fs.readFileSync('/opt/data/.openclaw/credentials/zalouser/credentials.json', 'utf8'));
const api = await new Zalo().login(credentials);
const unread = await api.getUnreadMark();
const users = unread?.data?.convsUser || [];
console.log(JSON.stringify(users.filter(u => String(u.id)==='4947893206518208863'), null, 2));
