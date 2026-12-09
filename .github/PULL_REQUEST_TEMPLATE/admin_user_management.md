Markdown
## Admin Feature Summary
- [Describe updates to creating, editing, activating, or deactivating staff/admin accounts]

## Affected Files & Database
- **Frontend:** `src/pages/admin/Users.tsx` (or `src/components/UserManagementTable.tsx`)
- **Supabase:** `profiles` / `users` table & Auth admin functions

## Admin & Security Checklist
- [ ] Only users with `admin` role can access this page and perform mutations
- [ ] Admins cannot accidentally delete or demote their own active account
- [ ] Email validation and password reset triggers work properly
- [ ] Verified build passes without errors (`npm run build`)

## Screenshots
[Attach screenshots of the User Management table and Add/Edit User modal]
