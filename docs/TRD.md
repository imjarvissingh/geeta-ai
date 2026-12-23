# Trd — Geeta AI

Version: 0.1 | Status: Draft / baseline | Date: 2026-12-24

## Proposed design
Responsive web client -> authenticated or rate-limited chat API -> safety router -> retrieval -> model adapter -> citation and safety validation -> response. Safety route can bypass scripture retrieval. Treat all retrieved content as untrusted data.
## Candidate stack
TypeScript/Next.js, PostgreSQL with vector and lexical retrieval, managed hosting; Supabase/Vercel are candidates, not approvals. Compare cost, residency, provider data policies and developer access before selection.
## Requirements
T1 typed request/response contracts and structured citations; T2 versioned corpus and reproducible indexing; T3 tenant isolation, secret management and deletion; T4 provider timeout, bounded retries, token budgets and safe fallback; T5 automated quality/security gates.
## Nonfunctional targets (proposed)
95% ordinary responses within 12 seconds under agreed load; first visible feedback within 2 seconds; no critical security/safety defects; accessibility target WCAG 2.2 AA. Benchmark before commitment.
## Traceability
P1->T1,T4; P2->T2; P3->T1,T2; P4->T3,T5; P5->T4,T5. See ARCHITECTURE, API_CONTRACT, DATA_MODEL and TEST_PLAN.
