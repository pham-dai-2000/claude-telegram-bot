# Telegram ↔ Claude Code — Bộ cài bàn giao

Cho phép **chat với Claude Code từ Telegram**: bạn nhắn cho bot riêng của mình,
Claude xử lý ngay trên server (truy cập file thật) và trả lời lại trong cùng khung chat.
Dùng tính năng **Channels** chính thức của Claude Code (research preview).

> Mỗi người nhận tự tạo **bot riêng** và **tài khoản Claude riêng** — token/tài
> khoản không bàn giao kèm được vì lý do bảo mật.

---

## 🤖 Dành cho Claude Code (khi người dùng gửi link repo này)

Nếu bạn là Claude Code và người dùng yêu cầu "cài cái này" kèm link repo, hãy làm:

1. **Kiểm tra điều kiện**: `claude -p "hi"` phải trả lời (đã đăng nhập); có `curl`, quyền root/sudo.
2. **Hỏi người dùng token bot** từ [@BotFather](https://t.me/BotFather) (họ phải tự tạo bot, gửi `/newbot`).
3. **Clone & chạy**:
   ```bash
   git clone <REPO_URL> /tmp/tg-bridge && cd /tmp/tg-bridge
   chmod +x *.sh
   ./install.sh "<BOT_TOKEN>"
   ```
4. Script sẽ in dòng *"gửi 1 tin cho @<bot>"* — **bảo người dùng mở Telegram nhắn cho bot**;
   script tự bắt Telegram ID của họ và khóa allowlist. Nếu chạy nền/không thấy nhắc,
   theo dõi để biết khi nào cần người dùng nhắn.
5. Xong: báo người dùng nhắn cho bot để chat. Quản lý bằng `./start-bridge.sh` / `./stop-bridge.sh`.

Lưu ý: KHÔNG nhúng token vào repo hay commit. Token chỉ nằm ở `~/.claude/channels/telegram/.env` (local).

---

## Điều kiện cần (trên server Linux của người nhận)

1. **Claude Code đã cài và ĐÃ ĐĂNG NHẬP** — chạy thử `claude -p "hi"` phải ra trả lời.
   (Bản ≥ 2.1.80, xác thực qua claude.ai hoặc Console API key. Không hỗ trợ Bedrock/Vertex/Foundry.)
2. **Quyền root / sudo** (để cài `bun`, `tmux`, `unzip` qua apt).
3. **`curl`** và **`python3`** (hầu hết server có sẵn).
4. **Một bot Telegram**: mở [@BotFather](https://t.me/BotFather) → `/newbot` →
   đặt tên + username kết thúc bằng `bot` → **copy token** (dạng `123456:ABC...`).

---

## Cài đặt — 1 lệnh

```bash
cd telegram-claude-bridge
chmod +x install.sh start-bridge.sh stop-bridge.sh
./install.sh <BOT_TOKEN>        # hoặc ./install.sh rồi dán token khi được hỏi
```

Trong lúc chạy, script sẽ **yêu cầu bạn gửi 1 tin cho bot trên Telegram** để bắt
đúng Telegram ID của bạn và khóa quyền chỉ cho mình bạn. Làm theo nhắc trên màn hình.

Xong là bot chạy nền và sẵn sàng nhận tin.

### Script tự làm gì
1. Cài `unzip`, `tmux`, `bun` (nếu thiếu) + đưa `bun` vào PATH.
2. Cài plugin `telegram@claude-plugins-official`.
3. Cấp sẵn quyền cho 4 tool telegram trong `~/.claude/settings.json`
   (tên tool dùng **gạch dưới**: `mcp__plugin_telegram_telegram__reply`…) → bot
   trả lời không bị hỏi duyệt mỗi lần.
4. Đặt cờ `hasCompletedOnboarding` + tin tưởng thư mục trong `~/.claude.json` →
   bridge khởi động headless, không kẹt wizard.
5. Lưu token vào `~/.claude/channels/telegram/.env` (quyền 600).
6. Bắt Telegram ID của bạn → ghi allowlist `~/.claude/channels/telegram/access.json`.
7. Khởi động bridge trong tmux có vòng lặp tự restart.

---

## Quản lý hằng ngày

```bash
./start-bridge.sh     # bật (chạy nền)
./stop-bridge.sh      # tắt
tmux attach -t tgbridge   # xem trực tiếp phiên (thoát: Ctrl-b rồi d)
cat ~/.claude/channels/telegram/bridge.log   # log khởi động lại
```

- **Sau khi reboot server**: chạy lại `./start-bridge.sh` (không có systemd nên không tự bật).
- **Đổi tên session / thư mục làm việc**: đặt biến `TGBRIDGE_SESSION=...`,
  `BRIDGE_WORKDIR=...` trước khi chạy script.

---

## Bảo mật

- Chỉ Telegram ID trong allowlist nhắn được; người lạ nhắn bot bị **bỏ qua im lặng**.
- Các thao tác ngoài việc nhắn tin (chạy lệnh, đọc/sửa file…) → Claude **hỏi duyệt
  ngay trên Telegram** (relay quyền). Chỉ duyệt khi bạn hiểu yêu cầu.
- Thêm người khác: trong phiên claude gõ `/telegram:access` để ghép cặp, hoặc thêm
  ID vào `allowFrom` trong `access.json` rồi không cần restart (server tự đọc lại).

---

## Gỡ lỗi nhanh

| Hiện tượng | Cách xử lý |
|---|---|
| Bot không trả lời | Kiểm tra `tmux ls` có `tgbridge`? Xem `bridge.log`. Chạy `claude -p "hi"` xem đã đăng nhập chưa. |
| Hỏi duyệt mỗi lần trả lời | Tên tool trong `settings.json` phải dùng **gạch dưới** rồi `./stop-bridge.sh && ./start-bridge.sh`. |
| Kẹt ở wizard/login khi attach | Cờ onboarding/trust chưa set — chạy lại `./install.sh`. |
| `bun: command not found` khi chạy channel | `ln -sf ~/.bun/bin/bun /usr/local/bin/bun`. |

---

## Gỡ cài đặt

```bash
./stop-bridge.sh
claude plugin uninstall telegram@claude-plugins-official
rm -rf ~/.claude/channels/telegram
# (tùy chọn) xóa 4 dòng quyền telegram trong ~/.claude/settings.json
```
