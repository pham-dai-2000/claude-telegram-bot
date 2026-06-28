# Zalo Personal: live reporting + desync recovery

Session-derived notes for authorized Zalo personal monitoring/reply through OpenClaw `zalouser`.

## What went wrong

A periodic history-backfill approach (`listener.requestOldMessages(ThreadType.User, null)`) can show stale results even when the Zalo mobile app clearly shows new messages. In this session:

- The app screenshot showed new Anh Khôi messages, including questions.
- `zalouser` history still returned older messages and a self-sent message as newest.
- A cron job that only checked “newest filtered history message is inbound” therefore did nothing.
- Starting an ad-hoc history/listener script while a persistent listener was active triggered a duplicate web connection warning and could disrupt capture.

## Recovery sequence for stale/desynced Zalo Web session

When the app/screenshot proves messages exist but `zalouser` cannot see them:

1. Pause any auto-reply cron for that contact.
2. Kill the persistent listener process.
3. Log out local `zalouser` auth:

   ```bash
   npx -y openclaw@latest channels logout --channel zalouser
   ```

4. Generate a new QR login:

   ```bash
   npx -y openclaw@latest channels login --channel zalouser
   ```

5. Send the printed QR image immediately with `MEDIA:/tmp/openclaw/openclaw-zalouser-qr-default.png`.
6. After login succeeds, verify:

   ```bash
   npx -y openclaw@latest directory self --channel zalouser
   ```

7. Restart the persistent listener, then resume the auto-reply/reporting cron.
8. Ask for a fresh inbound test message if historical messages still do not backfill.

## Better architecture for ongoing “reply + report me” workflows

For a single explicitly authorized peer:

- Run one persistent live listener for that peer only.
- Append inbound messages to a JSONL queue such as `/opt/data/zalo_anh_khoi_inbox.jsonl`.
- Keep auto-reply and user-reporting as separate cron jobs that process the queue with independent state files:
  - `/opt/data/.zalo_anh_khoi_autoreply_state.json`
  - `/opt/data/.zalo_anh_khoi_report_state.json`
- The reporting cron should be script-only/no-agent and print nothing when there is no new message, so Telegram stays silent.
- The auto-reply cron should use an LLM only after the queue shows an unhandled inbound message.

## Important operational pitfalls

- Only one Zalo Web listener can be active per account. Do not run one-off `requestOldMessages` scripts while the persistent listener is supposed to capture live messages unless you intentionally pause/kill the listener first.
- Cron `script` paths are resolved under the scheduler scripts directory (observed as `/opt/data/scripts/` for this profile), not arbitrary absolute paths. If a cron run says `Script not found`, put the script where the scheduler expects or use the proper relative name.
- User screenshots are valid evidence when API output disagrees. Do not insist the API is complete; use the screenshot to answer/send immediately, then fix sync separately.
- QR codes expire quickly and may be reported invalid. Regenerate and send the fresh QR immediately; distinguish old process timeout notifications from the current QR process.
