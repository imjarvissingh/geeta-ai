# Verification matrix

Application commit `a85693968ffafe7f838552f555441bb78b6d5522`.

| Area | Required invariant | Existing evidence | Independent evidence | Status | Merge impact |
|---|---|---|---|---|---|
| Receipt issuance | Server model version, only after guidance | `turn.test.ts` feedback tests, inspected and executed | Probe stored `mock-model-1`. Client `model_version` is not a field | VERIFIED | None |
| Signature verification | Forged or altered metadata rejected | Same file, executed here | Not repeated beyond that run | VERIFIED | None |
| Session binding | Another session's receipt rejected | Executed in the forged-receipt test | Not repeated | VERIFIED | None |
| Expiry | Dead after one hour | Executed: clock moved past `exp` | Probe did not wait in real time | VERIFIED | None |
| Replay | One row per receipt | Three parallel identical posts, then a different rating | Three parallel posts with mixed ratings: three 204s, one row | VERIFIED | None |
| Clearing protection | Cookie, origin, JSON, no new cookie | Executed clear tests | Not repeated | VERIFIED | None |
| Session preservation | Counters and cookie stay | Ten turns with a clear between each, then rate limited | Not repeated | VERIFIED | None |
| Cancellation | Clear does not refund a cancelled call | `http.test.ts` disconnect and clear-after-disconnect, executed here | Reservation stayed `SETTLED_UNCONFIRMED` at the reserved amount | VERIFIED | None |
| Late events | Cleared page cannot regain that turn | `App.tsx` `clear` and the update closure, read | Not driven in a browser | VERIFIED_WITH_LIMITATIONS | None. Neon owns the browser pass |
| Migration 0002 | Upgrade keeps ledger and counters; one receipt id | `scripts/dev.ts` and `tests/harness.ts` load every ops file in order | Probe applied 0001, inserted rows, applied 0002, duplicate insert failed | VERIFIED | None |
| Retention | Receipt id is not a 48-hour wall clock | Comment and SQL in `maintain` | Id still present 30 h after the accounting day; null at 50 h; rating kept | VERIFIED_WITH_LIMITATIONS | Coordinator accepts the calendar rule, or the sentence is corrected. Not a security failure |
| Privacy | No message in the receipt or the row | Executed canary is in the suite; this run checked receipt keys and the row | Payload keys are id, model, corpus, lang, iat, exp | VERIFIED | None |
| Release isolation | No mock and no synthetic screen in the release bundle | Bundle test executed after a local build | `index.ts` sets `screen: null` and does not import the screen | VERIFIED | None |
| Safety availability | Missing screen is not "assessed" | Release worker test executed | In-process app with `screen: null` returned `UNAVAILABLE` and `SAFETY_UNAVAILABLE` | VERIFIED | None |
| Guardian findings | Triage or an explicit unknown | Not in the repo. Code scanning open alerts: 0 | Semgrep registry was not retried | INSUFFICIENT_EVIDENCE | Does not block this local merge. Blocks activation until the records are triaged |
