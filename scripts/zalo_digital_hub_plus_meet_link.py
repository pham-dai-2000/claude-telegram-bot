#!/usr/bin/env python3
import subprocess

GROUP_ID = "group:8182166734717258361"
MESSAGE = """@All Mọi người truy cập link google meet này để tham gia Group Coaching nhé!
https://meet.google.com/qij-obua-dqq"""

cmd = [
    "npx", "-y", "openclaw@latest", "message", "send",
    "--channel", "zalouser",
    "--target", GROUP_ID,
    "--message", MESSAGE,
]
res = subprocess.run(cmd, text=True, capture_output=True, timeout=120)
if res.returncode != 0:
    print((res.stderr or res.stdout).strip())
    raise SystemExit(res.returncode)
