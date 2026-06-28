# Zalo unread groups and result-only reporting notes

Session-derived notes for OpenClaw `zalouser` reporting tasks.

## Reporting unread Zalo groups

`zalouser`/`zca-js` exposes unread markers via `api.getUnreadMark()`.

Observed response shape:

```ts
{
  data: {
    convsGroup: Array<{ id: number; cliMsgId: number; fromUid: number; ts: number }>;
    convsUser: Array<{ id: number; cliMsgId: number; fromUid: number; ts: number }>;
  };
  status: number;
}
```

For “Báo cáo các nhóm Zalo mà tôi chưa đọc”:

1. Login with saved OpenClaw `zalouser` credentials.
2. Call `api.getUnreadMark()`.
3. Use `data.convsGroup` only.
4. If empty, answer result-only: `Không có nhóm Zalo nào đang ở trạng thái chưa đọc.`
5. If non-empty, map IDs to names with `api.getGroupInfo(ids)` and present only group names/IDs/counts; avoid command output.

Minimal script pattern:

```js
import fs from 'node:fs';
import { Zalo } from '<zca-js/dist/index.js>';
const credentials = JSON.parse(fs.readFileSync('<credentials.json>', 'utf8'));
const api = await new Zalo().login(credentials);
const unread = await api.getUnreadMark();
const groups = unread?.data?.convsGroup || [];
const ids = groups.map(g => String(g.id));
const info = ids.length ? await api.getGroupInfo(ids) : { gridInfoMap: {} };
const result = groups.map(g => ({
  id: 'group:' + String(g.id),
  name: info.gridInfoMap?.[String(g.id)]?.name || '(Không lấy được tên)',
  ts: g.ts,
  fromUid: String(g.fromUid || ''),
  cliMsgId: String(g.cliMsgId || '')
}));
```

## Result-only user-facing reporting

The user explicitly corrected notification style: for Zalo reports and cron-style updates, return only the result content. Do not include:

- command lines
- job IDs
- `Cronjob Response:` headers
- “To stop/manage this job…” boilerplate
- implementation explanations

Example:

```text
Anh Khôi vừa nhắn: Hermes và claude con nào xịn hơn ?
```

not:

```text
Cronjob Response: zalo-anh-khoi-report-new-messages
(job_id: ...)
...
To stop or manage this job...
```

When using script-only cron jobs (`no_agent=true`), make stdout exactly the desired user-facing message and print nothing when there is nothing to report.
