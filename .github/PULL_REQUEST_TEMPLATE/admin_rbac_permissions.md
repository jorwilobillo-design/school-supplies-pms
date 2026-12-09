## Admin Feature Summary
- [Describe updates to role permissions, protected routes, or Supabase Row-Level Security (RLS)]

## Affected Files & Database
- **Frontend:** `src/components/ProtectedRoute.tsx` / `src/context/AuthContext.tsx`
- **Supabase:** RLS policies for Admin vs. Cashier/Staff roles

## Admin & Security Checklist
- [ ] Non-admin users attempting to visit `/admin/*` URLs are redirected safely
- [ ] Admin-only buttons (Delete, Void Transaction, Price Override) are hidden for Staff
- [ ] Verified Supabase RLS rejects unauthorized API requests from non-admin tokens
- [ ] Tested login sessions across both Admin and Staff accounts

## Screenshots
[Attach screenshots or test logs verifying role restrictions]
