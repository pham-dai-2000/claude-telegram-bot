#!/usr/bin/env bash
# Dừng Telegram <-> Claude bridge.
SESSION="${TGBRIDGE_SESSION:-tgbridge}"
tmux kill-session -t "$SESSION" 2>/dev/null && echo "✅ Đã dừng tmux '$SESSION'." || echo "Không có session '$SESSION'."
pkill -f "channels plugin:telegram" 2>/dev/null || true
echo "Done."
