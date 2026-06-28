#!/usr/bin/env python3
import json, pathlib, datetime
inbox=pathlib.Path('/opt/data/zalo_anh_khoi_inbox.jsonl')
state_path=pathlib.Path('/opt/data/.zalo_anh_khoi_report_state.json')
state={}
if state_path.exists():
    try: state=json.loads(state_path.read_text())
    except Exception: state={}
last=str(state.get('last_reported_msg_id') or '')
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
new=[]
found=(last=='')
for m in dedup:
    if last and str(m.get('msgId'))==last:
        found=True
        continue
    if found: new.append(m)
# first run: don't dump old backlog if no state; mark latest and stay silent
if not last:
    if dedup:
        state={'last_reported_msg_id': str(dedup[-1].get('msgId')), 'updated_at': datetime.datetime.now(datetime.UTC).isoformat()}
        state_path.write_text(json.dumps(state, ensure_ascii=False, indent=2))
    raise SystemExit(0)
if not new:
    raise SystemExit(0)
latest=new[-1]
state={'last_reported_msg_id': str(latest.get('msgId')), 'updated_at': datetime.datetime.now(datetime.UTC).isoformat()}
state_path.write_text(json.dumps(state, ensure_ascii=False, indent=2))
if len(new)==1:
    print(f"Anh Khôi vừa nhắn: {latest.get('content','')}")
else:
    print('Anh Khôi có tin mới:')
    for m in new[-5:]:
        print(f"- {m.get('content','')}")
