#!/usr/bin/env python3
import datetime, os, subprocess, sys
from zoneinfo import ZoneInfo

GROUP_ID = "group:8182166734717258361"
TZ = ZoneInfo("Asia/Ho_Chi_Minh")
now = datetime.datetime.now(TZ)
# The cron runs Tuesday morning Vietnam time; use the current Vietnam date.
date_text = now.strftime("%d/%m")
message = f"""Thông báo lịch Group Coaching hàng tuần dành cho anh chị thành viên cộng đồng Digital HUB Plus. @All 

📍Thời gian: 14h00 Thứ 3 ({date_text})
📍Hình thức: Meeting qua Skool/Google Meet

Anh chị sắp xếp công việc để tham gia buổi Coaching chiều nay đúng giờ nhé ạ. 

Chúc anh chị một ngày mới tốt lành!"""

if "--dry-run" in sys.argv:
    print(message)
    raise SystemExit(0)

cmd = [
    "npx", "-y", "openclaw@latest", "message", "send",
    "--channel", "zalouser",
    "--target", GROUP_ID,
    "--message", message,
]
res = subprocess.run(cmd, text=True, capture_output=True, timeout=120)
if res.returncode != 0:
    print((res.stderr or res.stdout).strip())
    raise SystemExit(res.returncode)
# Success: stay silent so Telegram is not spammed.
