# HopePMS deployment troubleshooting

## Vercel says package.json is invalid JSON

1. Open the failed deployment and check its source repository, branch, and commit.
2. Open `package.json` in that exact version of the repository.
3. Remove any comments, including a leading `//`, and fix any trailing commas.
4. Commit the correction and check that Vercel builds the new commit.

## The deployed page is blank

Open the browser's console for the HopePMS tab and reload. If the first
error says `supabaseUrl is required` or `supabaseKey is required`, check
these variables in the Vercel project that serves the live domain:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Set them for Production and redeploy. Use the Supabase publishable or
anon key for the frontend. Keep private keys out of the repository.

## Account confirmation opens localhost

1. Open the project's Supabase dashboard and go to Authentication → URL Configuration.
2. Set Site URL to the live HopePMS URL.
3. Confirm that the deployed signup redirect is allowed and that the live
   `/auth/callback` URL is allowed for Google sign-in.
4. Test with a fresh confirmation email from the live site.
