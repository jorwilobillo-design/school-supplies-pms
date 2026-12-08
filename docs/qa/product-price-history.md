# HopePMS QA Test Case — Product Price History

## Objective
Verify that changing a product's price adds a history entry and preserves any existing price history.

## Test Steps
1. Sign in with an approved account that can edit product prices and view price history.
2. Open an approved test product and note its current price and any existing history entries.
3. Change the price and save.
4. Refresh the product page and check its current price and price history.

## Expected Result
The updated price remains after refreshing. A new history entry records the price change, and any earlier entries are still available.

## Actual Result
I opened Products using my USER account. The page displayed “No products found,” so there was no product I could open to change its price or check its price history.

**Status:** Blocked. I need a test product and access to edit its price and view its history.
