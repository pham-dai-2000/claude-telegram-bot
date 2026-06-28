#!/usr/bin/env bash
#
# Telegram <-> Claude Code channel bridge — one-command installer.
# Chạy: ./install.sh [BOT_TOKEN]
#
# Tự động: cài Bun/tmux/unzip, cài plugin telegram, cấp quyền tool reply,
# bỏ qua wizard onboarding, lưu token, bắt Telegram ID của bạn vào allowlist,
# rồi khởi động bridge chạy nền.
#
set -euo pipefail

# ----------------------------------------------------------------- biến/đường dẫn
PLUGIN="telegram@claude-plugins-official"
MARKETPLACE_REPO="anthropics/claude-plugins-official"
SESSION="${TGBRIDGE_SESSION:-tgbridge}"
WORKDIR="${BRIDGE_WORKDIR:-$HOME}"
CH_DIR="$HOME/.claude/channels/telegram"
SETTINGS="$HOME/.claude/settings.json"
CONFIG="$HOME/.claude.json"
KIT_DIR="$(cd "$(dirname "$0")" && pwd)"
TOKEN="${1:-}"

# 4 tool của plugin — TÊN DÙNG GẠCH DƯỚI (không phải hai chấm), nếu sai sẽ bị hỏi quyền mỗi lần.
TOOLS=(
  "mcp__plugin_telegram_telegram__reply"
  "mcp__plugin_telegram_telegram__react"
  "mcp__plugin_telegram_telegram__download_attachment"
  "mcp__plugin_telegram_telegram__edit_message"
)

say() { printf '\n\033[1;36m== %s ==\033[0m\n' "$*"; }
ok()  { printf '\033[1;32m✅ %s\033[0m\n' "$*"; }
warn(){ printf '\033[1;33m⚠️  %s\033[0m\n' "$*"; }
die() { printf '\033[1;31m❌ %s\033[0m\n' "$*" >&2; exit 1; }

# Trình thông dịch để chỉnh JSON (cần python3 HOẶC node).
PY=""; command -v python3 >/dev/null && PY="$(command -v python3)"
NODE=""; command -v node >/dev/null && NODE="$(command -v node)"
[ -n "$PY" ] || [ -n "$NODE" ] || die "Cần python3 hoặc node để chỉnh JSON."

# json_merge <file> <python-snippet dùng biến d (dict)> — đọc file (hoặc {}), chạy snippet, ghi lại.
json_merge() {
  local file="$1"; shift
  local snippet="$1"
  if [ -n "$PY" ]; then
    "$PY" - "$file" <<PYEOF
import json, os, sys
f = sys.argv[1]
d = {}
if os.path.exists(f):
    try: d = json.load(open(f))
    except Exception: d = {}
${snippet}
json.dump(d, open(f, "w"), indent=2)
PYEOF
  else
    die "Đường dẫn JSON qua node chưa hỗ trợ; vui lòng cài python3: apt-get install -y python3"
  fi
}

# ----------------------------------------------------------------- 0. điều kiện
say "Bước 0/8 — Kiểm tra điều kiện"
command -v claude >/dev/null || die "Chưa có 'claude' CLI. Cài Claude Code và ĐĂNG NHẬP trước (claude /login)."
command -v curl   >/dev/null || die "Cần curl."
ver="$(claude --version 2>/dev/null | grep -oE '[0-9]+\.[0-9]+\.[0-9]+' | head -1)"
ok "claude CLI $ver"
# Cảnh báo nếu chưa thấy dấu hiệu đã đăng nhập (không chặn cứng).
if [ ! -f "$HOME/.claude/.credentials.json" ] && [ -z "${ANTHROPIC_API_KEY:-}" ] \
   && ! grep -q '"oauthAccount"' "$CONFIG" 2>/dev/null; then
  warn "Chưa chắc Claude Code đã đăng nhập. Nếu bridge không trả lời, chạy 'claude' và đăng nhập trước."
fi

# ----------------------------------------------------------------- 1. gói hệ thống
say "Bước 1/8 — Cài gói hệ thống (unzip, tmux)"
need_apt=()
command -v unzip >/dev/null || need_apt+=(unzip)
command -v tmux  >/dev/null || need_apt+=(tmux)
if [ "${#need_apt[@]}" -gt 0 ]; then
  if command -v apt-get >/dev/null; then
    apt-get update -qq || true
    apt-get install -y "${need_apt[@]}" || die "Không cài được: ${need_apt[*]} (cần quyền root?)"
  else
    die "Thiếu ${need_apt[*]} và không có apt-get. Hãy cài thủ công."
  fi
fi
ok "unzip + tmux sẵn sàng"

# ----------------------------------------------------------------- 2. Bun
say "Bước 2/8 — Cài Bun (bắt buộc cho plugin channel)"
if ! command -v bun >/dev/null; then
  curl -fsSL https://bun.sh/install | bash >/dev/null 2>&1 || die "Cài Bun thất bại."
fi
BUN_BIN="$HOME/.bun/bin/bun"; [ -x "$BUN_BIN" ] || BUN_BIN="$(command -v bun || true)"
[ -n "$BUN_BIN" ] && [ -x "$BUN_BIN" ] || die "Không tìm thấy bun sau khi cài."
# Đưa bun vào PATH hệ thống để claude tìm thấy khi chạy channel.
if [ ! -e /usr/local/bin/bun ] && [ -w /usr/local/bin ]; then
  ln -sf "$BUN_BIN" /usr/local/bin/bun
fi
ok "Bun $("$BUN_BIN" --version)"

# ----------------------------------------------------------------- 3. plugin
say "Bước 3/8 — Cài plugin telegram"
claude plugin marketplace list 2>/dev/null | grep -q "claude-plugins-official" \
  || claude plugin marketplace add "$MARKETPLACE_REPO" >/dev/null 2>&1 || true
if claude plugin list 2>/dev/null | grep -q "telegram@claude-plugins-official"; then
  ok "Plugin đã có"
else
  claude plugin install "$PLUGIN" >/dev/null 2>&1 || die "Cài plugin thất bại."
  ok "Đã cài plugin"
fi

# ----------------------------------------------------------------- 4. settings (quyền)
say "Bước 4/8 — Cấp quyền 4 tool telegram trong settings.json"
mkdir -p "$HOME/.claude"
TOOLS_JSON="$(printf '"%s",' "${TOOLS[@]}" | sed 's/,$//')"
json_merge "$SETTINGS" "
d.setdefault('permissions', {}).setdefault('allow', [])
for t in [${TOOLS_JSON}]:
    if t not in d['permissions']['allow']:
        d['permissions']['allow'].append(t)
d.setdefault('enabledPlugins', {})['telegram@claude-plugins-official'] = True
"
ok "Đã cấp quyền (tool reply không còn hỏi mỗi lần)"

# ----------------------------------------------------------------- 5. onboarding/trust
say "Bước 5/8 — Bỏ qua wizard onboarding + tin tưởng thư mục"
json_merge "$CONFIG" "
d['hasCompletedOnboarding'] = True
d.setdefault('theme', 'dark')
d.setdefault('numStartups', d.get('numStartups', 1) or 1)
d.setdefault('projects', {}).setdefault('${WORKDIR}', {})['hasTrustDialogAccepted'] = True
"
ok "Bridge sẽ khởi động thẳng, không kẹt wizard"

# ----------------------------------------------------------------- 6. token
say "Bước 6/8 — Token bot Telegram"
if [ -z "$TOKEN" ]; then
  if grep -q '^TELEGRAM_BOT_TOKEN=.\+' "$CH_DIR/.env" 2>/dev/null; then
    ok "Đã có token từ trước, dùng lại"
    TOKEN="$(grep '^TELEGRAM_BOT_TOKEN=' "$CH_DIR/.env" | head -1 | cut -d= -f2-)"
  else
    printf "Dán BOT TOKEN từ @BotFather rồi Enter: "
    read -r TOKEN
  fi
fi
[ -n "$TOKEN" ] || die "Chưa có token."
# Kiểm tra token.
ME="$(curl -s -m 15 "https://api.telegram.org/bot${TOKEN}/getMe")"
echo "$ME" | grep -q '"ok":true' || die "Token sai hoặc không kết nối được Telegram."
BOTNAME="$(echo "$ME" | grep -oE '"username":"[^"]+"' | head -1 | cut -d'"' -f4)"
mkdir -p "$CH_DIR"; chmod 700 "$CH_DIR" 2>/dev/null || true
printf 'TELEGRAM_BOT_TOKEN=%s\n' "$TOKEN" > "$CH_DIR/.env"
chmod 600 "$CH_DIR/.env"
ok "Token hợp lệ — bot @${BOTNAME}"

# ----------------------------------------------------------------- 7. bắt Telegram ID -> allowlist
say "Bước 7/8 — Khóa quyền: chỉ bạn được dùng bot"
# Dừng bridge nếu đang chạy để getUpdates không bị tranh chấp.
tmux kill-session -t "$SESSION" 2>/dev/null || true
printf "\n👉 Mở Telegram, tìm \033[1m@%s\033[0m và gửi 1 tin bất kỳ (vd: hi) NGAY BÂY GIỜ.\n" "$BOTNAME"
printf "   (Bỏ qua bước tự bắt ID? Nhấn Ctrl-C rồi tự ghép bằng /telegram:access trong phiên claude.)\n\n"
UID_FOUND=""
for i in $(seq 1 6); do
  RESP="$(curl -s -m 65 "https://api.telegram.org/bot${TOKEN}/getUpdates?timeout=55&offset=-1" || true)"
  UID_FOUND="$(printf '%s' "$RESP" | { "$PY" - <<'PYEOF' 2>/dev/null || true
import sys, json
try: d = json.load(sys.stdin)
except Exception: sys.exit(0)
for u in d.get("result", []):
    m = u.get("message") or u.get("edited_message") or {}
    frm = m.get("from", {})
    if frm.get("id"):
        print(frm["id"]); break
PYEOF
} )"
  [ -n "$UID_FOUND" ] && break
  printf "   ...chưa thấy tin, đang chờ tiếp (lần %s/6)\n" "$i"
done
[ -n "$UID_FOUND" ] || die "Không bắt được tin nhắn. Chạy lại installer, hoặc dùng pairing thủ công."
cat > "$CH_DIR/access.json" <<JSONEOF
{
  "dmPolicy": "allowlist",
  "allowFrom": ["${UID_FOUND}"],
  "groups": {},
  "pending": {},
  "mentionPatterns": ["@${BOTNAME}"]
}
JSONEOF
ok "Đã khóa allowlist cho Telegram ID ${UID_FOUND}"

# ----------------------------------------------------------------- 8. khởi động
say "Bước 8/8 — Khởi động bridge"
chmod +x "$KIT_DIR/start-bridge.sh" "$KIT_DIR/stop-bridge.sh" 2>/dev/null || true
BRIDGE_WORKDIR="$WORKDIR" TGBRIDGE_SESSION="$SESSION" bash "$KIT_DIR/start-bridge.sh"

cat <<DONE

────────────────────────────────────────────────────────
🎉 XONG! Nhắn cho @${BOTNAME} trên Telegram để chat với Claude.

Quản lý:
  Bật:   ./start-bridge.sh
  Tắt:   ./stop-bridge.sh
  Xem:   tmux attach -t ${SESSION}   (thoát: Ctrl-b rồi d)
  Log:   ~/.claude/channels/telegram/bridge.log

Lưu ý: sau khi REBOOT server, chạy lại ./start-bridge.sh (không có systemd).
────────────────────────────────────────────────────────
DONE
