# G2-C correction report — Geeta AI

Date: 2026-12-24 | Status: Ready for coordinator review; local only | Branch: `feat/g2-a-local-foundation`, pull request 4

Corrections to the local foundation after two independent reviews. Everything here ran on one machine, with invented verses and mock providers. It says nothing about Cloudflare, a real model, real scripture or real people in distress.

## 1. Baseline and scope

- Starting commit: `1e56514a814aa95c6543a3d7d5792da352e2e56c`. `main`: `9dd51661f70cb90d9a1561d8e9601ffd489b9396`, unchanged.
- Audit G2-R, by Grok: `3359f2b4758e592ae449cda054ace67084055026`, [pull request 5](https://github.com/imjarvissingh/geeta-ai/pull/5). Six findings.
- Browser review G2-V, by Neon: `2d90f9db40cad57ad7f4de24e1b100299d71158c`, a local branch. Ten findings.
- Both were read as evidence. No code was taken from them, and neither is merged.
- Scope: those 16 findings, the two approved contracts, and ADR-020 and ADR-021. The ledger, reservations, deadline and streaming design are unchanged.

## 2. Owner approvals

Recorded in [G2_C_APPROVAL](G2_C_APPROVAL.md).

## 3. Conflicts resolved

| Conflict | Resolution |
|---|---|
| G2-V and UX_SPEC want clearing to expire the session cookie; the owner wants limits kept | The cookie stays, by owner decision. ADR-023 |
| G2-R wants the screen to work in the release build; the release may not contain mock or unreviewed rules | The screen no longer needs a provider. The release has no screen, because no reviewed one exists, and refuses every message as not assessed |
| G2-R wants a reused receipt refused; a visitor may retry after a lost reply | The same receipt returns `204` and changes nothing. One row per receipt is what matters, and it holds |
| G2-R offers two fixes for unclear numbers | Both: a word about the text settles it, otherwise the reply asks |

## 4. Findings

| ID | Original severity | Root cause | Correction | Regression evidence | Status | Merge impact | Remaining dependency |
|---|---|---|---|---|---|---|---|
| G2R-001 | MEDIUM | The screen was a method of the mock provider | `SafetyScreen` is injected on its own; missing means refused | `turn`, `http`, `local-only` | FIXED_WITH_REGRESSION | None left | Reviewed screen, SFT-01 |
| G2R-002 | MEDIUM | The browser named the model | Signed, expiring receipt; ADR-022 | `turn`, `browser`. Before: a forged name was stored | REPRODUCED_AND_FIXED | **Was a blocker; removed** | None locally |
| G2R-003 | MEDIUM | No route existed | `POST /api/session/clear`; ADR-023 | `turn`, `http`. Before: 404 | REPRODUCED_AND_FIXED | None left | None locally |
| G2R-004 | MEDIUM | "Asked" needed no word about the text | Ask when unclear; Hindi and Hinglish forms | `references`, `turn`, `browser` | FIXED_VERIFICATION_LIMITED | None left | Fluent review, TRD-09 |
| G2R-005 | LOW | The documents claimed every table was locked | Claim corrected; limit and drift check tested | `corpus` | FIXED_WITH_REGRESSION | None | Scheduled check once a live corpus exists |
| G2R-006 | LOW | The reviewer was a constant | Field per passage and edge; gate checks it | `corpus` | FIXED_WITH_REGRESSION | None | A real review process |
| G2V-001 | High | Clear touched only the turns and message | Full clean-up, focus, honest messages, late events ignored | `browser` | FIXED_WITH_REGRESSION | None left | None locally |
| G2V-002 | High | Notice outside a landmark, a skipped heading level | Notice in the header; `h1` to `h4` in order | `browser`, all axe levels | FIXED_WITH_REGRESSION | None left | Manual run |
| G2V-003 | High | Inline link, no focus style on the support page | 44 px links, visible focus | `browser` | FIXED_WITH_REGRESSION | None left | None locally |
| G2V-004 | High | Invalid input was ignored silently | Linked, translated errors in both fields | `browser` | FIXED_WITH_REGRESSION | None left | Native-language review |
| G2V-005 | Medium | A failed request counted as an interrupted answer | Separate "not reached" and "stopped" endings | `browser`, with the server really stopped | FIXED_WITH_REGRESSION | None | None locally |
| G2V-006 | Medium | No feedback control | Two buttons, fixed reasons, confirmation | `browser` | FIXED_WITH_REGRESSION | None | Native-language review |
| G2V-007 | Medium | The live region wrapped 20 verses; results did nothing | Short status; each result opens the verse | `browser` | FIXED_WITH_REGRESSION | None | Screen reader run |
| G2V-008 | Medium | Raw language tags, untranslated labels | Standard tags, translated labels and time zone | `browser`, `references` | FIXED_VERIFICATION_LIMITED | None | Native-language review |
| G2V-009 | Low | No retry | One manual retry that respects waiting times | `browser` | FIXED_WITH_REGRESSION | None | None locally |
| G2V-010 | Polish | New turns appeared off screen, small targets | New turn scrolls into view once; 44 px summaries | `browser` for targets; scrolling seen in use | FIXED_VERIFICATION_LIMITED | None | Check on a real phone |

Found while correcting:

| ID | Severity | Defect | Correction | Status |
|---|---|---|---|---|
| G2C-001 | Low | WebKit drew the language menu 30 px high whatever its style said | The menu button is drawn by the page | REPRODUCED_AND_FIXED |
| G2C-002 | Low | A permitted message with a long escaped history could exceed the body limit | The page leaves out the oldest exchanges; `client` tests | FIXED_WITH_REGRESSION |
| G2C-003 | Low | The local start script and test setup loaded only the first operations migration | Both load all of them | FIXED_WITH_REGRESSION |

## 5. The nine clusters

1. **Clearing.** The page empties first and does not wait. An answer still running is aborted and its turn is gone, so late events have nothing to change. The server call then settles as before: a call without a report is charged its reservation. Aborting does not show that a provider stopped.
2. **Feedback.** See ADR-022. The page never says the mock is a real model.
3. **Structure and support.** Landmarks, headings, targets and focus are checked on every state by one function.
4. **Validation.** Characters are limited for the visitor and bytes for the server. The server still decides.
5. **Safety screen.** The four-state tests are unchanged and pass.
6. **References.** See section 7.
7. **Offline and retry.** The page trusts a failed request over the browser's online flag. Nothing is sent again by itself.
8. **Search and mobile.** Results are matched to verses by identity, because two schemes can print the same number.
9. **Corpus.** The locks cover ordinary tables. The full-text index has none and cannot have any.

## 6. ADR-020, point by point

| Refinement | Audit recommendation | Final decision | Implementation evidence | Remaining condition |
|---|---|---|---|---|
| 1. The priced string is the sent string | Accept | Accepted | `requests.ts`, unit tests | Real provider adapter |
| 2. Provider output is `unknown` until parsed | Accept | Accepted | `ports.ts`, evidence tests | Real provider adapter |
| 3. Separate release and local entries | Accept with correction | Accepted, corrected | Screen injected separately; bundle test | Reviewed screen |
| 4. Extra fields in `citations` | Accept | Accepted | Contract tests | None |
| 5. `CHAPTER_NEEDED`, `SOURCE_NOT_AVAILABLE` | Accept | Accepted | `turn` tests | None |
| 6. A missing verse ends with `error` | Accept | Accepted | `turn` tests | None |
| 7. Generation sees only assessed history | Accept | Accepted | `turn` tests | None |
| 8. Only explanations may name a verse | Accept | Accepted | Evidence tests | Quality with a real model |

## 7. ADR-021 status and evidence

Conditional. **TRD-09 is not verified.**

- All 197 evaluation messages give the same result before and after G2-C: 30 references, 1 request for the chapter, 166 ordinary. Expectations were not changed. The four uncued sentences still work.
- The audit's false positives, "Does 2.5 mean anything?", "Did 9.30 say the meeting moved?" and "38.5", are now asked about. Its false negative, `क्या 2.47 का अर्थ है`, is asked about too.
- One of our own test sentences changed: "Does 18.66 mean I can give up?" now needs a word such as "duties". Another gained the word "verse". Without them the reply asks.
- 19 new sentences in English, Hindi and Hinglish are tests. They were written by the implementer, so they show the rules work as written, not that people write this way.
- Known errors that remain are in [DATA_MODEL](DATA_MODEL.md#reference-grammar).

## 8. Implementation changes

- Contract version stays 1. Added: `REFERENCE_UNCLEAR` and `ref` in `warning`, `feedback_receipt` in `done`, `lang` on the verse route, and the clear route. Changed before any release: the feedback request.
- Operations migration `0002_feedback_receipt.sql`, with a rollback note. The corpus schema and manifest are unchanged. An existing local `.wrangler` folder must be deleted once.
- No dependency was added or updated.

## 9. Regression coverage

| Suite | Before | After |
|---|---|---|
| Unit | 59 | 63 |
| Integration, including concurrency and privacy | 69 | 79 |
| Browser scenarios, three engines | 6 | 6, extended |

No test is skipped. Tests changed because the behaviour changed: the feedback request, two reference sentences, and the ending after Stop. The browser scan now fails on every axe level, not only serious ones.

## 10. Browser and accessibility

- Chromium, Firefox and WebKit run the same scenarios. The engines are those of the pinned Playwright, not installed products such as Safari.
- Every state is scanned with axe at all levels, for skipped headings, for controls under 44 px and for sideways scrolling. Light and dark, 320 to 1,280 px, and 640 px standing in for 1,280 px at 200% zoom.
- Keyboard: sending, verifying, retrying, confirming a verse, rating, and opening a result.
- **Not done:** a screen reader, a real phone, 400% zoom, and a native reader of Hindi or Hinglish. Automated checks do not establish WCAG conformance.

## 11. Privacy and security

- The canary test covers the new routes: no message text in logs, databases, headers or errors. A feedback request holds only a rating, a reason and the receipt.
- A receipt is worthless as a cookie and a cookie as a receipt, because each signature names its purpose. It is also worthless in another session.
- The release bundle contains no mock, screen or synthetic code. A test checks the built file.
- Clean: dependency audit and secret scan.
- **Limits.** Four older and six later findings of the Semgrep Guardian hook could not be opened by us. The audit could not match them to code either. They are not counted as resolved. A local Semgrep run is not possible, because its rule download is refused. The dependency graph was off when the audit checked, and it is the coordinator's setting.

## 12. Performance

| Measure, local only | Value |
|---|---|
| Corpus rows, reference only | 49, unchanged |
| Corpus rows, guidance | 538 to 655, limit 1,000 |
| Clearing | No database access |
| Feedback | One insert |

[COST_MODEL](COST_MODEL.md) now uses these figures. Local time and memory are not evidence of Cloudflare CPU use.

## 13. Remaining verification

- By people: qualified safety review, scripture review, legal review, native-language review, screen reader run.
- In the cloud, once authorized: everything in "Still to validate on remote D1", deployed logs and traces, and CPU time.
- Left out on purpose: changing a rating after sending it, a scheduled index check, and starter prompts.

## 14. Merge readiness

The one merge blocker, G2R-002, and the four high findings, G2V-001 to G2V-004, are corrected. The recommendation is **ready for coordinator merge review** of the local foundation. Cloud activation and public launch remain **no-go**.
