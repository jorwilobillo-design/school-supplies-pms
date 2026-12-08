# HopePMS QA Test Case — Protected Page Access

## Objective
Verify that a signed-out visitor cannot view a protected dashboard page.

## Test Steps
1. Sign in to HopePMS with an approved test account.
2. Open a dashboard page that requires sign-in and copy its URL.
3. Open an incognito window and paste the copied URL.
4. Observe whether the login screen or dashboard content appears.

## Expected Result
HopePMS prompts the visitor to sign in. The protected dashboard content remains hidden.

## Actual Result
While signed in, I could open the Supplies Overview dashboard. When I opened the same dashboard URL in an incognito window without signing in, HopePMS showed the login page and kept the dashboard hidden.

**Status:** Pass
