# HopePMS QA Test Case — Sign Out

## Objective
Verify that signing out ends the current session and prevents access to the dashboard until the user signs in again.

## Test Steps
1. Open Supplies Overview while signed in and copy its URL.
2. Click Sign Out and check which page appears.
3. Paste the saved dashboard URL into the same browser tab and check what opens.

## Expected Result
HopePMS displays the login page after sign-out. Reopening the dashboard URL also displays the login page.

## Actual Result
After I clicked Sign Out, HopePMS displayed the login page. I then opened the saved Supplies Overview URL in the same tab, and the login page appeared again.

**Status:** Pass
