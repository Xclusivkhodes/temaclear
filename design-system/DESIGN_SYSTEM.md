# TemaClear Design System

TemaClear is designed as an **editorial maritime customs declaration and trade ledger** — calm, hairline-structured, and free of admin-form box clutter or internal agent-network jargon.

## 1. Visual Identity

- **Brand Mark**: Minimal inline SVG customs-clearance stamp geometry (used in the header and favicon).
- **Neutral Surfaces Only**:
  - **Light mode**: Pure white canvas (`#ffffff`), subtle neutral hover surface (`#f8f8f7`), hairline dividers (`#ebebea` / `#dfdfd9`), ink (`#111110`).
  - **Dark mode**: Neutral near-black canvas (`#0c0c0b`), subtle hover surface (`#131312`), hairline dividers (`#1f1f1d` / `#2a2a27`), ink (`#f4f4f1`).
  - Follows system `prefers-color-scheme` by default with a quiet **Light / Dark / System** underline switcher persisted in `localStorage`.
- **Accent**: **Harbor Teal** (`#0f6b64` light / `#26b5a6` dark), reserved for active tab indicators, focus underlines, and primary accents.
- **Typography**: **Plus Jakarta Sans** for UI and editorial headings; **JetBrains Mono** (`tabular-nums`) for GHS/USD amounts, HS headings, and statutory rates.

## 2. Structural Patterns

- **Editorial Underline Tabs**: Sample shipments sit as borderless text tabs flush on a hairline rule (no pill buttons).
- **Single-Figure Clearance Statement**: Total ICUMS Payable leads as one clear figure with CIF, effective rate, and landed cost on a quiet inline metadata line (no KPI tile grid).
- **Cargo Manifest Property Sheet**: Hairline key-value rows with borderless inline-editable inputs and selects (no stacked-label boxed admin form).
- **Human-First Assistant Rail**: Open right rail separated by a vertical hairline, leading with plain-language customs checks and conversation. Machine-readable network artifacts live in `<head>` and the footer, and technical inspection details stay tucked inside a collapsed disclosure.
