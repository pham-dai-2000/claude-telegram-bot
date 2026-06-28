import fs from 'node:fs';
import { Zalo, ThreadType } from '/opt/data/.openclaw/npm/projects/openclaw-zalouser-23f4f34fca/node_modules/@openclaw/zalouser/node_modules/zca-js/dist/index.js';
const target='6857267363275473372';
const secs=Number(process.argv[2]||30);
const credentials=JSON.parse(fs.readFileSync('/opt/data/.openclaw/credentials/zalouser/credentials.json','utf8'));
const api=await new Zalo().login(credentials);
const msgs=[];
function contentOf(m){return typeof m.data?.content==='string'?m.data.content:(m.data?.content?.title||m.data?.content?.text||JSON.stringify(m.data?.content??null));}
api.listener.on('connected',()=>console.log('CONNECTED'));
api.listener.on('message',(m)=>{ if(String(m.threadId)!==target) return; const item={event:'message',msgId:m.data?.msgId||m.msgId,threadId:m.threadId,type:m.type,isSelf:m.isSelf===true,uidFrom:m.data?.uidFrom,dName:m.data?.dName,ts:m.data?.ts||m.data?.timestamp,content:contentOf(m)}; msgs.push(item); console.log('MSG '+JSON.stringify(item)); });
api.listener.on('old_messages',(arr,type)=>{ for(const m of arr){ if(String(m.threadId)!==target) continue; const item={event:'old',msgId:m.data?.msgId||m.msgId,threadId:m.threadId,type,isSelf:m.isSelf===true,uidFrom:m.data?.uidFrom,dName:m.data?.dName,ts:m.data?.ts||m.data?.timestamp,content:contentOf(m)}; msgs.push(item); } console.log('OLD_COUNT '+msgs.length); });
api.listener.on('error',e=>console.log('ERR '+(e?.message||String(e))));
api.listener.start({retryOnClose:false});
setTimeout(()=>api.listener.requestOldMessages(ThreadType.User,null),3000);
await new Promise(r=>setTimeout(r,secs*1000));
try{api.listener.stop()}catch{}
msgs.sort((a,b)=>(Number(b.ts)||0)-(Number(a.ts)||0));
console.log('RESULT '+JSON.stringify(msgs.slice(0,20),null,2));
