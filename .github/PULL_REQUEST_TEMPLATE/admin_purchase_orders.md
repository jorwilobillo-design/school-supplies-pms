## Admin Feature Summary
- [Describe updates to creating, approving, and receiving supplier purchase orders]

## Affected Files & Database
- **Frontend:** `src/pages/admin/PurchaseOrders.tsx`
- **Supabase:** `purchase_orders`, `purchase_order_items`, and `products` stock increments

## Admin & Security Checklist
- [ ] Marking a Purchase Order as "Received" accurately increments product stock counts
- [ ] Cost price and quantity totals calculate accurately without rounding bugs
- [ ] Status transitions (`Draft` -> `Pending` -> `Approved` -> `Received`) are enforced
- [ ] Audit timestamp and approving admin ID are recorded

## Screenshots
[Attach screenshots of the Purchase Order creation and approval flow]
