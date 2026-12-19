# KindWays sign-in page

The hosted form uses a client-specific Cognito classic theme. Keep this step separate from publishing the app bundle. When recreating the stack, open the KindWays user pool in Mumbai and choose **App clients → KindWaysBrowser → Login pages → Hosted UI (classic) style → Edit**. Upload **KindWays.png** and **KindWays.css** together and save. Leave OAuth, permissions and the branding version unchanged.

From the design folder, set `KW_SITE` to the deployed HTTPS root URL with its trailing slash. With Playwright Chromium installed, run `node checks/branding.mjs`. It checks the published logo and renders the hosted styles on an inert form at 320, 390 and 1366 pixels. The screenshots go to the ignored preview folder. The check never enters credentials or submits the form.
