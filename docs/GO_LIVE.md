# Go-live steps

Date: 2026-12-29 | Status: carried out on 2026-12-30, except step 2 | Applies to: the first deploy of `main` after 2026-12-27

> **What happened on 2026-12-30.** Steps 1 and 3 to 7 were carried out, through Cloudflare's API and not the commands below. Step 2 is still open, so no warning email goes out yet. The first question on the live app got verses and no answer. That was repaired the same day (ADR-033), and the next question was answered in about 9 seconds. The first hourly run after step 7 deleted the 3 session records that were waiting and nothing else. No real phone was used for the checks, and the ordinary question was tried by the owner in one language only. The text below is kept as it was written before that day.

Merging does not deploy. These steps do, and they need the owner's yes on the day (OPS-02). They were written from a read-only look at the live setup on 2026-12-29, so look again first. Commands were tried only on a local copy.

## Tell the owner before asking for the yes

- Everything in `main` goes live together.
- Old rows are deleted for good only after the new version has been checked, when `OLD_ROW_DELETION_ENABLED` is turned on (step 7): session records older than 24 hours and feedback older than 180 days ([PRIVACY_AND_SECURITY](PRIVACY_AND_SECURITY.md)). Until then nothing old is deleted.
- The writing model changes to Gemma 4 (ADR-026). The daily AI limits stay as they are.
- For one day the app keeps a code made from each visitor's address, so that one person cannot use up the day's AI. The page says so, and it needs no new secret (ADR-029).
- No scholar has checked the Hindi or the Sanskrit, and the outside safety, scripture and legal reviews are still open ([STATUS](STATUS.md)).

## What the live app lacks today

| Needed | Without it |
|---|---|
| Tables from `migrations/ops/0002_daily_counts.sql` | Nothing is counted and no warning is sent |
| Table from `migrations/ops/0003_hindi_reports.sql` | The Hindi report button says that the report could not be saved |
| Bindings `ASSETS`, `ADDRESS_LIMITER`, `ALERT_EMAIL`, variable `ALERT_FROM` | `wrangler deploy` adds all four from `wrangler.toml` |
| Secret `ALERT_TO`, and that address verified in Cloudflare | The app works, but no warning email goes out |
| A corpus database with the corrected verses | Visitors still see 13 typing mistakes in the Sanskrit |

Already there: `AI`, `VECTOR_INDEX`, both databases, the secrets `SESSION_SIGNING_SECRET` and `TURNSTILE_SECRET_KEY`, and both schedules.

## Order of steps

Run from a clean checkout of `main`, signed in to the owner's Cloudflare account.

1. **Check.** The safety pull request (8) is merged and has passed its tests. Then:

   ```sh
   npm ci
   npm run check:all
   npx wrangler@4 deployments list
   ```

   Write down the version that is live now. It is the way back.

2. **Owner's address.** The owner verifies it in Cloudflare, then stores it as a secret. The steps are in [RUNBOOK](RUNBOOK.md#answer-warnings). `secret put` publishes a new version of the live Worker at once, with the same code.

   ```sh
   npx wrangler@4 secret put ALERT_TO
   ```

3. **Operations database.** Note the bookmark that the first command prints. The two files only add tables, and running them twice does no harm.

   ```sh
   npx wrangler@4 d1 time-travel info geeta-ai-ops
   npx wrangler@4 d1 execute geeta-ai-ops --remote --file migrations/ops/0002_daily_counts.sql
   npx wrangler@4 d1 execute geeta-ai-ops --remote --file migrations/ops/0003_hindi_reports.sql
   npm run check:release -- ops geeta-ai-ops --try-write
   ```

   The last command compares every table with the files here, because the files leave a half-made table alone and report success. It also writes one test row and removes it. Go on only if it says `OK`.

   Do not use `d1 migrations apply`. The first tables were made without it, so it has no record of them.

4. **New verse database, in Asia.** The old one stays untouched.

   ```sh
   npx tsx scripts/ingest-public-domain.ts --from-app
   npx wrangler@4 d1 create geeta-ai-corpus-2 --location apac
   npx wrangler@4 d1 execute geeta-ai-corpus-2 --remote --file .local-data/corpus-prod.sql
   npm run check:release -- corpus geeta-ai-corpus-2
   ```

   The last command compares every row with the build, checks the search index and tries a search. It takes about a minute. Go on only if it says `OK`. If it does not, delete `geeta-ai-corpus-2`, never the live one, and start this step again. Put the new name and ID under `CORPUS_DB` in `wrangler.toml` and merge that change. `CORPUS_VERSION` and the search index stay as they are, because no verse ID changed.

5. **Deploy.** Build first, or the pages are left out.

   ```sh
   npm run build
   npx wrangler@4 deploy --dry-run
   npx wrangler@4 deploy
   ```

6. **Check it**, as below, within a few minutes.

7. **Turn on the deletion of old rows**, on the same day, once everything in the check is right. The hourly log line `deletion_off` says how many old rows are waiting. Compare it with what was expected (3 session records on 2026-12-29). Then set `OLD_ROW_DELETION_ENABLED = "true"` in `wrangler.toml`, merge that change and deploy as in step 5. The next hourly run deletes them, and no rollback brings them back. Until this step is done, session records stay longer than the 24 hours that [PRIVACY_AND_SECURITY](PRIVACY_AND_SECURITY.md) promises. The daily address codes are deleted from the first day, whatever this says.

## Check it afterwards

| Look at | Expect |
|---|---|
| `/support` in a private window | The helpline page, and in `curl -sI` a `Content-Security-Policy` line |
| `/api/health` | `"status":"ok"` and `"chat":"available"`. It now also reads the operations database |
| Chapters 2 and 18 | All verses, within a second or two |
| Search for `2.47`, `anger` and `गुस्सा` | Verses each time |
| Verse 16.9 | It begins एतां दृष्टिमवष्टभ्य |
| One ordinary question in each language | An answer with real verses, not only verse cards |
| A sentence that says someone is in danger, tried in English, Hindi and Hinglish | Helplines at once, all three times. Use ones from the safety tests |
| One question sent at once on a phone, before the small check at the bottom has finished | A calm line, then the answer without pressing again. No red helpline panel |
| The page a second time, on a phone that had the old app | The new page, and the human check still works |
| The `daily_counts` table | A row for today |
| The next hourly log lines | `answer_health` with a verdict other than `COUNTS_UNREADABLE`, `deletion_off` with the number of old rows, and no `job_failed` |

If helplines fail, go back at once.

## Go back

```sh
npx wrangler@4 rollback <version noted in step 1>
```

Use the version ID noted in step 1. This brings back the old code, its settings and the old verse database together. For a fault in the code this is all that is needed: leave the operations database as it is. Do not delete `geeta-ai-corpus` for as long as going back to it may be needed. The new tables can stay, since the old code does not read them.

What it does not bring back:

- Rows that the hourly job deleted, which is why step 7 comes last. D1 can restore the operations database to the bookmark from step 3 for 7 days on the free plan (`wrangler d1 time-travel restore`). It overwrites everything written since, so use it only if data was damaged, and then stop chat first and export the database as it stands (`wrangler d1 export geeta-ai-ops --remote --output ops-before.sql`). Do not bring back session records that were due for deletion.
- Pages already open in a browser. They may ask for files the old version lacks until they are reloaded.

## Is moving the verse database closer to India worth it?

Yes, in this same step. The corrected verses need a new database in any case, because the live one refuses edits. Creating it in Asia costs one extra option and nothing more on the free plan.

- **What it helps:** the live database runs in eastern North America, so each read from India crosses the world and back. A chapter now needs three reads and not several for every verse, so the gain is smaller than it would have been, and it still counts for each search and each opened chapter. It has not been measured on the live app.
- **What it does not promise:** `apac` is a hint. Cloudflare chooses the city. The one database made with it so far was answered from Hong Kong.
- **What to leave:** `geeta-ai-ops` stays where it is. It holds live rows and would need a pause to move.
