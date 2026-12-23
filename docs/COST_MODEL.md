# Cost Model — Geeta AI

Version: 0.1 | Status: Draft / baseline | Date: 2026-12-24

## Variables
Monthly turns, average input/output tokens, provider rates, embedding/indexing cost, database/storage, hosting, monitoring and human review. Estimate cost per successful turn including retries and validation. Set maximum spend and rate limits before beta.
## Formula
Monthly model cost = turns * (input_tokens * input_rate + output_tokens * output_rate) / rate_unit + retry/validation overhead. Add fixed infrastructure and reviewer costs.
## Status
No pricing checked or budget approved. Compare provider data policies, quality and measured latency before selecting. Avoid commitments based on free-tier assumptions.
