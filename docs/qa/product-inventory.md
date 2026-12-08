# HopePMS QA Test Case — Add and Edit a Product

## Objective
Verify that a user with inventory permissions can add a product and save changes to it.

## Test Steps
1. Sign in with an account that has inventory permissions.
2. Open Products and add an approved test product named QA Test Notebook.
3. Select a category, fill in the required fields, and save.
4. Confirm the product appears in the list with the correct category.
5. Open the same product, change its name to QA Test Notebook Updated, and save.
6. Refresh the page and verify that the updated name still appears.

## Expected Result
The product appears in the list with the selected category. The edited name remains after refreshing, and the edit does not create a duplicate product.

## Actual Result
I opened Products using an account labeled USER. The Inventory Management page loaded and displayed “No products found.” I did not see an Add Product button or any product rows to edit, so I could not verify whether adding a product or saving edits works.

**Status:** Blocked. An account with inventory editing permissions is needed to complete the test.
