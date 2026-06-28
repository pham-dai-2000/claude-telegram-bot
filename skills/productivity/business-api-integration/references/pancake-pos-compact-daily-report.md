# Pancake POS compact daily reports

Use this note when the user asks a short recurring POS question such as “Báo cáo đơn POS hôm nay”.

## Lesson from session

The user noticed high token usage for a simple daily POS report. For this class of request, avoid broad discovery unless required. The environment and shop are already known for the user:

- `PANCAKE_API_KEY` should be read from env.
- `PANCAKE_SHOP_ID` is expected to be `714317363` / AI DIGITAL PRODUCT when set.
- Report paid orders only.
- Do not save API exports to files.
- Keep the Telegram response result-only.

## Minimal workflow

1. Use a single direct orders API call/page loop against `/api/v1/shops/$PANCAKE_SHOP_ID/orders`.
2. Filter to today in `Asia/Ho_Chi_Minh` unless the user specifies a different date/range.
3. Apply the paid-order predicate from `pancake-pos-revenue-reporting.md`.
4. Return only the compact result:

```text
Báo cáo POS hôm nay <dd/mm/yyyy>

Tổng đơn: N
Đơn đã thanh toán: M
Doanh thu đã nhận: Xđ
```

If there are paid orders, include only a short table with time, customer name, and paid amount. Do not include phone numbers, command traces, file paths, API metadata, or implementation explanation.

## Avoid

- Do not run broad file/session searches for every recurring daily report unless the credential/shop config is missing.
- Do not explain token usage or internals unless the user explicitly asks.
- Do not use exploratory endpoints when the `/orders` endpoint and paid predicate are already documented.
