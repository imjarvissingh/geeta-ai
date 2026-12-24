# Architecture — Geeta AI

Version: 0.3 | Status: G1-C correction, pending coordinator review | Date: 2026-12-24

Target design for review. No component exists and no Cloudflare resource has been created.

## Principles

One Worker, one repository, strong types, few dependencies. Source text is rendered deterministically. The model proposes; code decides what is shown. Decisions and alternatives are in [ADR_LOG](ADR_LOG.md).

## System context

```mermaid
flowchart LR
    U[Guest reader] --> G[Geeta AI]
    G --> CF[Cloudflare platform]
    G -. shows verified contacts .-> H[Emergency and mental health services]
    R[Scripture and safety reviewers] --> C[Corpus build, offline]
    C --> G
    M[Maintainers] --> GH[Public GitHub repository]
    GH -. later, after authorization .-> CF
```

Geeta AI shows contact details for support services. It does not contact them and nobody monitors chats.

## Containers and components

```mermaid
flowchart TB
    subgraph Browser
        UI[Web UI]
        SW[Service worker: approved verses and support page]
    end
    subgraph Edge[Cloudflare]
        SA[Static assets: app, support page, browse data]
        subgraph W[One Worker]
            T[API transport and validation]
            O[Chat orchestration and streaming]
            S[Safety assessment and response safety]
            A[Abuse prevention and budget]
            L[Language handling]
            RT[Retrieval: lexical, vector, graph, fusion]
            CX[Context construction]
            V[Citation and grounding validation]
            F[Feedback]
        end
        DC[(D1 corpus, no writes by request code)]
        DO[(D1 operations)]
        VX[(Vectorize)]
        AI[Workers AI]
        TS[Turnstile]
    end
    UI --> SA
    UI --> T
    SW --> SA
    T --> O
    O --> S & A & L & RT & CX & V
    T --> F
    RT --> DC & VX
    V --> DC
    A --> DO & TS
    F --> DO
    S & RT & V & O --> AI
```

## Request sequence

```mermaid
sequenceDiagram
    participant B as Browser
    participant W as Worker
    participant D as D1
    participant X as Vectorize
    participant M as Workers AI
    B->>W: POST /api/chat
    W->>W: Validate schema and size
    W->>W: Deterministic safety signals
    alt Acute signal
        W-->>B: support, done
    else Continue
        W->>D: Limits, session, reserve safety and embedding
        W-->>B: status
        W->>M: Contextual safety assessment
        alt Support needed
            W-->>B: support, done
        else Assessment could not run
            W-->>B: error, not assessed, support link
        else Safe to continue
            par Lexical
                W->>D: References, FTS5, aliases
            and Semantic
                W->>M: Embed query
                W->>X: Nearest chunks
            end
            W->>D: Load verified bundles
            W-->>B: citations
            W->>W: Build the final prompt and price it
            W->>D: Extend the reservation
            W->>M: Generate structured segments
            W->>W: Check schema, citations, quotations
            W->>M: Check grounding and safety
            W-->>B: guidance, accepted segments only
            W->>D: Settle budget
            W-->>B: done
        end
    end
```

Deterministic safety runs before bot and budget checks, so those controls cannot block it. The contextual assessment costs inference, so it runs after them and can be blocked. When it is, the reply says the message was not assessed; see [safety states](SAFETY_AND_ESCALATION.md#safety-states). The full order is in [API_CONTRACT](API_CONTRACT.md#order-of-work).

## Data flow and trust boundaries

```mermaid
flowchart LR
    subgraph T0[Untrusted: browser]
        Q[Message and history]
    end
    subgraph T1[Project controlled: Worker]
        VA[Validation]
        P[Processing in memory]
        OUT[Validated output]
    end
    subgraph T2[Platform processor]
        INF[Inference and embedding]
        LOG[Infrastructure metadata]
    end
    subgraph T3[Reviewed content]
        COR[(Corpus)]
    end
    subgraph T4[Operational data]
        OPS[(Counters and feedback, no chat text)]
    end
    Q -->|B1| VA --> P
    P -->|B2: text| INF
    INF -->|untrusted output| P
    COR -->|data, never instructions| P
    P -->|counts only| OPS
    P -->|sizes, timings, codes| LOG
    P --> OUT -->|B3| Q
```

Retention and risk per boundary are in [PRIVACY_AND_SECURITY](PRIVACY_AND_SECURITY.md); threats are in [THREAT_MODEL](THREAT_MODEL.md).

## Dependency direction

```mermaid
flowchart TB
    WEB[web] --> CON[contracts: schemas and types]
    API[api: transport, streaming] --> CHAT[chat: orchestration]
    API --> CON
    CHAT --> SAFE[safety] & RET[retrieval] & VAL[validation] & GUARD[guard: abuse and budget]
    SAFE & RET & VAL & GUARD --> PORT[ports: interfaces]
    AD[adapters: D1, Vectorize, Workers AI, Turnstile] --> PORT
    API --> AD
    PORT --> CON
```

Arrows point to what a module may import. Only `api` wires adapters to ports.

## Module ownership

| Module | Responsibilities | Must not |
|---|---|---|
| Web UI | Rendering, local history, event parsing | Call providers or trust unvalidated text |
| API transport and request validation | Routes, schemas, headers, error mapping | Contain domain rules |
| Streaming orchestration | Stage order, cancellation, event sequence | Emit unvalidated guidance |
| Abuse prevention | Turnstile, session cookie, rate limits | Block safety support |
| Budget controls | Price, reserve, extend, settle, stop | Store or log message text |
| Deterministic screen | Signals, before every other check | Depend on a provider, or be replaced by a pass when missing |
| Safety assessment and response safety | Contextual assessment, support routing, output check | Depend on retrieval |
| Language handling | Detection, normalisation, transliteration keys | Alter stored text |
| Corpus repository | Verses, mappings, bundles | Contain a write statement |
| Lexical, vector and graph retrieval; fusion | Candidates and ranking | Generate text |
| Context construction | Select and delimit evidence within limits | Include unapproved sources |
| LLM provider | Model calls behind an interface | Leak provider types |
| Citation and groundedness validation | Evidence checks on each segment | Repair text |
| Feedback | Issue and check receipts, store fixed choices | Accept free text or versions from the browser |
| Evaluation | Offline runs over the manifest | Ship in the Worker bundle |

## Failure and degraded modes

```mermaid
stateDiagram-v2
    [*] --> Full
    Full --> LexicalOnly: Vectorize or embedding fails
    Full --> CardsOnly: generation, validation, time or budget extension fails
    LexicalOnly --> CardsOnly: generation or validation fails
    Full --> BrowseOnly: budget refused, discrepancy stop, or contextual safety unavailable
    BrowseOnly --> Static: Worker or D1 unavailable
    CardsOnly --> Full: next successful request
    LexicalOnly --> Full: next successful request
    BrowseOnly --> Full: 00.00 UTC or recovery
    Static --> Full: recovery
```

| Condition | Behaviour |
|---|---|
| Vectorize or embedding down | Lexical results only, with a `warning` |
| Contextual safety cannot run, for any cause | No generated guidance. An explicit "not assessed" notice, support information, browsing |
| Generation or validator down, or too little time or budget left | Verse cards only, `done` with `cards_only` and a `warning` |
| Budget busy or exhausted | No generation. The message still gets a safety assessment from the safety pool if that pool has room, then support or a notice |
| Reported use above a reservation | Guidance stops until a maintainer reconciles it; safety pool, browsing and support continue |
| D1 error | Static browse data and support page |
| No relevant verse | Say so; no citation |
| Conflicting commentary | Show each reading with attribution; do not merge |
| Ambiguous reference | Show the default scheme's verse and the alternative |
| Empty or incomplete corpus, or an incomplete model cost profile | Chat disabled at startup check |

A fallback never invents a citation.

## Invariants

Each is testable. Where one depends on a condition, the condition is part of it. Invariants 5, 7, 8 and 10 were corrected in G1-C; the old wording is in [G1_C_CORRECTION_REPORT](G1_C_CORRECTION_REPORT.md#corrected-invariants).

1. No guidance text leaves the Worker before all validators accept its segment.
2. Every citation ID in an event was in that request's evidence bundle, and every explanation has at least one.
3. Displayed scripture and commentary equal the stored text byte for byte.
4. The build cannot read a source that is not `APPROVED_FOR_INGESTION`.
5. The support page loads without the Worker, D1 or inference. It also loads without a network, once its resources have been successfully cached in that browser.
6. No URL, log, trace, metric, ledger row, counter or feedback row contains message, history or search text.
7. No reservation or extension is granted unless open reservations, recorded use and the new amount fit the daily cap. Recorded use never goes down, and unknown use is charged at the reservation.
8. No request path contains a statement that writes to the corpus, and the published corpus matches its manifest hash. The binding itself can write, so whoever controls it is trusted.
9. The model has no tools, network access or database access.
10. Static support and the deterministic screen never depend on quota, rate limits, bot checks, sessions or inference. When the contextual assessment cannot run, the reply says so and never implies that it did.

## Repository layout

`README.md`, `AGENTS.md`, `LICENSE`, `DATA_LICENSE.md`, `docs/`, `scripts/` and the workflows, plus the application, which exists in pull request 4:

```text
src/web/        React application
src/worker/     api, chat, safety, retrieval, validation, guard, ports, adapters
src/contracts/  shared schemas
corpus/         build scripts and manifests, no uncleared text
migrations/     D1 schemas
tests/          unit, integration, end-to-end
```

One package, no monorepo tooling.
