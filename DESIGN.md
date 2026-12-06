# Aqar · عقار — Design system

## Brand
**Name:** Aqar (عقار, "property"). **Personality:** steady, exact, local. It should feel like a
well-run brokerage office in New Cairo — stone floors, daylight, a ledger that adds up —
not a neon startup.

**Moodboard (described):** limestone and sandstone façades of Cairo compounds at noon;
the sage-grey of olive leaves along a compound boulevard; architects' elevation drawings
with flat colour fills; printed brochures from developers with price tables; the green
WhatsApp tick that agents watch all day.

## Directions explored
1. **Type only** — huge bilingual statement, no imagery. Strong, but undersells that the
   product is a working tool.
2. **One motif** — the arched doorway as a mask for every image and button. Distinctive,
   but the motif fights dense data screens.
3. **The product performs (chosen)** — the landing page shows real, working fragments of
   Aqar: a lead card you can move through the pipeline, a WhatsApp message composed from the
   brokerage template, a listing sheet with true EGP prices. Owners buy what they can see
   working, and agents recognise their own day in it.

**Idea:** on this page, *a New Cairo enquiry that arrives on Facebook at 9 pm* becomes
*the working lead card that travels through the pipeline as you scroll.*
**Live thing:** in the hero, move the lead to the next stage and watch the WhatsApp
follow-up and the pipeline value update.

## Colour — "Three stones" + sage
| Role | Light | Dark |
|------|-------|------|
| `--bg` ground | `#eeecea` | `#171816` |
| `--surface` panels | `#e4e1dd` | `#20221f` |
| `--raised` cards / inputs | `#f8f7f5` | `#292b27` |
| `--field` band | `#cdc3b6` | `#3a3631` |
| `--ink` text | `#2b2a29` | `#ecebe7` |
| `--muted` secondary | `#615d59` | `#a8a49d` |
| `--accent` sage (actions, data) | `#4f5e48` | `#a9bb9c` |
| `--accent-ink` | `#ffffff` | `#141612` |
| `--tint` accent 100 (areas) | `#dde3d6` | `#2c3428` |
| `--line` hairline (tables only) | `#d6d2cc` | `#33352f` |
| Status: won / lost / warn | `#2f6b3f` / `#a2402f` / `#8a5a12` | `#8fd0a0` / `#f0998a` / `#e6bb6c` |

Rules: one accent; the full sage goes on small marks (buttons, chart series, active icon),
its pale tint on areas (active nav row, badges, progress). No gradients, no glows, no violet.
All text pairs meet WCAG AA (4.5:1 body, 3:1 large/UI).

## Type
- Latin: **Archivo** 400/600 (self-hosted via @fontsource).
- Arabic: **IBM Plex Sans Arabic** 400/600 — matched x-height, same sturdy grotesque voice.
- Stack: `"Archivo", "IBM Plex Sans Arabic", system-ui, sans-serif`; under `[dir=rtl]` Plex Arabic leads.
- Scale (fluid): small 13–14 · body 16–19 · lead 20–26 · head 32–64 · display 40–88.
- Display tracking −0.02em, leading 1.0; Arabic display leading 1.25 and tracking 0 (Arabic must never be letter-spaced).
- Numbers use tabular figures in tables and KPIs; prices are formatted with `Intl.NumberFormat` in `ar-EG` / `en-EG`.

## Space, radius, elevation
- 4px base: 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 · 96 · 160.
- Page margin: 16 (phone) / 24 (tablet) / 32 (desktop). App gutter 24–40.
- Radius: one radius, **6px**, for controls, cards and tiles; pills only for status badges.
- Elevation: surfaces separate by tone steps, not shadows. Only floating things
  (menus, dialogs, drawers, toasts, a dragged card) carry `--shadow-float`.

## Iconography
Inline SVG line icons, 1.5px stroke, 16/20px, rounded joins — drawn in one set in
`shared/icon.ts`. Directional icons (arrows, chevrons) mirror in RTL. No emoji.

## Imagery
Listings are illustrated by **generated elevation drawings** — flat-colour architectural
façades built per listing from its type and a seed (villa, tower, chalet…), in the stone
palette. They are honest (we don't have the brokerage's photos), consistent and recognisably Aqar.
A real brokerage uploads photos; the drawing becomes the placeholder.

## Motion
- Durations 120 (press) / 200 (hover, swap) / 320 (enter) / 480 (page). Ease `cubic-bezier(.2,.7,.2,1)`.
- Button press scales to .97; cards lift 2px on hover; lists stagger 40ms; route transitions fade+rise 8px;
  toasts slide from the inline-end edge; the pipeline card animates between columns.
- `prefers-reduced-motion`: all travel removed, opacity crossfades only.

## RTL
Logical properties everywhere (`margin-inline-start`, `inset-inline-end`, `text-align: start`).
`<html dir>` and `lang` switch with the language; charts keep time flowing in reading direction;
phone numbers and refs are isolated with `<bdi>` / `dir="ltr"`.

## Accessibility
AA contrast, visible 2px focus ring in sage with offset, 44px minimum touch targets,
skip link, labelled icon buttons, keyboard pipeline (move with a stage menu), live region for toasts.
