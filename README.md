# Geeta AI

A planned open-source guide that helps people explore the Bhagavad Gita and its traditional commentaries in English, Hindi and Hinglish, with every reference traceable to a verified source.

**Stage: G1 specifications frozen conditionally; G2 local foundation authorized. There is no demo, approved dataset or deployment.** A local application foundation runs on invented verses and mock providers. It is not for real questions. See [G2 local authorization](docs/G2_LOCAL_APPROVAL.md), the [foundation report](docs/G2_A_FOUNDATION_REPORT.md) and the [corrections after review](docs/G2_C_CORRECTION_REPORT.md).

## Direction

- The Bhagavad Gita and authentic traditional commentaries only.
- No sign-in, and no chat history kept on project servers.
- Scripture text comes from reviewed records, never from the model. AI explanations are labelled and checked before they are shown.
- An AI guide, not a deity, guru, therapist or emergency service.
- Cloudflare Workers, D1, Vectorize and Workers AI, within free limits.

## Known limits

- No translation or commentary has been cleared for use.
- Free capacity is small and unmeasured. No user figure is claimed until real use is measured.
- Checks reduce unsupported statements. They cannot guarantee there are none.
- Age eligibility and legal review are open.

## Documentation

Start with the [documentation index](docs/README.md), [status](docs/STATUS.md) and [G0 approval](docs/G0_APPROVAL.md).

To check the documentation, with Python 3.9 or later:

```sh
python3 scripts/check_docs.py
```

## Run it locally

Needs Node.js 24. No Cloudflare account, key or network is used after installation.

```sh
npm ci
npm run dev
```

Open the address it prints. Every verse is invented and every answer is a mock.

| Command | Does |
|---|---|
| `npm run check` | Types, lint, build, unit and integration tests |
| `npm test` | Unit tests |
| `npm run test:integration` | Database, API, streaming, ledger and privacy tests; needs `npm run build` first |
| `npm run test:e2e` | Chromium, Firefox and WebKit; needs `npm run build` and `npx playwright-core install chromium firefox webkit` |

To see other states, put these in a message:

| Text | Shows |
|---|---|
| `synthetic-acute` | Support without any assessment call |
| `synthetic-indirect` | Support after the mock assessment |
| `Does 2.5 mean anything?` | A question instead of a verse |
| `mock:assess=TIMEOUT` | Message not assessed |
| `mock:generate=UNAVAILABLE` | Verse cards only |
| `mock:validate=reject` | Guidance withheld |
| `mock:generate=slow` | A slow answer, to try Stop |

There is no deploy command.

## Contributing

Read [CONTRIBUTING](docs/CONTRIBUTING.md) and [AGENTS](AGENTS.md). Please do not submit scripture text. Suggest editions through the [source registry](docs/CORPUS_SOURCE_REGISTRY.md).

## License

Software and project documentation: [Apache License 2.0](LICENSE). Scripture sources are licensed separately; see [DATA_LICENSE](DATA_LICENSE.md).
