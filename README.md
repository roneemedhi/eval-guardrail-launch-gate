# Eval and Guardrail Launch Gate

> Ship, or do not ship. Decide from evals, not from vibes.

Launch decisions for AI features often run on a good demo and a confident room. This gate asks for the eval, guardrail and risk evidence first, then gives one clear verdict with the thresholds behind it.

🚀 **Live Interactive Demo:** [Launch App](https://evalgate.productbyronee.me)  
🌐 **Full Executive Portfolio:** [productbyronee.me](https://productbyronee.me)

![Eval and Guardrail Launch Gate showing Decide if your AI feature is safe to ship, with accuracy, groundedness, safety and red-team gate scores](docs/preview-desktop.jpg)

![Phone preview](docs/preview-phone.jpg)

## Who it is for

AI product teams preparing a launch review, and the engineering, safety and business owners who have to sign it.

## What it does

- Draft, Checks, Verdict stepper, so the review has an order and an end.
- Gate lane with fixed PASS and FAIL thresholds for accuracy, groundedness, safety and red team.
- One failed gate blocks launch, the rule is stated before the scores, not negotiated after.
- Live inputs, score, recommendations and report export, saved on your device.
- AI Concept Atlas, 710 terms, covering evals, guardrails and canary release.

## What to try first

1. Enter your eval results, guardrail coverage and known risks.
2. Check which threshold fails first, not just the headline score.
3. Export the verdict for the launch review, with the failing gate named.

## Batch 3 flagship revamp (prepared, not yet deployed)

- 3D gate walkthrough: orbit stations for accuracy, groundedness, safety, red team and the verdict, each showing its real pass or fail state from your inputs, with hotspots, a guided tour, zoom, reset, an accessible station list, and a flat fallback for reduced-motion and low-power devices.
- Light and dark themes from semantic tokens, applied before first paint by an external `src/theme.js` (stored choice first, then system preference), so there is no flash of the wrong theme.
- Alignment pass: centred max-width layout, equal-height cards, 48px controls, no horizontal overflow from phone to wide desktop.
- Honest number limits: every numeric input is kept between 0 and 1,000,000, then inside its field range, with a plain-English explanation when an entry is corrected. Zero, negative and over-cap examples are illustrated live in the app. Sample data is fictional and labelled as such.
- CSP-safe throughout: external scripts only, no inline scripts, handlers or style attributes.

## Status

Free to use, no sign-up, no payments. Premium help is enquiry only via [productbyronee.me](https://productbyronee.me).

## Run locally

```bash
python3 -m http.server 8000
# visit http://localhost:8000
npm test
```

## Tech stack

JavaScript, HTML and CSS, static site with no backend and no database. State saves on your device only. Searchable AI Concept Atlas, 710 terms across 12 categories, verified in source. English, Hindi and Spanish, dark and light, reduced-motion support.

## Contributing

Issues and pull requests are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) first, keep changes focused, and describe how you tested them. Never commit secrets, API keys or personal information.

## Licence

MIT, see [LICENSE](LICENSE).
