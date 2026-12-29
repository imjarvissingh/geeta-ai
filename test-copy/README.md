# Shared test copy

A separate copy of Geeta AI that holds all open drafts together, so the owner can try them before they go live. This branch is for that copy only. **Never merge it into main.**

- `update.sh` brings in the newest main and drafts listed in `drafts.txt`.
- `build.sh` runs every check and builds into `built/`.
- `deploy.js` publishes the build, in two steps described at its top. Push first: the copy collects the files from this branch.
- `worker.ts` wraps the app: it tells search engines to stay away and keeps chat shut unless `TEST_CHAT` is `on`.
- `vite.config.ts` adds the "Test version" banner.

The copy has its own Worker and its own two databases. It has no AI, search index, email or schedule while chat is off. Its address, names and account details are kept out of this public repository.

## Before chat goes on

1. The safety draft passes the owner's tests.
2. A Turnstile widget of its own for the copy's address. The live widget accepts only the live address, and Cloudflare's always-pass test keys would leave the AI open to bots.
3. Build with `TEST_CHAT=on` and that widget's site key. Set `TEST_CHAT`, the AI and search bindings, and the widget's secret on the Worker.
4. Low daily AI limits, because the copy shares the account's free 10,000 neurons a day with the live app.
