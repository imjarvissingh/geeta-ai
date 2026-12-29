# Shared test copy

A separate copy of Geeta AI that holds all open drafts together, so the owner can try them before they go live. This branch is for that copy only. **Never merge it into main.**

- `update.sh` brings in the newest main and drafts listed in `drafts.txt`.
- `build.sh` runs every check and builds into `built/`.
- `deploy.js` publishes the build, in two steps described at its top. Push first: the copy collects the files from this branch.
- `worker.ts` wraps the app: it tells search engines to stay away and keeps chat shut unless `TEST_CHAT` is `on`.
- `vite.config.ts` adds the "Test version" banner.

The copy has its own Worker, its own two databases and its own human check, which accepts only its address. It reads the same search index as the live app and never writes to it. It has no email. Its address, names and account details are kept out of this public repository.

## AI chat

Chat is open only while the Worker's `TEST_CHAT` is `on`. Build with `TEST_CHAT=on` and `TEST_TURNSTILE_SITE_KEY` set to the copy's own site key. The daily AI limits are low (1,300 and 200 neurons), because the copy shares the account's free 10,000 a day with the live app. To shut chat at once, set `TEST_CHAT` to `off` on the Worker.
