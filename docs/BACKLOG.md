# Backlog — Geeta AI

Version: 0.3 | Status: G1-C correction | Date: 2026-12-24

## Original tasks

IDs are kept and not reused.

| ID | Task | Status |
|---|---|---|
| G0-01 | Competitor and UX research | Done, [RESEARCH_REPORT](RESEARCH_REPORT.md) |
| G0-02 | Corpus rights and reviewer selection | Continued as COR-01 to COR-04 |
| G0-03 | Age, privacy, safety review plan | Continued as LEG-01, SFT-01 |
| G0-04 | Approve MVP, budget, stack | Done, [G0_APPROVAL](G0_APPROVAL.md) |
| G1-01 | Repo and CI foundation | Replaced by ENG-01 |
| G1-02 | Corpus pipeline | Replaced by ENG-03 |
| G2-01 | Retrieval and chat | Replaced by ENG-04 to ENG-07, ENG-10, ENG-12 |
| G2-02 | Safety and citations | Replaced by ENG-08, ENG-11 |
| G3-01 | Evaluation and beta gates | Replaced by ENG-16, ENG-17 |

## Before implementation

| ID | Priority | Task | Depends on | Done when |
|---|---|---|---|---|
| COR-01 | P0 | Clear one English translation | OD-03 | One source is `CLEARED_FOR_SPECIFIED_USE` |
| COR-02 | P0 | Find a redistributable Sanskrit text | OD-03 | As above, or an owner decision to launch without Sanskrit |
| COR-03 | P1 | Hindi edition research, SRC-14 | OD-06 | Title page, date and scope recorded |
| COR-04 | P0 | Appoint a scripture reviewer | OD-04 | Named reviewer |
| COR-05 | P1 | Clear one commentary, SRC-08 first | OD-03 | As COR-01 |
| SFT-01 | P0 | Appoint a safety reviewer and approve policy | OD-04 | Signed review of [SAFETY](SAFETY_AND_ESCALATION.md) |
| LEG-01 | P0 | Legal advice on LR-01 to LR-04 | OD-01 | Dated advice |
| ACC-01 | P0 | Confirm the Cloudflare account and plan | OD-02 | Workers Free confirmed read-only |
| FEA-01 to FEA-14 | P0 | [Feasibility plan](FEASIBILITY_PLAN.md) | Listed per experiment | Results reviewed |

## Implementation

| ID | Task | Depends on | Requirements |
|---|---|---|---|
| ENG-01 | Scaffold, CI, contracts package | G2, FEA-02 | TRD-01, TRD-05, TRD-06, SEC-06, SEC-07 |
| ENG-02 | D1 schemas and migrations | ENG-01, FEA-04 | TRD-09, TRD-12, OPS-03 |
| ENG-03 | Corpus build with approval gate | ENG-02, COR-01, COR-04 | TRD-02, LIC-01 to LIC-08 |
| ENG-04 | Corpus repository, verse and search endpoints | ENG-03 | PRD-02, TRD-08, SEC-03 |
| ENG-05 | Language handling, reference parser, lexical search, aliases | ENG-04 | TRD-10, PRD-01 |
| ENG-06 | Embedding adapter and Vectorize | ENG-05, FEA-06 | TRD-07, TRD-10 |
| ENG-07 | Fusion and graph expansion | ENG-06 | TRD-10 |
| ENG-08 | Static support page and safety assessment | ENG-01, SFT-01 | SAF-01 to SAF-12, PRD-06 |
| ENG-09 | Session, Turnstile, attempt and turn limits, budget ledger, reservation pricing, scheduled jobs | ENG-02, FEA-11 | TRD-12, TRD-13, CST-01 to CST-04, SEC-08 |
| ENG-10 | LLM adapter and context construction | ENG-07, FEA-07 | TRD-04, TRD-07, SEC-02, PRV-03 |
| ENG-11 | Citation, grounding and output validation | ENG-10, FEA-08 | TRD-11, PRD-04 |
| ENG-12 | Chat orchestration and streaming | ENG-08, ENG-09, ENG-11, FEA-09 | TRD-11, TRD-16, PRD-05 |
| ENG-13 | Web interface | ENG-04, ENG-12 | PRD-03, PRD-07, PRD-09 to PRD-12, UXR-01 to UXR-07 |
| ENG-14 | Offline browsing and support | ENG-13 | TRD-14, PRV-05 |
| ENG-15 | Feedback and health | ENG-09 | PRD-08, PRV-06 |
| ENG-16 | Evaluation harness and holdout | ENG-12 | EVL-01 to EVL-09 |
| ENG-17 | Privacy tests, rollback drill, release evidence | ENG-13 to ENG-16, LEG-01 | PRV-01 to PRV-08, OPS-01 to OPS-03, PRD-13 |

## After G2-C

Parts of ENG-01, ENG-02, ENG-04, ENG-05, ENG-07, ENG-09 and ENG-12 to ENG-15 exist locally with invented data. None is complete. Left open on purpose:

| Item | Why it waits | Part of |
|---|---|---|
| Local history, installed app, offline chapter files | Not in the foundation | ENG-13, ENG-14 |
| Scheduled index check on a live corpus | No live corpus | ENG-03 |
| Reviewed deterministic screen | SFT-01 | ENG-08 |
| Screen reader run, native-language review | Need people | ENG-13, ENG-17 |

ENG-05 and ENG-08 to ENG-09 can run in parallel. Each task needs an owner and estimate before assignment.
