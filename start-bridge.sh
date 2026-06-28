#!/usr/bin/env bash
# Khởi động Telegram <-> Claude bridge trong tmux (chạy nền, tự restart khi crash).
set -euo pipefail
SESSION="${TGBRIDGE_SESSION:-tgbridge}"
WORKDIR="${BRIDGE_WORKDIR:-$HOME}"
PLUGIN="telegram@claude-plugins-official"
LOG="$HOME/.claude/channels/telegram/bridge.log"

command -v tmux   >/dev/null || { echo "❌ Cần tmux."; exit 1; }
command -v claude >/dev/null || { echo "❌ Cần claude CLI."; exit 1; }
mkdir -p "$(dirname "$LOG")"

if tmux has-session -t "$SESSION" 2>/dev/null; then
  echo "Bridge đã chạy (tmux '$SESSION'). Dừng trước bằng ./stop-bridge.sh nếu muốn khởi động lại."
  exit 0
fi

# Vòng lặp tự khởi động lại nếu claude thoát.
tmux new-session -d -s "$SESSION" -x 200 -y 50 \
  "cd '$WORKDIR' && while true; do \
     echo \"[\$(date '+%F %T')] starting claude --channels\" >> '$LOG'; \
     claude --channels plugin:$PLUGIN 2>> '$LOG'; \
     echo \"[\$(date '+%F %T')] claude exited (\$?), restart in 5s\" >> '$LOG'; \
     sleep 5; \
   done"

echo "✅ Bridge chạy nền trong tmux '$SESSION'."
echo "   Xem trực tiếp: tmux attach -t $SESSION   (thoát: Ctrl-b rồi d)"
echo "   Log restart:   $LOG"
