# Geeta AI

A planned open-source guide that helps people explore the Bhagavad Gita and its traditional commentaries in English, Hindi and Hinglish, with every reference traceable to a verified source.

**Stage: G1 specifications frozen conditionally; G2 local foundation authorized. There is no application, demo, approved dataset or deployment yet.** See [G2 local authorization](docs/G2_LOCAL_APPROVAL.md). Everything below describes intent.

## Direction

- The Bhagavad Gita and authentic traditional commentaries only.
- No sign-in, and no chat history kept on project servers.
- Scripture text comes from reviewed records, never from the model. AI explanations are labelled and checked before they are shown.
- An AI, not a deity, guru, therapist or emergency service. It can answer in a labelled voice modelled on Krishna's words to Arjuna, beside the real verse; see [Krishna voice](docs/KRISHNA_VOICE.md).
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

## Contributing

Read [CONTRIBUTING](docs/CONTRIBUTING.md) and [AGENTS](AGENTS.md). Please do not submit scripture text. Suggest editions through the [source registry](docs/CORPUS_SOURCE_REGISTRY.md).

## License

Software and project documentation: [Apache License 2.0](LICENSE). Scripture sources are licensed separately; see [DATA_LICENSE](DATA_LICENSE.md).
