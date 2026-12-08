# HopePMS QA Test Case — Grant and Revoke Permissions

## Objective
Verify that granting and revoking product editing access changes what a test account can do.

## Test Steps
1. In the approved test environment, open Users & Access as a Superadmin.
2. In a separate browser session, sign in with an approved test account that starts without product editing access. Open Products and check whether the account can edit an approved sample product.
3. As the Superadmin, grant the test account product editing access.
4. Return to the test account session, refresh Products, and check whether the sample product can now be edited.
5. As the Superadmin, revoke the same permission.
6. Refresh Products in the test account session and check whether editing access has been removed.

## Expected Result
The test account can edit the sample product after access is granted. After access is revoked, it can no longer edit the product.

## Actual Result
I clicked Users & Access using my USER account. The current page refreshed, and the Users & Access screen did not open. I could not reach the controls to grant or revoke permissions.

**Status:** Blocked. The grant-and-revoke test still needs to be run with an approved Superadmin account.
