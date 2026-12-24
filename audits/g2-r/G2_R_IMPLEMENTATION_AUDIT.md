# G2-R implementation audit

Status: targeted corrections required before merge. Cloud activation and public launch stay unauthorized.

Application baseline: `1e56514a814aa95c6543a3d7d5792da352e2e56c` on `feat/g2-a-local-foundation`.

Specification baseline on `origin/main`: `9dd51661f70cb90d9a1561d8e9601ffd489b9396`.

G1-R audit commit read: `b60996cb94a7ffdd6effaf96e730ec53ce00d3eb`.

PR #1 is merged. PR #2 and PR #3 are still open drafts. PR #4 is an open draft at the application commit above. The repository ADR text still marks ADR-020 and ADR-021 as `PROPOSED`. The owner decisions below came from the coordination brief and are not yet written into that log.

```mermaid
flowchart TD
    A[ADR-016 to ADR-021 and owner decisions] --> B[Corrected contracts]
    B --> C[src/worker and src/web]
    C --> D[Ledger, screen, session, SSE]
    D --> E[Unit and integration tests]
    E --> F[Probe and fresh build]
    F --> G[G2R-001 to G2R-006]
    G --> H[Correction requirements]
```

## Verdict

The local foundation implements the corrected ledger, staged reservation, POST search, explicit trace switches, and a real split between `src/worker/index.ts` and `src/worker/local.ts`. Ordinary chat on the release entry cannot reach the mocks. Integration tests that exercise the HTTP turn, not only the SQL helper, passed after this worktree was built.

Three owner decisions are not in the code yet: the screen is still attached to the mock, feedback still trusts the client for `model_version`, and clear does not have the protected endpoint. The Asked grammar has reproduced false positives. None of that reopens the ledger design.

## P0 results

Budget. ADR-016 holds on local D1, including monotonic reports, conservative missing usage, recorded overage, a discrepancy stop that survives midnight, and retention of disputed rows. Admission does not stop a provider from billing more than the reservation. The code records that excess and then stops later guided turns. Remote D1 is not shown.

Dynamic bounds. `generationRequest` and `safetyRequest` return the string that `requestBound` prices and the provider receives. Embedding is priced on `clean(message)` and the fake is called with that text. Validation is priced with the draft byte ceiling before the draft exists, and `parseDraft` rejects a draft larger than that ceiling. Unknown profile fields disable chat. No production tokenizer was selected.

Safety. On the local entry the four states are implemented. Screen matched needs no session. Assessment failure and budget failure say the message was not assessed. Refusals do not increment `turns`. The release entry cannot screen. See G2R-001. Public release stays blocked on SFT-01 and the age decision. Mock labels are not a classifier.

Release isolation. `index.ts` does not import `fakes.ts`. The built release file has no `mock-model-1`. `wrangler.jsonc` points `main` at the local entry. A non-loopback request to that entry returns 421. Bindings are `local-only-*`. `workers_dev`, preview URLs, and metrics are off. Traces, invocation logs, and issues are explicitly off.

Privacy. Search text is not in a URL. Logs use a fixed field list. Verse GET is cacheable and is not a search. Chat and search responses are `no-store` unless a handler sets a public cache on the numbered verse route. Budget rows have no message column. The canary test in the suite passed on the second integration run.

Streaming. Guidance is held until `accept`. Empty explanation claims are `MISSING_EVIDENCE` and are not emitted. A deadline that fires after citations ends `cards_only` or `partial`, not with the draft. `overbill` and `nousage` settle through the real ledger. Provider cancellation is still only the abort signal. A hang that ignores it is abandoned by the deadline and charged at the reservation.

## ADR-020

| Refinement | Recommendation |
|---|---|
| 1. Priced string is the sent string, plus an output limit | ACCEPT. Covered by `ModelRequest` and the turn test. |
| 2. Provider output stays `unknown` until parsed | ACCEPT. `parseDraft` and `parseVerdicts`. |
| 3. Separate release and local entries | ACCEPT_WITH_CORRECTION. The import split holds. The screen is on the mock side. G2R-001. |
| 4. Extra citation fields | ACCEPT. The client test allows additive fields and rejects wrong ones. |
| 5. `CHAPTER_NEEDED` and `SOURCE_NOT_AVAILABLE` | ACCEPT. New warning codes, ignored if unknown is already required. |
| 6. Missing reference is `VERSE_NOT_FOUND` | ACCEPT. It ends an assessed stream with `error`. |
| 7. Generation history is only history that was assessed | ACCEPT. The test shows a subset, which is what the sentence requires. |
| 8. Non-explanations may not name a verse | ACCEPT. `mentionsVerse` is deliberately broad and also refuses times. That is the safe direction for generated text. |

## ADR-021

ACCEPT_WITH_CORRECTION. G2R-004. The provisional grammar may stay. Silent selection for "Does 2.5 mean anything?" should become a clarification or require a work word. Hindi `क्या 2.47 का अर्थ है` is still missed. TRD-09 is not closed. This audit is not a native-language review.

## Feedback and clear

G2R-002 and G2R-003. Smallest feedback fix: an HMAC token minted when a model actually runs, verified on submit, no transcript. Smallest clear fix: an authenticated POST that keeps the session id and changes neither counter nor ledger. Deleting the cookie and minting another id would reset the hourly allowance.

## Corpus

The publish gate checks `APPROVED_FOR_INGESTION` and refuses to mix a real source into a synthetic version. This audit did not find a second loader that skips `assertPublishable`. G2R-005 and G2R-006 are the residual gaps. No real scripture was ingested.

## Dependencies and CI

`npm audit` reported no high advisories. Lockfile lifecycle scripts: none. CI `app.yml` is typecheck, lint, build, unit, integration, and `npm audit`. It does not deploy. Browser job installs Playwright and runs `test:e2e`. CodeQL uses the security-extended queries. Actions are pinned by commit. Permissions are `contents: read`, plus `security-events: write` on the CodeQL job.

Historical Semgrep findings and the six Guardian findings named in the assignment are not in the tree. Unresolved. No registry scan was run.

## Memory

Source has no unbounded conversation log on the server. The fake Turnstile set remembers used tokens for the life of the process. The 39,000-turn plateau was not repeated. A 200-turn sample in this run stayed near 100–210 MB of workerd RSS across two processes. That does not speak to the 128 MB isolate.

## Gate

G2-A can merge after G2R-001, G2R-002, and G2R-003 are applied or explicitly deferred in the branch with the consequences stated. G2R-004 must not be recorded as verified. Cloud and public launch remain no-go.
