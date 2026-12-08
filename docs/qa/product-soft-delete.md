# HopePMS QA Test Case — Product Soft-Delete

## Objective
Verify that deleting a product removes it from the active inventory and preserves its record for audit.

## Test Steps
1. In the approved test environment, sign in with an account that can delete products.
2. Open Products and note the code of an approved sample product.
3. Delete the sample product, refresh the active inventory, and search for its code.
4. Using an approved Superadmin account, check the audit view for the same product code.

## Expected Result
The product disappears from the active inventory. Its record remains visible to the Superadmin as deleted or inactive.

## Actual Result
Blocked. During the earlier inventory check, my USER account showed “No products found.” I could not select a sample product to delete or verify its audit record. This test needs an approved sample product and access to the deletion and audit features.
