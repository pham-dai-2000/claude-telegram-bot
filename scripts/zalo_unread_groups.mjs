import fs from 'node:fs';
import { Zalo } from '/opt/data/.openclaw/npm/projects/openclaw-zalouser-23f4f34fca/node_modules/@openclaw/zalouser/node_modules/zca-js/dist/index.js';
const credentials = JSON.parse(fs.readFileSync('/opt/data/.openclaw/credentials/zalouser/credentials.json', 'utf8'));
const api = await new Zalo().login(credentials);
const unread = await api.getUnreadMark();
const groups = unread?.data?.convsGroup || [];
const ids = groups.map(g => String(g.id));
let nameMap = {};
if (ids.length) {
  try {
    const info = await api.getGroupInfo(ids);
    const grid = info?.gridInfoMap || {};
    for (const [id, v] of Object.entries(grid)) nameMap[id] = v?.name || '';
  } catch (e) {
    // fallback: getAllGroups only provides version map, not names in this build
  }
}
const result = groups.map(g => ({
  id: 'group:' + String(g.id),
  name: nameMap[String(g.id)] || '(Không lấy được tên)',
  ts: g.ts,
  fromUid: String(g.fromUid || ''),
  cliMsgId: String(g.cliMsgId || '')
})).sort((a,b)=>(Number(b.ts)||0)-(Number(a.ts)||0));
console.log(JSON.stringify({count: result.length, groups: result}, null, 2));
