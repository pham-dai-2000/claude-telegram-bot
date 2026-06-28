# Zalo DAS groups and Digital HUB Plus automation notes

Session-derived notes for authorized OpenClaw `zalouser` automations around DAS groups and Digital HUB Plus.

## DAS group monitoring

The user authorized live monitoring for all Zalo groups whose names contain `DAS`. The durable pattern is:

1. Resolve group list with `directory groups list --channel zalouser --query DAS`.
2. Persist an allowlist of exact group IDs/names outside the skill, e.g. `/opt/data/zalo_das_groups.json`.
3. Use **one unified persistent listener** for the Zalo account, not separate listeners per group/contact. Zalo Web can close duplicate connections.
4. In the listener, filter inbound messages by the allowlist and append only matching messages to a JSONL queue such as `/opt/data/zalo_das_groups_inbox.jsonl`.
5. Report/summarize from the queue; do not promise historical group backfill before the listener was enabled.

Known authorized DAS listener shape from the session:

- Count resolved: 40 groups containing `DAS`.
- Queue path used: `/opt/data/zalo_das_groups_inbox.jsonl`.
- Unified listener also preserved the existing Anh Khôi DM queue so only one Zalo Web listener runs.

## Scheduled Digital HUB Plus messages

The user configured scheduled messages for group `Digital HUB Plus`:

- Group ID: `group:8182166734717258361`.
- Tuesday 09:00 Vietnam time: weekly Group Coaching notice; message must dynamically include the current Tuesday date as `dd/mm`.
- Tuesday 14:00 Vietnam time: send the Google Meet link message:

```text
@All Mọi người truy cập link google meet này để tham gia Group Coaching nhé!
https://meet.google.com/qij-obua-dqq
```

Implementation pattern:

- Use script-only cron (`no_agent=true`) so success stays silent and user does not get boilerplate.
- If Hermes cron uses UTC, schedule 09:00 Asia/Ho_Chi_Minh as `0 2 * * 2`, and 14:00 Asia/Ho_Chi_Minh as `0 7 * * 2`.
- Scripts should send with `openclaw message send --channel zalouser --target group:8182166734717258361 --message ...` and print only errors; success should print nothing.

## Result-only responses

The user strongly prefers result-only Zalo/POS automation messages. Do not expose tool traces, command names, file paths, cron IDs, or execution-management boilerplate unless explicitly requested. For status confirmations, answer with the operational result only.
