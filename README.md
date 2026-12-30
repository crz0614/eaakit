# EAAKit

Local-first **European Accessibility Act** (EAA / EN 301 549) and **WCAG 2.2 AA** audit CLI, compliance evidence report generator, and EU Accessibility Statement generator.

Web agencies and cross-border e-commerce teams shipping to European customers need more than a raw axe-core JSON dump. EAAKit runs on your machine against localhost, staging, a static directory, or a live URL. It combines `@axe-core/playwright` WCAG 2.2 AA checks with five dynamic interaction audits, then exports:

1. A white-label **EAA Compliance Evidence Report** (print-to-PDF HTML, JSON, Markdown)
2. A ready-to-publish **EU Accessibility Statement** draft (HTML and Markdown) mapped to the real verdict

## Quickstart

```bash
npm install
npx playwright install --with-deps chromium
npm run build
node dist/cli.js audit ./fixtures/nonconformant --brand "Northshore Digital" --client "Client Company" --contact-email accessibility@client.example --jurisdiction EU --format html --out ./eaakit-out/report.html --statement-out ./eaakit-out/statement.html
```

Open `eaakit-out/report.html` and print to PDF. Publish or edit `eaakit-out/statement.html` after legal review.

## CLI

```bash
eaakit audit <url|local-dir> [options]
eaakit serve --port 8789
```

### `eaakit audit` flags

| Flag | Purpose |
| --- | --- |
| `--brand <agency-name>` | White-label agency name on the report |
| `--client <company-name>` | Client / service owner |
| `--contact-email <email>` | Feedback email used in the statement |
| `--jurisdiction <eu-country-or-EU>` | Enforcement jurisdiction note |
| `--lang en\|zh\|bilingual` | Report and statement language |
| `--format html\|json\|md\|statement` | Primary export format |
| `--out <path>` | Primary output path |
| `--statement-out <path>` | Simultaneous statement export (`.html`, `.md`, or a directory) |
| `--strict` | Exit code `2` on any critical/serious WCAG 2.2 AA or dynamic EAA failure |

## Audit engine

**Static:** axe-core tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`.

**Dynamic interaction audits:**

1. **Ghost Focus Detector** (`focusghost`) — WCAG 2.4.3 / 2.4.7 / 2.4.11. Tabs through the page and flags focus on hidden, `opacity: 0`, `aria-hidden`, `inert`, off-screen, or unindicated controls.
2. **Keyboard Trap Detector** — WCAG 2.1.2. Repeated Tab presses that stick or cycle inside a non-modal container.
3. **Modal / Dialog Escape** — open `<dialog>` / `role="dialog"` overlays must close on Escape and restore focus.
4. **Target Size Minimum** — WCAG 2.2 SC 2.5.8, 24×24 CSS px, excluding inline text links and spaced targets.
5. **Reduced Motion** — reloads with `prefers-reduced-motion: reduce` and flags infinite animations that keep running.

Desktop and mobile screenshots are embedded in the evidence ledger with timestamps.

## Web UI

```bash
eaakit serve --port 8789
```

Open [http://127.0.0.1:8789](http://127.0.0.1:8789). The studio talks to a real local API: audit any URL or static directory, set white-label agency and client details, inspect findings grouped by WCAG 2.2 / EAA criteria, preview and print the evidence report, and copy or download the EU Accessibility Statement. Idle, running, success, failure, and empty-finding states are built in.

## Sample workflow

```bash
# Evidence pack for a staging shop
eaakit audit https://staging.client.example \
  --brand "Northshore Digital" \
  --client "Client Company" \
  --contact-email accessibility@client.example \
  --jurisdiction IE \
  --lang bilingual \
  --format html \
  --out ./evidence/report.html \
  --statement-out ./evidence/statement.html \
  --strict

# Same audit as Markdown + JSON for the ticket tracker
eaakit audit ./dist --format md --out ./evidence/report.md
eaakit audit ./dist --format json --out ./evidence/report.json
```

Automated results support EAA readiness. They do not replace a full manual WCAG audit or legal advice.

## Tests and CI

```bash
npm test
```

Tests boot local fixture servers for a non-conformant shop and a clean shop, then cover CLI `--strict` exit codes, statement generation, and the `eaakit serve` API. GitHub Actions runs `npm ci`, Playwright Chromium, `npm run build`, and `npm test`.

## License

MIT
