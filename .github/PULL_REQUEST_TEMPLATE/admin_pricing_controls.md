## Admin Feature Summary
- [Describe updates to bulk price adjustments, markup percentages, or promotional discounts]

## Affected Files & Database
- **Frontend:** `src/pages/admin/PricingSettings.tsx`
- **Supabase:** `products` (`cost_price`, `selling_price`, `discount_rate`)

## Admin & Security Checklist
- [ ] Selling price cannot be accidentally set below cost price without a warning
- [ ] Bulk category markup updates calculate and preview new prices before saving
- [ ] Updated prices immediately reflect in the POS and Inventory views
- [ ] Currency formatting (`₱` / PHP) displays consistently

## Screenshots
[Attach screenshots of the Pricing & Discount configuration screen]
