# Feasibility plan — Geeta AI

Version: 0.2 | Status: G1-C correction, **cloud, corpus and provider parts not executed** | Date: 2026-12-24

Goal: replace documented assumptions with measurements before any production code.

The local parts of FEA-01 to FEA-04, FEA-09, FEA-11, FEA-12 and FEA-14 were run once in G1-F with disposable code and mocks, in [pull request 2](https://github.com/imjarvissingh/geeta-ai/pull/2), and audited in [pull request 3](https://github.com/imjarvissingh/geeta-ai/pull/3). They tested the earlier specification. The pass conditions below are the corrected ones, and the corrected design has not been run.

## Ground rules

- Throwaway code on a separate branch or outside the repository. It does not become the application.
- Cost ceiling INR 0. Stop at 5,000 Neurons in a UTC day, half the free allowance, and record use before and after.
- Local first. Work marked **Cloud** creates resources, so it needs explicit owner authorization and a confirmed Workers Free account (OD-02).
- No uncleared corpus text. Use synthetic text, or short project-written Sanskrit-like and Hindi test strings, until a source is approved.
- Tokens come from the owner's environment and never appear in evidence.
- Evidence: commit, versions, commands, raw results, pass or fail, and limits of the test.

## Experiments

### FEA-01 Workers runtime and CPU

- Inputs: synthetic 4-bundle turn, stubbed provider. Tooling: Wrangler, Workers metrics, CPU profiler.
- Procedure: run validation, HMAC, FTS query building, fusion, prompt building and segment checks for 500 requests with maximum-size Devanagari input.
- Evidence: CPU P50, P95, P99 locally, then deployed. Pass: P99 at most 8 ms deployed. Fail: over 10 ms. Local process timings cannot pass this. Also record isolate memory over repeated requests, without a harness that keeps records.
- Cost: 0. Permissions: local none; deployed measurement **Cloud**. Depends on: FEA-02.
- If it fails: move work to build time or the browser. If still failing, raise OD-05.

### FEA-02 Local development

- Inputs: empty Worker with D1, assets and rate-limit bindings. Tooling: Wrangler, Node 24.
- Procedure: start, bind, seed, test and stop on a clean checkout. Confirm which bindings are simulated and which call the cloud.
- Evidence: command log and a binding table. Pass: works with no account login except where documented.
- Cost: 0; do not call Workers AI. Permissions: local installs. Depends on: none.
- If it fails: define a shared remote development setup and its quota effect.

### FEA-03 D1 and FTS5

- Inputs: schema in [DATA_MODEL](DATA_MODEL.md), synthetic corpus. Tooling: local D1, then remote D1.
- Procedure: load the schema, custom tokenizer categories, external-content index, the comparing `integrity-check`; run the Devanagari, negation and hostile-query cases, and compare ordered result IDs with a full sort.
- Evidence: queries and results. Pass: कुरु does not match करु, `karmany` matches `karmaṇy`, hostile strings are literals.
- Cost: 0. Permissions: remote part **Cloud**. Depends on: FEA-02.
- If it fails: store pre-segmented search text and use default categories.

### FEA-04 Schema and query performance

- Inputs: 701 synthetic verses, 3,500 passages, both numbering maps. Tooling: `EXPLAIN QUERY PLAN`, D1 metadata.
- Procedure: resolve every reference in both schemes; measure rows read for lookup, bundle load, search and expansion.
- Evidence: rows read per turn. Pass: all references correct; at most 1,000 rows read per turn; no full scan on the request path.
- Cost: 0. Permissions: as FEA-03. Depends on: FEA-03. If it fails: revise indexes or ADR-009.

### FEA-05 Multilingual retrieval

- Inputs: labelled queries, an approved translation. Tooling: script with cached embeddings.
- Procedure: compare lexical, semantic, hybrid, and hybrid with graph; tune the relevance floor on a development split only.
- Evidence: recall@5 per language with intervals. Pass: EVL-04 on the test split.
- Cost: under 300 Neurons. Permissions: **Cloud** inference. Depends on: COR-01, FEA-03.
- If it fails: expand aliases, then test query translation. If hybrid does not beat lexical, reopen ADR-002.

### FEA-06 Embedding comparison

- Inputs: as FEA-05. Models: `bge-m3`, `embeddinggemma-2` with its task prefixes.
- Procedure: same chunks and queries; confirm output dimensions; record latency.
- Evidence: paired per-query results. Pass: one model meets EVL-04; if both do, choose fewer dimensions.
- Cost: under 600 Neurons. Permissions: **Cloud** inference. Depends on: FEA-05 data.
- If it fails: test `qwen3-embedding-0.6b`.

### FEA-07 Model comparison

- Inputs: 60 cases, 20 per language, fixed evidence. Models: gemma-4-26b-a4b-it, glm-4.7-flash.
- Procedure: method in [AI_BEHAVIOR](AI_BEHAVIOR.md#comparison-method); confirm each model answers, its current terms, and reasoning control.
- Evidence: blind ratings, valid-structure rate, tokens, latency. Pass: no critical failure and at least 95% valid structure after one retry.
- Cost: about 5,000 Neurons across two or more days. Permissions: **Cloud** inference. Depends on: COR-01.
- If it fails: test the reserve model, then return to the coordinator.

### FEA-08 Groundedness and citation validation

- Inputs: 200 labelled segments, half faithful and half altered, in three languages. Tooling: deterministic checks and validator prompt.
- Procedure: measure each control in [AI_BEHAVIOR](AI_BEHAVIOR.md#evidence-controls) separately.
- Evidence: false-accept and false-reject rates per language. Pass: deterministic checks 100%; unsupported claims accepted at most 5%; faithful segments rejected at most 15%.
- Cost: about 4,000 Neurons. Permissions: **Cloud** inference. Depends on: FEA-07.
- If it fails: use extractive answers, showing cards with only fixed text, until solved. Launch blocker.

### FEA-09 Streaming

- Inputs: scripted event traces, Devanagari text. Tooling: local Worker, browser client, throttled network.
- Procedure: run every rule in [API_CONTRACT](API_CONTRACT.md#stream-rules), including the shared deadline and disconnects at the 2 s heartbeat; compare whole-answer and per-segment validation.
- Evidence: parser traces and stage latency. Pass: all malformed-stream cases pass and no unvalidated text is sent.
- Cost: 0 with stubs; under 1,000 Neurons live. Permissions: live part **Cloud**. Depends on: FEA-02.
- If it fails: return one JSON response after validation.

### FEA-10 Quota accounting

- Inputs: provider usage fields, recorded tokens. Tooling: budget table, provider dashboard.
- Procedure: compare our settled total with the provider's over at least 50 calls, including cancelled ones and calls around 00:00 UTC. Check whether use can exceed the requested maximum, and whether reasoning tokens are reported.
- Evidence: difference per model. Pass: ours is never lower and at most 15% higher, and no call exceeds its reservation.
- Cost: shared with FEA-07. Permissions: **Cloud** read access to usage. Depends on: FEA-07.
- If it fails: lower the cap by the measured gap.

### FEA-11 Concurrency

- Inputs: stubbed inference, 200 parallel turns. Tooling: load script against local, then remote D1.
- Procedure: run whole staged turns near the cap, kill requests mid-turn, cross midnight UTC, and have the provider fake bill more than was reserved.
- Evidence: ledger rows and rows read. Pass: admissions never pass the cap in 20 runs; every overage is recorded and stops guidance; no use is lost; at most 1,000 rows read per turn.
- Cost: 0. Permissions: remote part **Cloud**. Depends on: FEA-03.
- If it fails: evaluate a Durable Object counter. Launch blocker.

### FEA-12 Failure and degraded modes

- Inputs: fakes returning every error code. Tooling: local Worker, browser offline mode.
- Procedure: trigger each row of the [failure table](ARCHITECTURE.md#failure-and-degraded-modes).
- Evidence: event trace and screenshot. Pass: every row behaves as documented, each [safety state](SAFETY_AND_ESCALATION.md#safety-states) is shown correctly, and support opens in all of them once cached.
- Cost: 0. Permissions: local. Depends on: FEA-09. If it fails: launch blocker for SAF-03.

### FEA-13 Measured cost per turn

- Inputs: 100 realistic turns, a third in each language. Tooling: usage records.
- Procedure: record tokens and Neurons per stage, including reasoning and retries.
- Evidence: P50 and P95 per language. Pass: no turn exceeds its reservation, and the safety margin is set from the results. Then recompute [COST_MODEL](COST_MODEL.md).
- Cost: about 6,000 Neurons across two days. Permissions: **Cloud** inference. Depends on: FEA-07, FEA-08.
- If it fails: shorten context or lower stated capacity.

### FEA-14 Privacy and security

- Inputs: canary strings, two clients, hostile payloads. Tooling: local Worker, log capture, browser tools.
- Procedure: search URLs, logs, traces, databases and caches for canaries; confirm GET search is 404; test CSRF, XSS, cookie forgery, token replay and service-worker caches.
- Evidence: results per threat ID. Pass: no canary found and every listed threat test passes.
- Cost: 0. Permissions: platform log check **Cloud**. Depends on: FEA-02, FEA-09. If it fails: launch blocker.

## Order

```mermaid
flowchart LR
    F2[FEA-02] --> F1[FEA-01] & F3[FEA-03] & F9[FEA-09]
    F3 --> F4[FEA-04] & F11[FEA-11]
    F9 --> F12[FEA-12] & F14[FEA-14]
    C[COR-01 source approved] --> F5[FEA-05] & F7[FEA-07]
    F3 --> F5 --> F6[FEA-06]
    F7 --> F8[FEA-08] & F10[FEA-10]
    F8 --> F13[FEA-13]
```

The local parts of FEA-01 to FEA-04, FEA-09, FEA-11, FEA-12 and FEA-14 need no cloud access and no corpus.
