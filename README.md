# Eval and Guardrail Launch Gate

Decide whether an AI feature is ready to launch using evals, guardrails and risk checks.

**Live Interactive Demo:** [Launch App](https://evalgate.productbyronee.me)

**Full Executive Portfolio:** [productbyronee.me](https://productbyronee.me)

![Eval and Guardrail Launch Gate preview](docs/preview.svg)

## Overview

Decide if your AI feature is safe to ship.

AI product teams. Launch decisions run on vibes, not evals or red-team results.

## Key Capabilities

- Dashboard with live inputs, score, KPI cards, chart, detail table, recommendations, saved on-device state and report export.
- Searchable AI Concept Atlas with 710 AI terms across 12 categories, plain-English definition, why it matters, example, risk and related terms.
- Contextual concept chips, English, Hindi and Spanish UI switcher, dark and light mode, reduced-motion support, responsive mobile-first layout.
- Free to use, no sign-up, no payments. Premium help is enquiry-only via the portfolio.

## Tech Stack

- JavaScript, HTML and CSS, static site with no backend and no database.
- State saves on the device only. No secrets are stored in this repository.

## Quickstart

Open `index.html` through any static server, for example `python3 -m http.server 8000`, then visit http://localhost:8000.

Run the tests with `npm test`.

## Engineering

Architecture, threat model, SLOs, runbook and an honest concept-by-concept map live in [ENGINEERING.md](ENGINEERING.md).

## Design

Release checklist gate lane with a Draft, Checks and Verdict stepper, fixed PASS and FAIL thresholds, and a rule that one failed gate blocks launch. Warm terracotta workspace, responsive phone, tablet and desktop layouts, dark and light themes, reduced-motion support, English, Hindi and Spanish.

## Contributing

Issues and pull requests are welcome. Please keep changes focused and describe how you tested them.

## Licence

MIT
