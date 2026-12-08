# HopePMS QA Test Case — Users & Access Permissions

## Objective
Verify that Users & Access is restricted to Superadmins.

## Test Steps
1. Sign in with an approved Superadmin account.
2. Open Users & Access and copy its URL.
3. Open an incognito window and sign in with an approved Staff account.
4. Check whether Users & Access appears in the Staff sidebar.
5. Paste the Users & Access URL into the Staff session and observe what opens.

## Expected Result
The Superadmin can open Users & Access. The Staff account cannot view or manage users or their permissions, even when opening the URL directly.

## Actual Result
Not run yet.
