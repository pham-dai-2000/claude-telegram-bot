# Zalo DAS operations automation planning

Session-derived planning notes for automating Zalo groups whose names include `DAS`.

## User-facing constraints to state upfront

- Group list and unread marks are readable.
- Historical group message backfill is not reliable; group content automation should be designed around listeners capturing new messages from activation onward.
- Do not promise native Zalo poll/vote creation unless the current `zalouser` API path is verified. Prefer message-based voting with numeric replies (`1/2/3`) and listener aggregation.
- For this user, Zalo reports should be result-only: no command traces, job IDs, script paths, or cron-management boilerplate.

## Inputs to request before implementation

Ask for or derive, then get approval for:

1. Approved list of DAS groups to monitor; exclude false positives even if the name contains `DAS`.
2. Which groups are read-only report groups vs. groups where replies are allowed.
3. CEO identity: Zalo name/peer ID, groups they speak in, and authority rules.
4. Safety policy for actions requested by CEO:
   - safe: answer/schedule confirmations directly;
   - medium: draft and ask owner/CEO to approve;
   - risky: money, legal, refund, HR, serious complaints → do not auto-reply.
5. Weekly coach schedule, timezone, group IDs, CEO DM ID, meeting links, and reminder offsets.
6. Attendance confirmation format and deadline.
7. Fanpage source, preferably Graph API/Page token; scraping public pages is a fallback and less stable.
8. FAQ/knowledge base for basic customer questions.
9. Permission to store Zalo message logs/queues on the server and retention rules.

## Suggested architecture

- One persistent listener per allowed group/contact writes JSONL events to queues.
- A summarizer/report cron reads queues and emits daily DAS-group reports.
- A separate action agent handles only approved safe actions and writes an audit record.
- Coach reminders are scheduled jobs keyed by event date/time and group/CEO targets.
- Attendance is implemented as reply-based voting unless native poll support is verified.
- Fanpage reposting uses Graph API when available; detect new posts, dedupe by post ID, then send the link + approved caption to configured groups.

## Daily DAS group report shape

Keep compact and operational:

```text
Báo cáo nhóm DAS hôm nay

1. DAS Support
- Tin mới: 12
- Việc cần xử lý: 2
- Khách hỏi thanh toán: 1

2. DAS - Tech
- Không có vấn đề quan trọng
```

Only include groups with activity/issues unless the user asks for the full monitored list.
