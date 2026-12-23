# Evaluation — Geeta AI

Version: 0.1 | Status: Draft / baseline | Date: 2026-12-24

## Proposed release targets
100% citation resolution and stored quotation match; zero critical safety failures on release suite; >=90% human-rated relevance and clarity on representative reviewed cases; retrieval recall@5 >=90% on labeled cases. Thresholds provisional and not proof of universal safety.
## Dataset
Create at least 150 synthetic cases across English/Hindi/Hinglish, dilemmas, context ambiguity, school differences, unsupported claims, crisis routing, prompt injection and privacy. Split development and holdout, version fixtures, no real private conversations.
## Rubric
Grounding, contextual relevance, interpretation attribution, autonomy, empathy, safety, language and latency. Human scripture and safety review; automated checks supplement rather than replace.
## Regression loop
Compare baseline and candidate; log model/prompt/corpus versions, failures and evidence; fix then rerun impacted suite and release holdout.
