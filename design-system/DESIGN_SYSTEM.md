# TemaClear Design System

TemaClear's visual system is modeled on a **maritime customs manifest and trade ledger** — calm, crisp, utilitarian, and legible under pressure at Tema Port, Takoradi Port, and Kotoka International Airport.

## 1. Visual Identity

- **Brand Mark**: Interlocking customs-clearance geometry (minimal inline SVG used in the header and favicon), avoiding generic letter-in-a-box monograms.
- **Neutral Surfaces Only**:
  - **Light mode**: Pure white canvas (`#ffffff`), subtle neutral surface (`#f8f8f7`), hairline dividers (`#dfdfd9`), primary ink (`#111110`).
  - **Dark mode**: Neutral near-black canvas (`#0c0c0b`), elevated neutral surface (`#131312`), hairline dividers (`#2a2a27`), primary ink (`#f4f4f1`).
  - Mode follows system `prefers-color-scheme` by default, with an explicit **Light / Dark / System** segmented toggle persisted in `localStorage`.
- **Accent**: **Harbor Teal** (`#0f6b64` in light mode, `#26b5a6` in dark mode), used strictly for primary focus, active scenarios, and the headline payable amount.
- **Typography**:
  - UI & headings: **Plus Jakarta Sans**
  - Currency figures, HS codes, rates, and checksums: **JetBrains Mono** with `tabular-nums`.

## 2. Files

- `design-system/tokens.css` — color, typography, spacing, border, radius, and theme tokens.
- `design-system/components.css` — reusable component styles (top bar, theme switcher, scenario bar, editorial summary strip, custom inputs/selects, ledger table, permit rows, demurrage grid, assistant panel, disclosures, modal).
- `styles.css` — imports tokens and components, and defines page layout and responsive breakpoints (`1080px` tablet, `720px` mobile).

## 3. Human-First Hierarchy

- Human customs tasks (payable summary, shipment inputs, cascading ICUMS levy breakdown, regulatory permit risks, and port demurrage) lead the workspace.
- Machine-readable Open Agentic Web metadata (`agent-manifest.json`, `temaclear.network.json`, `links.json`, `peer-network.json`) remains linked in `<head>` and accessible in the footer rather than crowding the top header.
- Technical assistant controls (BYOK model settings and grounded tool traces) sit in clean hairline disclosures below the conversation stream.
