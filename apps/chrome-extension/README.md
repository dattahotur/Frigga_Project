# LeakLens for Chrome

| App | Setup from the repository root | Folder to load |
| --- | --- | --- |
| [Live LeakLens](https://leaklens-dattahotur.vercel.app) | Run `npm run extension:live` with Node installed | `dist/chrome-extension` (LeakLens Live) |
| [Local LeakLens](http://localhost:5173) | Start the local stack | `apps/chrome-extension` (LeakLens) |

The live build uses the Vercel origin for the dashboard and API proxy. It has no localhost permission. Keep the two folders separate. After updating the repo, rerun the live build and click **Reload** on its Chrome extension card. If the free backend is asleep, open the app first and wait for it to load before linking.

1. Sign into a personal account, add a plan and check its domain. Choose a suggestion to fill the domain automatically. Demo accounts cannot issue linking keys.
2. In `chrome://extensions` turn on Developer mode and choose **Load unpacked**. Select the matching folder above. Pin the extension.
3. In Browser Extension on the dashboard generate a private key. Click the field, copy and paste into the popup. Do not share this key. It allows supported plan discovery, event delivery and self-revocation for 30 days. Only a digest is stored on the server. Chrome stores the key locally, so use a trusted profile.
4. Select a site and accept its Chrome permission. Only one plan per hostname can be selected. Supported domains are netflix.com, open.spotify.com, youtube.com, canva.com, chatgpt.com and primevideo.com, plus their www variants. Only HTTPS visits qualify.
5. Keep that tab active in the focused window for 60–90 seconds. Refresh the dashboard. Usage Analytics should show a browser visit. Refresh the site and verify that the count stays unchanged within 30 minutes. Pause and try another site. Check that unselected, background and incognito activity is excluded. Test declining permission and offline recovery too.
6. Revoke and disconnect in the popup or revoke from the app. Clear the extension locally on shared machines. If a linked plan disappears, refresh the popup and reconnect to clear stale choices.

The worker samples at 30-second intervals. It requires two observations separated by at least 30 seconds. Chrome may delay alarms. A long open tab can generate another event after the cooldown. An interruption or reload may delay recording. This measures visits, including ordinary YouTube visits, without proving premium usage or playback. TVs and mobile apps require manual entries.

Only a plan ID, supported domain, event UUID and timestamp leave the extension as usage data. The server sets the source. The worker stores a retry queue, cooldown times and five recent synced visits locally. No page contents, query strings, browsing history or external account cookies are sent.

For a different deployment, change the origin in `scripts/extension-live.js` to your trusted frontend with a same-origin API proxy. Build into a fresh folder and link a new key. For automated local testing, install Playwright Chromium and run `node tests/extension.js` from the root. This uses a disposable manifest with the two fixture origins pre-granted. Test the real permission prompt manually.
