#!/usr/bin/env python3
import json, pathlib
inbox=pathlib.Path('/opt/data/zalo_anh_khoi_inbox.jsonl')
state_path=pathlib.Path('/opt/data/.zalo_anh_khoi_autoreply_state.json')
state={}
if state_path.exists():
    try: state=json.loads(state_path.read_text())
    except Exception: state={}
last=str(state.get('last_handled_inbound_msg_id') or '')
msgs=[]
if inbox.exists():
    for line in inbox.read_text(errors='ignore').splitlines():
        if not line.strip(): continue
        try: msgs.append(json.loads(line))
        except Exception: pass
seen=set(); dedup=[]
for m in msgs:
    mid=str(m.get('msgId') or '')
    if not mid or mid in seen: continue
    seen.add(mid); dedup.append(m)
try: dedup.sort(key=lambda m:int(m.get('ts') or 0))
except Exception: pass
unhandled=[]
found_last = (last == '')
for m in dedup:
    if last and str(m.get('msgId')) == last:
        found_last=True
        continue
    if found_last:
        unhandled.append(m)
if last and not found_last:
    unhandled=dedup[-3:]
print(json.dumps({'state':state,'total_queued':len(dedup),'unhandled_count':len(unhandled),'unhandled':unhandled[-5:]}, ensure_ascii=False, indent=2))
