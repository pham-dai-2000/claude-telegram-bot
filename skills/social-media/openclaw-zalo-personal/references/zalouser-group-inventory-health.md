# Zalo Personal group inventory and health checks

Session-derived notes for reporting the user's Zalo group state through OpenClaw `zalouser`.

## What is reliably available

- `directory groups list --channel zalouser` reliably returns the group inventory and names. In this session it returned 190 groups.
- `api.getUnreadMark()` can report conversations manually marked/unread by Zalo; group results are under `data.convsGroup` and can be mapped to names with `api.getGroupInfo(ids)`.
- Group membership/info can be checked with `api.getGroupInfo(groupId)`.

## What is not a reliable “health” signal

- Being able to list all groups does **not** mean historical group message content is readable.
- `openclaw message read --channel zalouser --target group:...` may return “Message action read not supported for channel zalouser.”
- `api.getGroupChatHistory(groupId, n)` may return HTTP 404 even for groups that `directory groups list` and `getGroupInfo` can see.

## Reporting pattern for this user

The user strongly prefers result-only Telegram replies. For group inventory/health requests:

1. Verify that group listing works.
2. If asked whether groups have problems, state only what was verified, e.g. “Đọc được 190 nhóm, chưa thấy lỗi khi lấy danh sách nhóm.”
3. If asked to list groups, list names only unless IDs are explicitly requested.
4. Do not include command lines, tool names, file paths, job IDs, or implementation details in the final response.
5. If asked for unread groups, use `getUnreadMark()` and return only unread group names/count; if none: “Không có nhóm Zalo nào đang ở trạng thái chưa đọc.”

## Caveat wording

Use concise caveats only when needed:

- “Em chỉ xác nhận được trạng thái danh sách/đánh dấu chưa đọc; không xác nhận được nội dung lịch sử chat cũ của nhóm nếu Zalo không trả qua API.”
