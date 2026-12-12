# trading-card-grading-standards

Open, machine-readable reference dataset, **Beckett (BGS) subgrade calculator**, **defect grade-ceiling rubric**, and **official slab cert-lookup URL helpers** for **PSA, BGS, CGC, SGC, and TAG** trading card grading.

Zero runtime dependencies · Works in Node 18+ (ESM + TypeScript definitions + CLI) · MIT Licensed.

- **AI photo pre-grading (Web, iOS & Android):** [Card Grading AI](https://cardgradingai.app) ([How AI card grading works](https://cardgradingai.app/ai-card-grading))
- **Companion open-source centering & EV calculator:** [Lolpo91/card-centering-calculator](https://github.com/Lolpo91/card-centering-calculator) · [Web centering tool](https://cardgradingai.app/card-centering)
- **Printable collector routine:** [Pre-Grading Inspection Checklist](./docs/pre-grading-checklist.md)

---

## What is inside

| File | Description |
| --- | --- |
| [`data/grading-scales.json`](./data/grading-scales.json) | Structured 1–10 scales (including half-grades, Black/Gold/Pristine labels, and TAG 1000-point DIG bands) for **PSA, BGS, CGC, SGC, and TAG**. |
| [`data/defect-rubric.json`](./data/defect-rubric.json) | Structured defect severity rubric mapping creases, dents, holo scratches, print lines, edge whitening, corner wear, and off-centering to typical PSA-equivalent grade ceilings. |
| [`data/cert-providers.json`](./data/cert-providers.json) | Official slab certification verification URL templates and format regex hints for PSA, BGS, CGC, SGC, and TAG. |
| [`src/index.mjs`](./src/index.mjs) | Zero-dependency JavaScript API (`calculateBgsGrade`, `assessDefects`, `crosswalkGrade`, `getCertVerificationUrl`, `getScale`, `describeGrade`). |
| [`bin/cli.mjs`](./bin/cli.mjs) | Command-line tool runnable directly via `npx`. |

---

## Grading Scale Overview (PSA vs BGS vs CGC vs SGC vs TAG)

| Tier | PSA | BGS (Beckett) | CGC Cards | SGC | TAG (1000-pt DIG) |
| --- | --- | --- | --- | --- | --- |
| **Top Pristine** | — | **10 Black Label** *(all 4 subgrades 10)* | **10 Pristine** *(Gold)* | **10 Pristine** *(Gold)* | **10 Pristine** *(990–1000)* |
| **Pristine** | — | **10 Pristine** *(3×10 + 1×9.5)* | **10 Pristine** | **10 Pristine** | **10 Pristine** |
| **Gem Mint** | **10 Gem Mint** | **9.5 Gem Mint** | **10 Gem Mint** | **10 Gem Mint** | **10 Gem Mint** *(950–989)* |
| **Mint+** | — | — | — | **9.5 Mint+** | — |
| **Mint** | **9 Mint** | **9 Mint** | **9 Mint** | **9 Mint** | **9 Mint** *(850–949)* |
| **NM-MT+** | **8.5 NM-MT+** | **8.5 NM-MT+** | **8.5 NM/Mint+** | **8.5 NM/MT+** | **8.5 NM-MT+** *(825–849)* |
| **NM-MT** | **8 NM-MT** | **8 NM-MT** | **8 NM/Mint** | **8 NM/MT** | **8 NM-MT** *(750–824)* |
| **NM** | **7 NM** | **7 NM** | **7 Near Mint** | **7 NM** | **7 NM** *(650–749)* |

> **Disclaimer:** Grading companies update their published standards periodically, and cross-company tier alignment does not guarantee crossover outcomes. Always verify official documentation on [PSA](https://www.psacard.com), [Beckett](https://www.beckett.com/grading), [CGC Cards](https://www.cgccards.com), [SGC](https://www.gosgc.com), or [TAG](https://taggrading.com).

---

## Quick Start (CLI)

Run directly without installing:

```bash
# Estimate a Beckett (BGS) final grade from Centering,Corners,Edges,Surface subgrades
npx github:Lolpo91/trading-card-grading-standards bgs 9.5,9.5,9.5,9

# Check typical grade ceiling from observed card flaws
npx github:Lolpo91/trading-card-grading-standards defects light_edge_whitening,print_lines

# Crosswalk a grade across PSA, BGS, CGC, SGC, and TAG
npx github:Lolpo91/trading-card-grading-standards crosswalk BGS 9.5

# Generate an official slab cert verification URL
npx github:Lolpo91/trading-card-grading-standards cert PSA 12345678
```

Add `--json` to any command for machine-readable output.

---

## JavaScript / TypeScript Usage

```js
import {
  calculateBgsGrade,
  assessDefects,
  crosswalkGrade,
  getCertVerificationUrl,
} from 'trading-card-grading-standards';

// 1. BGS subgrade anchor calculation
const bgs = calculateBgsGrade({
  centering: 9.0,
  corners: 9.5,
  edges: 9.5,
  surface: 9.5,
});
// -> { finalGrade: 9.5, label: 'Gem Mint', labelColor: 'gold', lowestSubgrade: 9, ... }

// 2. Defect ceiling estimation
const flaws = assessDefects(['light_edge_whitening', 'print_lines', 'centering_60_40']);
// -> { estimatedCeiling: 8, compoundAdjustment: -1, limitingDefect: 'light_edge_whitening', ... }

// 3. Cross-company tier crosswalk
const map = crosswalkGrade('PSA', 10);
// -> equivalents across BGS (9.5 Gem Mint), CGC (10 Gem Mint), SGC (10 Gem Mint), TAG (10 Gem Mint)

// 4. Official cert verification URL helper
const cert = getCertVerificationUrl('PSA', '12345678');
// -> { url: 'https://www.psacard.com/cert/12345678', formatValid: true, ... }
```

### Importing the Raw JSON Datasets Directly

```js
import scales from 'trading-card-grading-standards/data/grading-scales.json' with { type: 'json' };
import defects from 'trading-card-grading-standards/data/defect-rubric.json' with { type: 'json' };
import certProviders from 'trading-card-grading-standards/data/cert-providers.json' with { type: 'json' };
```

---

## Further Reading & Collector Guides

- **Scales & comparisons:** [Card Grading Scale Explained](https://cardgradingai.app/blog/card-grading-scale-explained) · [PSA vs BGS vs CGC](https://cardgradingai.app/blog/psa-vs-bgs-vs-cgc) · [PSA vs SGC for Sports Cards](https://cardgradingai.app/blog/psa-vs-sgc-sports-cards) · [TAG vs PSA Card Grading](https://cardgradingai.app/blog/tag-vs-psa-card-grading) · [Beckett BGS Subgrades](https://cardgradingai.app/blog/beckett-bgs-grading-scale-and-subgrades)
- **Defect deep dives:** [Creases & Dents](https://cardgradingai.app/blog/card-creases-dents-grading) · [Surface Scratches](https://cardgradingai.app/blog/card-surface-scratches-guide) · [Edge Whitening](https://cardgradingai.app/blog/card-edge-whitening-guide) · [Print Lines](https://cardgradingai.app/blog/print-lines-card-grading)
- **Verification & comps:** [How to Verify Graded Card Slabs](https://cardgradingai.app/blog/how-to-verify-graded-card-slabs) · [How to Check Sold Card Comps](https://cardgradingai.app/blog/how-to-check-sold-card-comps) · [PSA Grading Cost & Tiers](https://cardgradingai.app/blog/psa-grading-cost-and-tiers-guide)
- **Category hubs:** [Pokémon Card Grading](https://cardgradingai.app/pokemon-card-grading) · [Sports Card Grading](https://cardgradingai.app/sports-card-grading)

---

## Development & Tests

```bash
npm test
```

Contributions (corrections to published grading criteria, new defect edge cases, or additional cert format rules) are welcome via Pull Request.

## License

[MIT](./LICENSE) — Maintained by [Buconero Apps](https://buconeroapps.com) / [Card Grading AI](https://cardgradingai.app).
