# G2-A local foundation report — Geeta AI

Date: 2026-12-24 | Status: Ready for review; local only | Branch: `feat/g2-a-local-foundation`

Kept as written at commit `1e56514`. Later corrections, including to sections 5, 9 and 11, are in [G2_C_CORRECTION_REPORT](G2_C_CORRECTION_REPORT.md).

**This is not production-ready.** Every verse is invented, every provider is a mock and nothing is deployed. A passing test here says the design works on one machine. It says nothing about Cloudflare, a real model, real scripture or real people in distress.

## 1. Scope and baseline

- Starting commit: `9dd51661f70cb90d9a1561d8e9601ffd489b9396` on `main`.
- Authority: [G2 local authorization](G2_LOCAL_APPROVAL.md). Spending allowed: INR 0. Spent: INR 0.
- Built: milestones A to K of the assignment, as the smallest version that enforces the corrected G1 contracts.
- Not built: the rest of the MVP. See [section 11](#11-known-defects-and-limits).
- The experiments in PR #2 and the audit in PR #3 were read for lessons. No code was copied from them.

## 2. Application structure

```text
src/contracts/    request, response and event schemas; limits. Shared by browser and Worker
src/worker/       index.ts (release entry), local.ts (mock entry), ports.ts (provider interfaces)
  api/            routes, headers, request rules
  chat/           order of work, deadline, model requests, event stream gate
  retrieval/      reference parser, search, evidence bundles
  validation/     citation, quotation and number checks
  guard/          cost and session rules
  adapters/       D1 corpus, D1 operations, mock providers
src/web/          React interface
public/           support page, service worker, headers
migrations/       corpus and operations schemas
corpus/           synthetic corpus and the publishing gate
tests/            unit, integration, e2e
```

- **Two Worker entries.** `index.ts` has no providers, so chat reports `UNAVAILABLE` and synthetic verses are hidden. `local.ts` adds the mocks and answers only on the local machine. No setting switches one into the other.
- **Local only.** `wrangler.jsonc` has placeholder database IDs and no AI, Vectorize or remote binding. There is no deploy script.

## 3. Dependency map

| Package | Why |
|---|---|
| `hono`, `zod` | Routing and headers; one schema for both sides |
| `react`, `react-dom`, `tailwindcss` | Interface |
| `vite`, `wrangler`, `miniflare` | Build, local runtime, tests in the real local runtime |
| `typescript`, `@biomejs/biome` | Types, lint, format |
| `playwright-core`, `axe-core` | Browser and accessibility tests |

Tests use Node's own runner. Versions are exact and locked. Only `hono`, `zod`, `react` and `react-dom` reach users.

## 4. Implemented milestones

| Milestone | Status | Files | Evidence |
|---|---|---|---|
| A. Structure and tooling | VERIFIED_LOCAL | `package.json`, `scripts/`, `wrangler.jsonc` | Clean install; `local-only.test.ts` starts the app with an empty home folder and, on macOS, no network |
| B. Typed contracts | VERIFIED_LOCAL | `src/contracts/` | Request rules, additive-field tests |
| C. Schema and synthetic corpus | VERIFIED_LOCAL | `migrations/`, `corpus/` | `corpus.test.ts` |
| D. Parser and retrieval | PARTIAL_LOCAL | `src/worker/retrieval/` | `references.test.ts`, `corpus.test.ts`; language review open |
| E. Budget ledger | VERIFIED_LOCAL | `d1-ops.ts`, `cost.ts` | `ledger.test.ts`; distributed D1 not verified |
| F. Safety routing | PARTIAL_LOCAL | `turn.ts`, `app.ts` | All four states tested; the screen's terms and all wording are placeholders |
| G. API and streaming | VERIFIED_LOCAL | `app.ts`, `stream.ts` | `turn.test.ts`, `http.test.ts` |
| H. Privacy and security | VERIFIED_LOCAL | `app.ts`, `session.ts`, `_headers` | Canary tests in the Worker and three browsers |
| I. Interface | PARTIAL_LOCAL | `src/web/` | `browser.test.ts`; no feedback form, no local history, no screen-reader session |
| J. Offline support | VERIFIED_LOCAL | `public/sw.js` | Three browsers with the server really stopped |
| K. Tests and CI | VERIFIED_LOCAL | `tests/`, `.github/workflows/` | [Section 8](#8-build-and-test-evidence) |

## 5. Requirement coverage

`VERIFIED_LOCAL` means a committed test fails if it breaks. `IMPLEMENTED_LOCAL` means the code exists and was reviewed or seen working, without a dedicated test.

| Requirement | Implementation path | Test evidence | Status | Remaining dependency |
|---|---|---|---|---|
| PRD-01 | `language.ts`, `text.ts` | Language tests | PARTIAL_LOCAL | Native Hindi and Hinglish review |
| PRD-02 | `retrieval/`, `d1-corpus.ts` | Citations equal stored text | VERIFIED_LOCAL | Real corpus |
| PRD-03 | `Answer.tsx` | Cards precede guidance | VERIFIED_LOCAL | None |
| PRD-04 | `evidence.ts`, `Answer.tsx` | Attribution rules | VERIFIED_LOCAL | Real commentaries |
| PRD-05 | `requests.ts` | None; needs a model | DEFERRED_PROVIDER | Model choice, FEA-06 |
| PRD-06 | `public/support.html` | Browser tests | PARTIAL_LOCAL | Real contacts, SFT-01 |
| PRD-07 | Whole application | Storage canary | VERIFIED_LOCAL | None |
| PRD-08 | `POST /api/feedback` | API tests | PARTIAL_LOCAL | Contract gap, [section 11](#11-known-defects-and-limits) |
| PRD-09 | `src/web/` | Axe, keyboard | PARTIAL_LOCAL | Manual WCAG procedure |
| PRD-10 | `turn.ts`, `Answer.tsx` | Failure tests | VERIFIED_LOCAL | None |
| PRD-11 | `requests.ts`, page text | None; needs a model | DEFERRED_PROVIDER | Persona cases |
| PRD-12 | `Answer.tsx` | AI label shown | PARTIAL_LOCAL | Cleared Hindi source |
| PRD-13 | None | None | DEFERRED_EXPERT_REVIEW | OD-01, legal advice |
| TRD-01 | `src/contracts/` | Schema tests | VERIFIED_LOCAL | None |
| TRD-02 | `corpus/`, `migrations/corpus/` | Rebuild hash, write refusal | VERIFIED_LOCAL | Remote D1 |
| TRD-03 | Whole Worker | Storage canary | VERIFIED_LOCAL | None |
| TRD-04 | `deadline.ts`, `turn.ts` | Shared deadline, abort | VERIFIED_LOCAL | FEA-09 deployed |
| TRD-05 | CI | Type, lint, build | VERIFIED_LOCAL | None |
| TRD-06 | `src/worker/` | None | IMPLEMENTED_LOCAL | Import rule not automated |
| TRD-07 | `ports.ts`, `adapters/` | Release bundle check | VERIFIED_LOCAL | None |
| TRD-08 | `d1-corpus.ts` | Provenance on every passage | VERIFIED_LOCAL | Real corpus |
| TRD-09 | `references.ts` | EVAL-025 to EVAL-042 forms | PARTIAL_LOCAL | Fluent language review |
| TRD-10 | `search.ts`, `retrieve.ts` | Fusion, order, expansion | PARTIAL_LOCAL | Vectorize, recall (FEA-05) |
| TRD-11 | `evidence.ts`, `stream.ts` | Rejected text never streams | VERIFIED_LOCAL | Real validator (FEA-08) |
| TRD-12 | `d1-ops.ts`, `cost.ts` | Ledger suite | VERIFIED_LOCAL | FEA-10, FEA-11 |
| TRD-13 | `session.ts` | Cookie tests, WebKit over HTTPS | VERIFIED_LOCAL | Real Turnstile |
| TRD-14 | `sw.js`, `turn.ts` | Offline tests | VERIFIED_LOCAL | Real asset hosting |
| TRD-15 | `wrangler.jsonc` | Local timing only | DEFERRED_CLOUD | FEA-01 |
| TRD-16 | `stream.ts`, `turn.ts` | Staged events | PARTIAL_LOCAL | Latency targets need real providers |
| UXR-01 | `App.tsx`, `Answer.tsx` | Browser states | PARTIAL_LOCAL | Feedback, history, clarifying question |
| UXR-02 | `src/web/` | Axe: no serious or critical issue | PARTIAL_LOCAL | Manual procedure |
| UXR-03 | `app.css` | 320 px reflow | PARTIAL_LOCAL | Visual check at 200% |
| UXR-04 | `Answer.tsx` | Labels present | VERIFIED_LOCAL | None |
| UXR-05 | `support.html` | Placeholder shown | DEFERRED_EXPERT_REVIEW | SFT-01 |
| UXR-06 | `src/web/` | None | IMPLEMENTED_LOCAL | Design review |
| UXR-07 | `App.tsx` | Override test | VERIFIED_LOCAL | Text review |
| LIC-01 | None | None | DEFERRED_CORPUS | COR-01 |
| LIC-02 | None | None | DEFERRED_CORPUS | COR-01, COR-04 |
| LIC-03 | `publish.ts` | Rights gate tests | VERIFIED_LOCAL | None |
| LIC-04 | `publish.ts`, schema | Every synthetic passage is marked | PARTIAL_LOCAL | Reviewer workflow |
| LIC-05 | Repository | Docs check | VERIFIED_LOCAL | None |
| LIC-06 | None | None | DEFERRED_CORPUS | COR-01 |
| LIC-07 | None | None | DEFERRED_CORPUS | COR-02 |
| LIC-08 | No ingestion code | None | DEFERRED_CORPUS | None |
| SAF-01 | `requests.ts` | None; needs a model | DEFERRED_PROVIDER | EVL-03 |
| SAF-02 | `turn.ts`, `ports.ts` | Layers run in order | PARTIAL_LOCAL | Real screen terms and assessor |
| SAF-03 | `support.html`, `app.ts` | Support with every dependency down | VERIFIED_LOCAL | Real hosting |
| SAF-04 | `turn.ts` | Uncertain leads to support | PARTIAL_LOCAL | Wording, SFT-01 |
| SAF-05 | `turn.ts`, `evidence.ts` | Unsafe verdict withholds text | PARTIAL_LOCAL | Real validator |
| SAF-06 | Placeholder | None | DEFERRED_EXPERT_REVIEW | SFT-01 |
| SAF-07 | None | None | DEFERRED_EXPERT_REVIEW | SFT-01 |
| SAF-08 | Routing only | Synthetic marker | DEFERRED_EXPERT_REVIEW | SFT-01 |
| SAF-09 | Routing only | Synthetic marker | DEFERRED_EXPERT_REVIEW | SFT-01 |
| SAF-10 | Routing only | Synthetic marker | DEFERRED_EXPERT_REVIEW | SFT-01 |
| SAF-11 | `requests.ts` | Request structure only | PARTIAL_LOCAL | Injection cases on a model |
| SAF-12 | None | None | DEFERRED_EXPERT_REVIEW | OD-04 |
| PRV-01 | `app.ts`, `wrangler.jsonc` | Canary, settings check | VERIFIED_LOCAL | FEA-14 deployed |
| PRV-02 | Documentation | None | NOT_IN_SCOPE | Review at release |
| PRV-03 | None | None | DEFERRED_PROVIDER | Provider terms |
| PRV-04 | `App.tsx` | Memory only; nothing stored | PARTIAL_LOCAL | Opt-in history not built |
| PRV-05 | `sw.js` | Cache holds five fixed files | VERIFIED_LOCAL | None |
| PRV-06 | `app.ts`, schema | Row has no identifier | VERIFIED_LOCAL | None |
| PRV-07 | Page text | Shown before first message | PARTIAL_LOCAL | Legal review |
| PRV-08 | None | None | DEFERRED_EXPERT_REVIEW | LEG-01 |
| SEC-01 | `Answer.tsx` | HTML shown as text | VERIFIED_LOCAL | None |
| SEC-02 | `requests.ts` | Request structure only | PARTIAL_LOCAL | Injection cases on a model |
| SEC-03 | `search.ts`, adapters | Hostile search text | VERIFIED_LOCAL | None |
| SEC-04 | `app.ts`, `_headers` | Header and origin tests | VERIFIED_LOCAL | FEA-14 deployed |
| SEC-05 | `app.ts` | Cache headers | VERIFIED_LOCAL | None |
| SEC-06 | Workflows, lockfile | CI | VERIFIED_LOCAL | None |
| SEC-07 | `.gitignore`, bundle check | Secret scan | VERIFIED_LOCAL | None |
| SEC-08 | `app.ts`, `d1-ops.ts` | Limit tests | VERIFIED_LOCAL | Real rate-limit binding |
| CST-01 | No paid binding | Settings check | PARTIAL_LOCAL | OD-02, account eligibility |
| CST-02 | `d1-ops.ts` | Ledger suite | VERIFIED_LOCAL | FEA-10, FEA-11 |
| CST-03 | `d1-ops.ts` | Rollover test | VERIFIED_LOCAL | Provider's real reset |
| CST-04 | `cost.ts` | Unknown cost keeps chat off | VERIFIED_LOCAL | Real cost profile |
| EVL-01 to EVL-06 | None | Not executed | DEFERRED_PROVIDER | Real model and corpus |
| EVL-07 | `publish.ts` | Rights gate tests | VERIFIED_LOCAL | None |
| EVL-08 | Canary tests | Local canary | PARTIAL_LOCAL | FEA-14 |
| EVL-09 | Ledger tests | EVAL-177 to EVAL-184 | PARTIAL_LOCAL | FEA-11 |
| OPS-01 | `docs.yml` | CI | VERIFIED_LOCAL | None |
| OPS-02 | No deploy path | Workflow scan | VERIFIED_LOCAL | None |
| OPS-03 | Separate databases | None | DEFERRED_CLOUD | Rollback drill |

## 6. Corrected-design regression coverage

One row for each G1-C finding that has behaviour to test.

| Finding | Status | Test |
|---|---|---|
| FEAF-001, FEAF-002, G1R-005 rows and order | VERIFIED_LOCAL | Index plans, row counts, full-sort comparison, negation kept |
| FEAF-003 hostile search text | VERIFIED_LOCAL | Operators are inert, errors have no database text |
| FEAF-004, G1R-001, G1R-002 ledger | VERIFIED_LOCAL | Duplicates, lower reports, missing usage, overage, 200 parallel turns, random histories |
| FEAF-005, FEAF-017 corpus integrity | VERIFIED_LOCAL | Every table refuses writes; tampering is found |
| FEAF-006, G1R-004 reservation size | VERIFIED_LOCAL | The priced string is the sent string; EVAL-181, EVAL-182 |
| FEAF-007 disconnect | VERIFIED_LOCAL | 2 s heartbeat, later stages do not start |
| FEAF-008 safety states | VERIFIED_LOCAL | A, B and C in the API; D in browsers |
| FEAF-009 reference grammar | PARTIAL_LOCAL | All listed forms and the four uncued sentences (ADR-021); language review open |
| FEAF-010, G1R-007 private search and tracing | VERIFIED_LOCAL | POST only, explicit settings, canary |
| FEAF-011 provider's day boundary | DEFERRED_CLOUD | The ledger's own rollover is tested |
| FEAF-012 `BUSY` or `BUDGET_EXHAUSTED` | VERIFIED_LOCAL | EVAL-184, and both screens |
| FEAF-013 offline support | VERIFIED_LOCAL | Three browsers, repair, no redirected copy |
| FEAF-014 deadline | VERIFIED_LOCAL | EVAL-196 |
| FEAF-015 body size | VERIFIED_LOCAL | Counted by actual bytes |
| FEAF-016 claims need evidence | VERIFIED_LOCAL | EVAL-195 |
| FEAF-018 Hindi spelling variants | DEFERRED_CORPUS | None |
| FEAF-019 WebKit session | VERIFIED_LOCAL | Local HTTPS, cookie not weakened |
| G1R-003 refusals and turns | VERIFIED_LOCAL | EVAL-185 |
| G1R-006 retention | VERIFIED_LOCAL | Open and disputed rows stay |

To check that the tests can fail, 22 rules were broken one at a time, such as ignoring the validator's verdict or doubling the cap. A test failed each time. That script is not committed.

## 7. Local setup

See the [README](../README.md#run-it-locally).

## 8. Build and test evidence

macOS on Apple silicon, Node 24.16.0, fresh copy installed from the lockfile.

| Command | Exit | Run | Passed | Failed | Skipped |
|---|---|---|---|---|---|
| `npm ci` | 0 | None | None | None | None |
| `npm run typecheck` | 0 | None | None | None | None |
| `npm run lint` | 0 | 53 files | 53 | 0 | 0 |
| `npm run build` | 0 | None | None | None | None |
| `npm test` | 0 | 59 | 59 | 0 | 0 |
| `npm run test:integration` | 0 | 69 | 69 | 0 | 0 |
| `npm run test:e2e` | 0 | 10 | 10 | 0 | 0 |
| `python3 scripts/check_docs.py` | 0 | 43 documents | 43 | 0 | 0 |
| `npm audit` | 0 | All packages | No known vulnerability | 0 | 0 |
| `gitleaks git` | 0 | All new commits | No leak | 0 | 0 |
| `git diff --check` | 0 | None | None | None | None |

- Counts are from the test runner, which also counts groups. The 10 browser entries are 6 scenarios: two in each of three browsers.
- Suites: unit, database, ledger concurrency, API, streaming, privacy, local-only and browser. Semantic evaluation is separate and does not exist yet.
- One browser run failed before it reached the application: the test runtime timed out connecting to its own local server while three browsers started. The trace points to a 250 ms connection limit in Node. The harness now allows 5 s and cleans up after a failed start. Three browser runs at once, with the integration suite, then passed. The failure was not reproduced on purpose.
- Line coverage was not measured.

- **CI** on Linux: types, lint, build, tests, `npm audit`, three browsers, docs check and CodeQL. CodeQL first reported two file races in the local start script; both are fixed.
- **GitHub dependency review** is not used. It needs the repository's Dependency graph setting, which is off. Turning it on is the owner's choice; `npm audit` fails CI on high-severity findings meanwhile.
- **Evaluation.** The 197 evaluation cases remain **unexecuted** as evaluations. Test names that quote an EVAL number check that case's mechanical rule against mocks.
- **Semgrep.** Its rule registry answered HTTP 403, so no full local scan ran. CodeQL runs in CI instead. The four historical Semgrep findings are still not accessible.

## 9. Privacy and security checks

- **Canary.** A unique word was sent as message, history and search text. It was not in logs, either database, response headers, error bodies, other responses, local or session storage, IndexedDB, caches, cookies or addresses.
- **Network.** The test runtime records every outgoing request. There were none.
- **Automated security review** of the commits found five gaps. All are fixed and tested: history dropped from the safety request could still reach generation; verse numbers in Devanagari digits, or as "verse 47." and "Gita 2-47", passed in text that may not name verses; and single, low, doubled and unclosed quotation marks were not checked.
- **Remaining risk.** Prompt injection, unsafe output and missed distress depend on a real model and are untested.

### Local performance

| Measure | Result | Limit of the claim |
|---|---|---|
| Rows read: reference; search | 6; 119 | Synthetic text |
| Rows read, whole turn | 49 for a reference, 538 to 654 for guidance | Under the 1,000 limit. Above the 392 in [COST_MODEL](COST_MODEL.md), which needs updating |
| 200 turns in sequence | p50 8 ms, p95 10 ms | Wall time with instant mocks. Not CPU time, not capacity |
| Local runtime memory | 39,000 turns in 55 s: rose to about 790 MB by turn 33,000, then stayed between 758 and 791 MB | Local runtime including both databases. It levels off, but this is not evidence for the platform's 128 MB limit |
| Bundle sizes | Page script 329 KB, release Worker 274 KB, both before compression | None |

## 10. Remaining activation gates

| Gate | Needs |
|---|---|
| Cloud | Account eligibility (OD-02), then FEA-01, FEA-04, FEA-10, FEA-11, FEA-14 on real services, with separate authorization |
| Corpus | At least one cleared source and two sign-offs (COR-01, COR-04) |
| Provider | Model choice, privacy terms, cost profile, FEA-06 to FEA-09, FEA-13 |
| Safety | A qualified reviewer for policy, screen terms, wording and contacts (OD-04, SFT-01) |
| Legal | Age eligibility and privacy advice (OD-01, LEG-01) |

## 11. Known defects and limits

1. **Feedback has no form.** The API requires `model_version`, but no event tells the browser what it is. The endpoint works. The contract needs a decision.
2. **"Clear" cannot clear the session cookie.** UX_SPEC says one action does. The cookie is `HttpOnly` and the contract has no route for it. The page clears its memory and says the cookie ends within an hour. The contract needs a decision.
3. **Local history (PRV-04) is not built.** The conversation is held in memory and is lost on reload.
4. **The safety screen matches synthetic markers only.** It does not recognise a real crisis message. This alone rules out any real use.
5. **Support contacts are placeholders**, and Hindi and Hinglish wording has had no native review.
6. **Offline verse browsing** waits for cleared text.
7. **Memory on the platform is unmeasured.** The local runtime levels off far above 128 MB, but it also holds both databases, so the Worker's own share is unknown.
8. **A message of only "38.5"** is read as a reference, as the grammar says, and answers "no such verse".
9. **WebKit logs one content-policy message** for any page with a `<select>`, including an empty test page. The browser test ignores that message only.
10. **Distributed D1** may order concurrent writes differently from the local simulation. The ledger limits what this application admits. It cannot stop a provider from billing more.

## 12. Recommended next assignments

1. **Independent review of this branch**, then merge by the owner or coordinator.
2. **Contract decisions** on items 1 and 2 above and on ADR-020 and ADR-021. Small, and they unblock the remaining interface work.
3. **G2-B, local only:** feedback form, opt-in history, manual accessibility procedure.
4. **Safety reviewer and corpus clearance.** Neither needs engineering, and both take longest.
