# Pancake POS paid revenue reporting

Use this note for concise paid-revenue reports from Pancake POS/POS Pages.

## Task shape

When the user asks for revenue (for example “doanh thu tháng gần nhất”), default to:

- the user's configured shop (`PANCAKE_SHOP_ID`, currently expected to be AI DIGITAL PRODUCT when set)
- the last 30 days unless a calendar month is explicitly requested
- **paid orders only**, not all returned POS orders
- chat response only; do not save raw exports unless asked

## Endpoint

```bash
GET https://pos.pages.fm/api/v1/shops/$PANCAKE_SHOP_ID/orders?api_key=$PANCAKE_API_KEY&page=1&page_size=100
```

The API may return unpaid orders with `status_name: "new"`, so status alone is not enough.

## Paid predicate

A verified successful payment can appear in `payment_purchase_histories`:

```json
{
  "type": "techcombank",
  "amount": 147000,
  "result_code": "0",
  "ipn_reply": true
}
```

Recommended logic:

```python
histories = order.get('payment_purchase_histories') or []
success = [h for h in histories if str(h.get('result_code')) == '0' and h.get('ipn_reply') is True]
direct = sum(order.get(k) or 0 for k in [
    'prepaid', 'cash', 'transfer_money', 'charged_by_card', 'charged_by_momo', 'charged_by_qrpay'
])
is_paid = bool(success) or direct > 0
paid_amount = sum(h.get('amount') or 0 for h in success) or direct
```

## Output format

## Output format

Keep the Telegram report compact and result-only. For simple requests such as “Báo cáo POS hôm nay” or “Báo cáo lại xem”, do not include tool traces, command names, file paths, endpoint explanations, or diagnostic boilerplate. Return only the business result.

Include only what the question needs:

- date/range
- order count in period
- paid order count
- total paid revenue
- latest paid orders without phone numbers when there are any

For a zero-order day, a short statement/table is enough. Avoid showing API keys, phone numbers, raw JSON, or dumping full order data.
