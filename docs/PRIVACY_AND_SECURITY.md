# Privacy and security — Geeta AI

Version: 0.3 | Status: G1-C correction, pending coordinator and legal review | Date: 2026-12-24

## Plain position

"No accounts" does not mean "no personal data". People may type names, health details or beliefs. Six statements must stay separate:

| Statement | True for the MVP design? |
|---|---|
| No accounts or sign-in | Yes |
| No chat history stored on our servers | Yes |
| No deliberate collection of unnecessary personal data | Yes |
| Messages are processed briefly in memory | Yes, by the Worker |
| A provider processes the messages | Yes, Cloudflare Workers AI |
| Infrastructure metadata exists | Yes, such as IP address, time and size at the network edge |
| Data may stay in the user's browser | Chat only after the user turns on local history, with the number of each answer's verse and which helplines stood beside a question. Reading settings (language, text size, bolder letters, theme, light or dark) stay so that nobody chooses twice. Verses someone saves, and the verse where they stopped reading, stay as numbers only, and one button erases them (ADR-034). None of these holds anything typed |

No legal compliance is claimed.

## Privacy requirements

- **PRV-01** No message, history, search query, retrieved private context or generated text in URLs, logs, metrics, traces, errors or analytics. Private search is POST only. Request tracing is off by default. Logs hold only the allow-listed fields below.
- **PRV-02** The inventory below is complete and updated with any change to data flow.
- **PRV-03** Only models documented as zero data retention are used. No AI Gateway, no provider that trains on input, no batch or stored-response features.
- **PRV-04** Local history is off by default, needs an explicit choice, stays in the browser, and can be cleared in one action.
- **PRV-05** The service worker caches only the app, approved verse files and the support page. It never caches `/api/` responses. For support it stores the final address, never a redirected response.
- **PRV-06** Feedback has no text, session or request reference.
- **PRV-07** A short notice before the first message says what is processed, by whom, and what not to type.
- **PRV-08** A qualified legal review is recorded before public launch.

### Observability

Each of these is a separate system with its own switch or terms (ADR-019):

| System | Rule | State |
|---|---|---|
| Application logs | Only these fields: route name, method, status, error code, safety state, stage durations, byte counts, provider error code, Worker version | Specified |
| Scheduled job logs | Written by the hourly job only: whether answers are working, two totals, job names and fixed codes. Chat requests write no log line, because the platform may attach request details to it | Specified, check when deployed |
| Daily totals and failure codes | Stored in the operations database, not in logs. Fixed names and codes that the database itself enforces (ADR-025) | Built and tested locally |
| Warning email | Totals and codes only, to the owner's verified address. Helpline totals are left out | Built and tested locally, check when deployed |
| Worker invocation logs | Off, because they are not limited to that list | Specified, check when deployed |
| Request traces | `traces.enabled = false`, set explicitly. Traces stored full URLs, city, network number and user agent in the local test | Specified, check when deployed |
| Workers Issues | Off. It groups exceptions and failed requests | Specified, check when deployed |
| Analytics | No visitor analytics. The daily totals above are the only counts we add. Cloudflare's own request metrics exist | Fields unverified |
| Provider retention | PRV-03 | Provider statement only |
| Edge metadata | Address, time and size at Cloudflare | Outside our control |
| Developer tools | Wrangler usage metrics off in the project | Early experiment builds ran before this was set |

`observability.enabled` is shorthand for **logs** and does not control traces. `redact_query_string` is documented to clean logs and traces, but the local trace store still held the search text with it on, so it is a second barrier and not the control. The settings are in [DEVOPS_AND_RELEASE](DEVOPS_AND_RELEASE.md#observability-settings). Changing any of them needs a privacy review.

Exceptions are caught and mapped to a code. The original message is dropped, because database and provider errors can quote user input. Local results do not verify the deployed platform.

## Security requirements

- **SEC-01** All output is rendered as text. No HTML or Markdown from the model or corpus is executed.
- **SEC-02** Evidence, history and messages are untrusted data for the model. The model has no tools.
- **SEC-03** All SQL is parameterised, including full-text queries.
- **SEC-04** Same-origin API, `Origin` check, strict content security policy, `SameSite=Strict` cookie, no CORS headers.
- **SEC-05** Personal responses are `no-store`. Shared caches hold only versioned corpus data.
- **SEC-06** Dependencies are locked and scanned. GitHub Actions are pinned to commit hashes with read-only permissions.
- **SEC-07** Secrets are Worker secrets. None in the repository, client bundle, prompts or logs.
- **SEC-08** Session, address and global limits apply before any inference.

## Data inventory by boundary

| Boundary | Data | Purpose | Retention | Access | Logged | Deletion | Main risk and mitigation | Unverified |
|---|---|---|---|---|---|---|---|---|
| Browser | Current chat | Display | Until tab closes | User | No | Close or clear | Shared device; one-action clear | None |
| Browser tab, while an answer is awaited | A single waiting flag in sessionStorage, no message text | Explain a reload without resending | Until completion, clear, next page load or end of tab session | Device user | No | Remove on those events | A restored tab can show a stale warning | PRV-02 |
| Browser, optional | Local history | Continue later | Until cleared, 30 days proposed | Anyone using the device | No | Clear control | Shared device; off by default, warning | Browser storage eviction |
| Browser to edge | Message, IP address, headers | Delivery | Set by Cloudflare | Cloudflare | Platform metadata | Not under our control | Metadata exposure; none added by us | Exact metadata retention |
| Turnstile | Token, browser signals | Bot check | Set by Cloudflare | Cloudflare | Platform | Not under our control | Extra processing; disclose it | Exact signals and retention |
| Worker | Message, history, search text | Answer | Request only | Code | Allow-listed fields | End of request | Accidental logging; PRV-01 test | Platform error capture |
| Safety assessment | Message, history | Route to support | Request only | Provider | No | End of request | Sensitive inference; result not stored | Provider exceptions |
| Embedding | Message | Search | Request only | Provider | No | End of request | As above | Provider exceptions |
| Retrieval | Query vector, tokens | Search | Request only | D1, Vectorize | No | End of request | Query text in database metrics | Whether D1 insights keep parameters |
| Generation and validation | Message, history, evidence | Answer | Request only | Provider | No | End of request | Provider retention; PRV-03 | Provider exceptions |
| Response | Verified segments | Display | Not stored | User | No | Not applicable | Cache leak; `no-store` | None |
| Operations database, daily address code | A code made from the visitor's IP address with a secret key that changes every day, and two counts. Not the address (ADR-029) | One visitor cannot use up the day's AI | The UTC day, then deleted within about an hour | Maintainers | No | Scheduled delete | Linkage within one day. With the database and the secret together, a guessed address could be tested | D1 Time Travel keeps 7 days of history |
| Operations database | Session hash and counters; budget ledger with amounts, times and a random ID; fixed-choice feedback; daily totals; daily count of reports for a verse's Hindi; hourly failure codes; the order of the last 20 answered or missed results | Limits, budget, quality, warning when answers stop | 24 h; 30 days after closing; 180 days; 365 days; until the verse is settled; 30 days; rolling | Maintainers | No | Scheduled delete | Linkage. The session hash is a plain SHA-256 of a random 128-bit ID, not keyed, so whoever holds the cookie could find its counters for a day; it says nothing about the person. On a day with one visitor a total describes that visitor, so totals hold no level, language or topic | D1 Time Travel keeps 7 days of history |

The scheduled delete of old rows is off until `OLD_ROW_DELETION_ENABLED` is turned on after a release has been checked ([GO_LIVE](GO_LIVE.md), step 7). Until then those rows are kept longer than the table says. The daily address codes are deleted in any case.

Cloudflare's Workers AI data page, dated 2026-10-16, describes zero data retention for standard inference with limited exceptions, no training on customer content, and retention of operational metadata. That is a provider statement, not something this project has tested.

## India: DPDP Act 2023 and Rules 2025

Read from the official Act and Rules PDFs on the MeitY site, 2026-12-24. This is an engineering summary, not legal advice.

| Point | Source | Effect here |
|---|---|---|
| Rules 1, 2 and 17 to 21 apply from publication in November 2025; Rule 4 one year later; Rules 3, 5 to 16, 22 and 23 eighteen months later | Rule 1 | Main duties expected about 13 May 2027. The date is computed, not printed |
| A child is anyone under 18 | Act, section 2(f) | OD-01 |
| Verifiable parental consent before processing a child's data; no tracking, behavioural monitoring or targeted advertising to children | Act, section 9; Rule 10 | LR-02 |
| Breach notice without delay, with details to the Board within 72 hours | Rule 7 | Runbook step |
| Logs and related data kept one year to detect and investigate unauthorised access | Rule 6(1)(e) | LR-01 |
| Personal data, traffic data and processing logs kept for at least one year from processing | Rule 8(3) | LR-01 |

**LR-01 is the most important open point.** Read literally, Rule 8(3) may conflict with ephemeral chat once it is in force. Whether it applies to messages processed in transit, and how, needs legal advice. G1 does not change the approved ephemeral design and does not claim it is lawful after that date.

Two corrections to the report: Order S.O. 5458(E) of October 2026 is, according to secondary sources, a wording correction to sections 9 and 10 and not a change to the timetable; and guest access does not by itself remove obligations.
