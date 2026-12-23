# G1-F local feasibility experiments

**Disposable. This is not the application and must not be merged into it.** It exists to test the G1 specifications against running code. Provider answers, safety signals and scripture are all synthetic. No cloud account is used.

Start with [G1_F_REPORT.md](G1_F_REPORT.md). Findings are in [ARCHITECTURE_FINDINGS.md](ARCHITECTURE_FINDINGS.md), one record per experiment in [EXPERIMENT_MATRIX.md](EXPERIMENT_MATRIX.md), and the history of runs and failures in [EXECUTION_LEDGER.md](EXECUTION_LEDGER.md).

## Run

Needs Node 24 or later. Browser tests need the Playwright 1.64.0 browsers: Chromium, Firefox and WebKit.

```sh
cd experiments/g1-f
npm ci --ignore-scripts
npm run typecheck && npm run lint && npm run build
npm test                          # setup, 52 tests, then the CPU benchmark: about 75 s
npm test -- --no-bench            # without the benchmark
node --test tests/fea09.test.ts   # one suite, after setup has run once
```

On macOS every server runs under `sandbox-exec` with all non-loopback network denied and an empty home folder, so a hidden cloud call would fail. **Other systems have no such block**, so check before relying on it there.

## Layout

| Path | Contents |
|---|---|
| `src/` | Worker, budget guards, corpus queries, contracts, mock providers |
| `public/` | Test page, client stream parser, service worker |
| `scripts/` | Synthetic seed, database setup, benchmark, `run.ts` |
| `tests/` | One file per experiment, plus the harness and browser tests |
| `evidence/` | Raw results written by the tests. `gate-first-run.json` and `first-run-failures.json` are hand-recorded |

Tests named `FEAF-…` pass when a **defect in the specification reproduces** and its correction works. A green run does not mean the published design passed.
