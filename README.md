# KR Form Helper Rules

Community-maintained rule registry for **KR Form Helper**.

This repository is the public source of truth for site-specific rules that help KR Form Helper detect country-like `<select>` fields and choose **South Korea** more reliably.

## What is in this repo

- `source/*.json`: contributor-edited rule source files
- `schemas/rule-source.schema.json`: public rule schema
- `scripts/`: validation and bundle generation scripts
- `generated/bundled-preset.json`: compiled bundle consumed by the private app/server

## What is NOT in this repo

This repo does **not** contain:
- the private browser extension source
- the private telemetry / admin server
- deployment or operations code

## Contributing

If a site is broken:
1. open an issue with the target site / field details
2. submit a narrow rule PR in `source/`
3. keep selectors as specific as possible

See [CONTRIBUTING.md](./CONTRIBUTING.md) for the rule format and review guidance.

## Local commands

```bash
node scripts/validate-rules.mjs
node scripts/build-rules.mjs
```

## Generated bundle contract

`generated/bundled-preset.json` is the compiled artifact that downstream private services can fetch directly.

## License

A project license has not been added yet. The maintainer should add one explicitly before broad external contributions are encouraged.
