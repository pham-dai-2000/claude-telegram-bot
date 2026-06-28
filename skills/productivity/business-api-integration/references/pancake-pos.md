# Pancake POS / POS Pages API Notes

Session-derived notes for integrating Pancake POS through `pos.pages.fm`. Do not store real API keys here.

## Base endpoint verified

List shops:

```bash
curl 'https://pos.pages.fm/api/v1/shops?api_key=YOUR_SECRET_TOKEN'
```

With an invalid key, the API returns HTTP 403 with JSON similar to:

```json
{
  "message": "api_key is invalid",
  "success": false,
  "error_code": 105
}
```

With a valid key, the API returns HTTP 200 and a JSON object with `success: true`. The shop list may appear under `data` and shop objects include fields such as:

```json
{
  "id": 123456789,
  "name": "Example Shop",
  "currency": "VND"
}
```

## Recommended Hermes env vars

```bash
PANCAKE_API_KEY="..."
PANCAKE_SHOP_ID="..."
```

If writing these into Hermes env, use the active env path from `hermes config env-path` and set permissions to `0600` on POSIX systems.

## Safe probe pattern

Use Python or curl to call the shops endpoint, but do not print the full key or full business dataset. Print only:

- HTTP status
- `success`
- `message` / `error_code` if present
- shop count
- limited fields from first shops: `id`, `name`, `currency`

## Orders endpoint verified

List orders for a shop:

```bash
curl 'https://pos.pages.fm/api/v1/shops/$PANCAKE_SHOP_ID/orders?api_key=$PANCAKE_API_KEY&page=1&page_size=100'
```

Observed successful response shape:

- top-level keys include `data`, `success`, `page_size`, `total_pages`, `page_number`, `total_entries`, and `aggs`.
- order objects include fields such as `id`, `inserted_at`, `updated_at`, `status`, `status_name`, `bill_full_name`, `bill_phone_number`, `items`, `items_length`, `total_quantity`, `total_price`, `shipping_fee`, `cod`, `prepaid`, `cash`, `transfer_money`, `payment_purchase_histories`, `order_link`.
- `orders/search` and `orders/list` may return `{"message":"Bạn không có quyền xem đơn hàng này","success":false}` for the same key, while `/orders` works.

### Paid-order filtering

Do **not** treat every returned order as paid. Pancake can return orders with `status_name: "new"` that are unpaid. For this user's reporting style, filter to successfully paid orders only unless they explicitly ask for all orders.

A verified successful QR/bank payment appears in `payment_purchase_histories` with:

```json
{
  "type": "techcombank",
  "amount": 147000,
  "result_code": "0",
  "ipn_reply": true
}
```

Recommended predicate for paid orders:

```python
histories = order.get("payment_purchase_histories") or []
success_payments = [
    h for h in histories
    if str(h.get("result_code")) == "0" and h.get("ipn_reply") is True
]
direct_paid = sum(order.get(k) or 0 for k in [
    "prepaid", "cash", "transfer_money", "charged_by_card", "charged_by_momo", "charged_by_qrpay"
])
is_paid = bool(success_payments) or direct_paid > 0
paid_amount = sum(h.get("amount") or 0 for h in success_payments) or direct_paid
```

When presenting paid-order reports, include count, total paid amount, and a concise table. Avoid showing phone numbers unless the user asks.

### Persistence preference

For Pancake/POS reporting tasks, avoid writing raw JSON/CSV exports to server files unless the user explicitly requests an export. Default to reading from the API and returning results in chat. If a temporary file is created accidentally or for debugging, delete it and verify removal.

## Next endpoints to discover

After orders are working, discover or confirm endpoints for:

- products
- inventory
- customers
- revenue/reporting

Do not guess destructive/write endpoints. Start with read-only list endpoints and verify response shapes before building automations.
