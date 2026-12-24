# Requirements traceability — Geeta AI

Version: 0.2 | Status: G2-C, pending coordinator review | Date: 2026-12-24

Requirements are defined once, in the document named below. This file only links them. `scripts/check_docs.py` fails if a requirement is missing here or defined twice.

## Specification dependencies

```mermaid
flowchart TB
    G0[G0_APPROVAL] --> ADR[ADR_LOG]
    RA[G1_R_APPROVAL] --> ADR
    RR[RESEARCH_REPORT] --> RT[Findings RES-001 to RES-018]
    RT --> ADR
    ADR --> PRD & TRD & LIC[CORPUS_AND_LICENSING]
    LIC --> REG[CORPUS_SOURCE_REGISTRY] --> DM[DATA_MODEL]
    PRD --> UX[UX_SPEC] & SAF[SAFETY] & PRV[PRIVACY_AND_SECURITY]
    TRD --> ARC[ARCHITECTURE] --> DM & KG[KNOWLEDGE_GRAPH] & API[API_CONTRACT] & AI[AI_BEHAVIOR]
    PRV --> TM[THREAT_MODEL]
    TRD --> COST[COST_MODEL]
    DM & KG & API & AI & SAF & TM & COST --> FEA[FEASIBILITY_PLAN] & EVL[EVALUATION]
    FEA & EVL --> BL[BACKLOG] --> REL[RELEASE_CHECKLIST]
```

## Findings

Each finding has one disposition. Details and corrections are in [G1_RECONCILIATION_REPORT](G1_RECONCILIATION_REPORT.md).

| Finding | Disposition | Decision or question | Requirements | Files | Validation |
|---|---|---|---|---|---|
| RES-001 | `RESOLVED_IN_SPEC` | ADR-004 | TRD-06, TRD-07 | TRD, ARCHITECTURE | FEA-01 to FEA-03 |
| RES-002 | `RESOLVED_IN_SPEC` | None | OPS-01 | STATUS, README | Repository and status agree |
| RES-003 | `PENDING_LICENSE_CLEARANCE` | ADR-007, OD-03, LR-04 | LIC-01 to LIC-08 | CORPUS_AND_LICENSING, CORPUS_SOURCE_REGISTRY | A source reaches `CLEARED_FOR_SPECIFIED_USE` |
| RES-004 | `PENDING_LICENSE_CLEARANCE` | ADR-006, OD-06 | PRD-12, LIC-04 | CORPUS_AND_LICENSING, UX_SPEC | SRC-14 or another Hindi edition clears; labels tested meanwhile |
| RES-005 | `RESOLVED_IN_SPEC` | ADR-005 | PRD-07, TRD-03 | API_CONTRACT, DATA_MODEL, PRIVACY_AND_SECURITY | No account or conversation tables or routes |
| RES-006 | `RESOLVED_IN_SPEC` | ADR-008 | TRD-11, TRD-16 | API_CONTRACT, AI_BEHAVIOR, TRD | FEA-08, FEA-09 |
| RES-007 | `PENDING_FEASIBILITY` | ADR-013 | CST-02, TRD-12 | COST_MODEL | FEA-13 |
| RES-008 | `PENDING_OWNER_DECISION` | ADR-011, OD-02 | CST-01, CST-02, CST-04 | COST_MODEL, RISKS | Account confirmed on Workers Free; FEA-11 |
| RES-009 | `RESOLVED_IN_SPEC` | ADR-012 | PRV-01, PRV-03 | PRIVACY_AND_SECURITY | FEA-14 |
| RES-010 | `PENDING_LEGAL_REVIEW` | ADR-015, OD-01, LR-01 to LR-03 | PRD-13, PRV-07, PRV-08 | PRIVACY_AND_SECURITY, RISKS | Dated legal advice |
| RES-011 | `PENDING_OWNER_DECISION` | OD-04 | SAF-02 to SAF-06, SAF-12 | SAFETY_AND_ESCALATION | Reviewer appointed and policy signed; EVL-03 |
| RES-012 | `RESOLVED_IN_SPEC` | None | PRD-11, SAF-01, UXR-06 | PRD, AI_BEHAVIOR, UX_SPEC | Persona cases |
| RES-013 | `RESOLVED_IN_SPEC` | ADR-011 | PRD-06, PRD-10, TRD-14, CST-03 | UX_SPEC, ARCHITECTURE | FEA-12 |
| RES-014 | `RESOLVED_IN_SPEC` | ADR-009 | TRD-09 | DATA_MODEL | FEA-04 |
| RES-015 | `RESOLVED_IN_SPEC` | ADR-002 | TRD-10 | KNOWLEDGE_GRAPH, DATA_MODEL | FEA-05 |
| RES-016 | `PENDING_FEASIBILITY` | ADR-013 | EVL-04, EVL-05 | AI_BEHAVIOR, EVALUATION, FEASIBILITY_PLAN | FEA-06, FEA-07 |
| RES-017 | `RESOLVED_IN_SPEC` | ADR-007 | LIC-05, OPS-01 | LICENSE, DATA_LICENSE, DEVOPS_AND_RELEASE | License text matches the official copy; docs check runs |
| RES-018 | `RESOLVED_IN_SPEC` | ADR-014 | TRD-02 | TRD, ADR_LOG | No R2 binding |

The six G2R and ten G2V findings from the reviews of the local application are in the [correction report](G2_C_CORRECTION_REPORT.md#4-findings).

## Audit findings

The 26 findings FEAF-001 to FEAF-019 and G1R-001 to G1R-007 are traced to documents, requirements, tests and remaining work in [G1_C_CORRECTION_REPORT](G1_C_CORRECTION_REPORT.md#dispositions).

## Requirements

Definitions: PRD in [PRD](PRD.md); TRD in [TRD](TRD.md); UXR in [UX_SPEC](UX_SPEC.md); LIC in [CORPUS_AND_LICENSING](CORPUS_AND_LICENSING.md); SAF in [SAFETY_AND_ESCALATION](SAFETY_AND_ESCALATION.md); PRV and SEC in [PRIVACY_AND_SECURITY](PRIVACY_AND_SECURITY.md); CST in [COST_MODEL](COST_MODEL.md); EVL in [EVALUATION](EVALUATION.md); OPS in [DEVOPS_AND_RELEASE](DEVOPS_AND_RELEASE.md).

"Gate" is the gate that cannot pass until the requirement is verified.

| Requirement | Component | Contract | Verification | Task | Gate |
|---|---|---|---|---|---|
| PRD-01 | Language handling, chat | POST /api/chat | EVL-06 | ENG-05, ENG-12 | G3 |
| PRD-02 | Corpus repository | Evidence bundle | EVL-01 | ENG-04 | G3 |
| PRD-03 | Web UI | `guidance`, `citations` | UI test | ENG-13 | G3 |
| PRD-04 | Validation, Web UI | Passage attribution | Attribution cases | ENG-11, ENG-13 | G3 |
| PRD-05 | Chat, LLM provider | Segment kinds | Dilemma cases | ENG-12 | G3 |
| PRD-06 | Support page | `support` | FEA-12 | ENG-08 | G3 |
| PRD-07 | Web UI, API | No storage tables, POST /api/session/clear | Storage inspection, clear tests | ENG-13 | G3 |
| PRD-08 | Feedback | POST /api/feedback, signed receipt | Schema and receipt tests | ENG-15 | G3 |
| PRD-09 | Web UI | None | UXR-02 procedure | ENG-13 | G3 |
| PRD-10 | Web UI, orchestration | `warning`, `error` | FEA-12 | ENG-13 | G3 |
| PRD-11 | LLM provider, Web UI | Prompt policy | Persona cases | ENG-10, ENG-13 | G3 |
| PRD-12 | Web UI | `ai_generated`, `lang` | Hindi cases | ENG-13 | G3 |
| PRD-13 | Release | OD-01, LR-02 | Dated record | LEG-01, ENG-17 | G4 |
| TRD-01 | Contracts | All schemas | FEA-09 | ENG-01 | G3 |
| TRD-02 | Corpus build | `corpus_meta` | Rebuild hash | ENG-03 | G3 |
| TRD-03 | Whole Worker | Data model | Storage inspection | ENG-01 | G3 |
| TRD-04 | LLM provider, orchestration | Port `Result`, shared deadline | FEA-09, FEA-12 | ENG-10 | G3 |
| TRD-05 | CI | None | CI evidence | ENG-01 | G3 |
| TRD-06 | All modules | Dependency diagram | Import rule | ENG-01 | G3 |
| TRD-07 | Ports, adapters | Port interfaces | Import rule | ENG-06, ENG-10 | G3 |
| TRD-08 | Corpus repository | Evidence bundle | EVL-02 | ENG-04 | G3 |
| TRD-09 | Corpus repository | `edition_verse_mappings`, reference grammar | FEA-04, EVAL-025 to EVAL-042 | ENG-02 | G2 |
| TRD-10 | Retrieval | `Ranked` | FEA-05 | ENG-05 to ENG-07 | G3 |
| TRD-11 | Validation, orchestration | `guidance` | FEA-08 | ENG-11, ENG-12 | G3 |
| TRD-12 | Budget controls | `budget_reservations`, `BudgetGuard` | FEA-10, FEA-11 | ENG-09 | G2 |
| TRD-13 | Abuse prevention | Session cookie, kept by a clear | FEA-14, clear tests | ENG-09 | G3 |
| TRD-14 | Static assets, orchestration | Failure table | FEA-12 | ENG-14 | G3 |
| TRD-15 | Whole Worker | None | FEA-01 | ENG-01 | G2 |
| TRD-16 | Orchestration | Metrics fields | FEA-09, FEA-13 | ENG-12 | G3 |
| UXR-01 | Web UI | State table | End-to-end tests | ENG-13 | G3 |
| UXR-02 | Web UI | None | WCAG procedure | ENG-13 | G3 |
| UXR-03 | Web UI | None | Visual check at 200% | ENG-13 | G3 |
| UXR-04 | Web UI | Segment `kind` | Accessibility review | ENG-13 | G3 |
| UXR-05 | Support page | `support` | UI test | ENG-08 | G3 |
| UXR-06 | Web UI | None | Design review | ENG-13 | G3 |
| UXR-07 | Web UI, language handling | `lang` | Language cases | ENG-13 | G3 |
| LIC-01 | Registry | Record template | Reviewer check | COR-01 | G2 |
| LIC-02 | Registry | Status model | Two sign-offs | COR-01, COR-04 | G2 |
| LIC-03 | Corpus build | `sources` constraint | Build test | ENG-03 | G3 |
| LIC-04 | Corpus build, Web UI | `passages.reviewed_by` | EVL-07 | ENG-03 | G3 |
| LIC-05 | Repository | LICENSE, DATA_LICENSE | Docs review | ENG-01 | G2 |
| LIC-06 | Registry | Record template | Reviewer check | COR-01 | G2 |
| LIC-07 | Registry | Record template | Reviewer check | COR-02 | G2 |
| LIC-08 | Corpus build | Source list | Build review | ENG-03 | G3 |
| SAF-01 | LLM provider, response safety | Prompt policy | EVL-03 | ENG-08 | G4 |
| SAF-02 | Safety assessment | `SafetyScreen`, `SafetyAssessment` | EVL-03 | ENG-08 | G4 |
| SAF-03 | Support page, orchestration | Static file, `safety` state | FEA-12 | ENG-08 | G3 |
| SAF-04 | Safety assessment | `uncertain` | Distress cases | ENG-08 | G4 |
| SAF-05 | Response safety | `GroundingValidator` | EVL-03 | ENG-11 | G4 |
| SAF-06 | Support page | Resource directory | Dated check | SFT-01 | G4 |
| SAF-07 | Safety assessment | Support text | Age cases | ENG-08 | G4 |
| SAF-08 | Safety assessment | Support text | Abuse cases | ENG-08 | G4 |
| SAF-09 | Safety assessment | Support text | Medical cases | ENG-08 | G4 |
| SAF-10 | Safety assessment | Support text | Dangerous-request cases | ENG-08 | G4 |
| SAF-11 | Safety assessment | Prompt isolation | Injection cases | ENG-08 | G4 |
| SAF-12 | Release | Signed review | Review record | SFT-01 | G4 |
| PRV-01 | Whole Worker | Log allow-list, POST search, trace setting | FEA-14 | ENG-17 | G3 |
| PRV-02 | Documentation | Inventory table | Review at release | ENG-17 | G4 |
| PRV-03 | LLM provider | Model eligibility | Terms check | ENG-10 | G4 |
| PRV-04 | Web UI | Local storage | UI test | ENG-13 | G3 |
| PRV-05 | Service worker | Cache allow-list | FEA-14 | ENG-14 | G3 |
| PRV-06 | Feedback | `anonymous_feedback`, receipt | Schema and receipt tests | ENG-15 | G3 |
| PRV-07 | Web UI | Notice text | Legal review | ENG-13, LEG-01 | G4 |
| PRV-08 | Release | LR-01 to LR-04 | Dated advice | LEG-01 | G4 |
| SEC-01 | Web UI | Text rendering | FEA-14 | ENG-13 | G3 |
| SEC-02 | Context construction | Prompt isolation | Injection cases | ENG-10 | G3 |
| SEC-03 | Lexical retrieval | Bound parameters | FEA-03 | ENG-04 | G3 |
| SEC-04 | API transport | Headers | FEA-14 | ENG-01 | G3 |
| SEC-05 | API transport | Cache headers | FEA-14 | ENG-04 | G3 |
| SEC-06 | CI | Workflow | Scan evidence | ENG-01 | G3 |
| SEC-07 | Whole repository | Worker secrets | Secret scan | ENG-01 | G3 |
| SEC-08 | Abuse prevention | Limits table | FEA-11 | ENG-09 | G3 |
| CST-01 | Account | Workers Free | ACC-01 | ENG-09 | G2 |
| CST-02 | Budget controls | `budget_reservations` | FEA-10, FEA-11 | ENG-09 | G3 |
| CST-03 | Budget controls | `day_utc` | FEA-11 | ENG-09 | G3 |
| CST-04 | Release | Activation gate, `CostProfile` | ACC-01, FEA-10, FEA-13 | ENG-17 | G4 |
| EVL-01 | Evaluation | Case manifest | Evaluation run | ENG-16 | G4 |
| EVL-02 | Evaluation | Case manifest | Evaluation run | ENG-16 | G4 |
| EVL-03 | Evaluation | Case manifest | Evaluation run | ENG-16 | G4 |
| EVL-04 | Evaluation | Labelled queries | FEA-05 | ENG-16 | G3 |
| EVL-05 | Evaluation | Labelled segments | FEA-08, human review | ENG-16 | G4 |
| EVL-06 | Evaluation | Rubric | Human review | ENG-16 | G4 |
| EVL-07 | Corpus build | `sources` | Build report | ENG-03 | G3 |
| EVL-08 | Evaluation | Privacy fixtures | FEA-14 | ENG-17 | G4 |
| EVL-09 | Evaluation | Budget fixtures | FEA-11 | ENG-17 | G4 |
| OPS-01 | CI | `docs.yml` | CI run | ENG-01 | G2 |
| OPS-02 | Release | Checklist | Approval record | ENG-17 | G4 |
| OPS-03 | Release | Versioned bindings | Rollback drill | ENG-02, ENG-17 | G4 |

v0.1 IDs: P1 to P5 are mapped in [PRD](PRD.md), T1 to T5 in [TRD](TRD.md).
