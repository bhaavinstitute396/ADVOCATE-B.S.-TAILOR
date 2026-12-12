---
name: "Chambers Legal Portfolio"
description: "An editorial, restrained legal design system pairing Deep Navy, Antique Gold, and Ivory with classic serif typography for an Advocate practising before the Rajasthan High Court."
---

## Overview

**Chambers Legal Portfolio** is a calm, authoritative editorial design system crafted for an Indian Advocate practising before the Rajasthan High Court. It communicates institutional trust, quiet gravitas, and procedural clarity—drawing inspiration from chambers of senior counsel, heritage Indian judicial architecture, and international legal monographs.

The visual direction is **Editorial Restraint**: generous Ivory (`#F8F7F3`) breathing room, crisp White (`#FFFFFF`) elevated cards, Deep Navy (`#101D35`) anchors, Charcoal (`#252525`) body prose, and measured Antique Gold (`#C6A15B`) rules and accents. The system deliberately avoids excessive gradients, flashy animations, decorative badges, or cluttered layouts.

## Colors

The palette preserves the five specified brand colors verbatim while adding neutral tonal steps for borders, muted secondary text, and hover states.

- **Deep Navy (`#101D35`)**: Primary structural anchor for headers, footers, primary actions, and dark-surface contrast blocks.
- **Antique Gold (`#C6A15B`)**: Signature accent used sparingly for hairline rules, architectural borders, active indicators, and high-contrast highlights on Deep Navy. For gold-tinted text on Ivory or White surfaces, use `antique-gold-text` (`#775A1A`) to maintain WCAG AA contrast.
- **Ivory (`#F8F7F3`)**: Primary canvas background, providing warm, paper-like readability.
- **White (`#FFFFFF`)**: Elevated card and form container surface.
- **Charcoal (`#252525`)**: Primary body copy and editorial headings on light surfaces.

```yaml
colors:
  deep-navy: "#101D35"
  antique-gold: "#C6A15B"
  antique-gold-text: "#775A1A"
  antique-gold-tint: "#FFEFD7"
  ivory: "#F8F7F3"
  charcoal: "#252525"
  primary: "#101D35"
  on-primary: "#FFFFFF"
  primary-container: "#243049"
  on-primary-container: "#FFFFFF"
  secondary: "#C6A15B"
  on-secondary: "#101D35"
  surface: "#F8F7F3"
  surface-container-low: "#F2F1ED"
  surface-container: "#FFFFFF"
  surface-container-high: "#E3E2DF"
  on-surface: "#252525"
  on-surface-variant: "#464744"
  outline: "#72726F"
  outline-variant: "#E3E2DF"
  error: "#BA1A1A"
  on-error: "#FFFFFF"
```

## Typography

A dual-font editorial hierarchy pairs **Crimson Pro** (an Old Style Garalde serif) for display and section headings with **Commissioner** (a clean humanist sans-serif) for body prose, navigation, and structured metadata. **Spline Sans Mono** is reserved for Bar Council enrolment numbers, case/citation references, and dates.

Every level above `32px` includes a `-mobile` counterpart for responsive viewports.

```yaml
typography:
  display-lg:
    fontFamily: "Crimson Pro"
    fontSize: 56px
    fontWeight: 600
    lineHeight: 64px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Crimson Pro"
    fontSize: 32px
    fontWeight: 600
    lineHeight: 38px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Crimson Pro"
    fontSize: 40px
    fontWeight: 600
    lineHeight: 48px
    letterSpacing: -0.25px
  headline-lg-mobile:
    fontFamily: "Crimson Pro"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: -0.15px
  headline-md:
    fontFamily: "Crimson Pro"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 36px
    letterSpacing: 0px
  headline-sm:
    fontFamily: "Crimson Pro"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Commissioner"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  title-md:
    fontFamily: "Commissioner"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Commissioner"
    fontSize: 17px
    fontWeight: 400
    lineHeight: 28px
    letterSpacing: 0px
  body-md:
    fontFamily: "Commissioner"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Commissioner"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Commissioner"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0.25px
  label-md:
    fontFamily: "Commissioner"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.5px
  label-sm:
    fontFamily: "Spline Sans Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.5px
```

## Layout & Spacing

The layout uses a **Fixed-Max-Width Grid** on desktop (`max-w-7xl` / `1280px` container with generous horizontal padding) and a **Fluid Single-Column Grid** on mobile (`390px`). A strict `4px`/`8px` spacing rhythm separates micro-padding inside cards from generous vertical section breaks (`64px`–`96px` on desktop, `48px` on mobile).

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section-sm: 48px
  section-lg: 80px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy is conveyed through **Tonal Layers and Crisp Hairline Borders** rather than heavy drop shadows. Ivory (`#F8F7F3`) serves as the base ground, with White (`#FFFFFF`) cards and `surface-container-low` (`#F2F1ED`) secondary panels bounded by `1px` `outline-variant` (`#E3E2DF`) or `antique-gold` (`#C6A15B`) hairline rules.

## Shapes

Architectural precision calls for **Restrained Sharp-to-Subtle Corners**. Cards, inputs, and buttons use subtle `2px`–`4px` radii, echoing legal stationery and carved stone lintels rather than pill-shaped consumer apps.

```yaml
rounded:
  none: 0px
  sm: 2px
  DEFAULT: 4px
  md: 6px
  lg: 8px
  full: 9999px
```

## Motion & Micro-interaction

Motion is quiet, deliberate, and strictly functional. Interactive states (link underlines, button fills, card border highlights) transition opacity or color smoothly within `180ms`. Nothing bounces, pulses, or loops. All transitions respect `prefers-reduced-motion`.

```yaml
motion:
  state-change:
    duration: 180ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 280ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Tone**: Dignified, factual, informational, and professionally restrained.
- **Placeholders**: All unverified personal details—Advocate's name (`[Advocate Full Name]`), Bar Council enrolment number (`[R/XXXX/YYYY]`), chambers address, phone, and email—must appear as clearly identifiable placeholders. Never invent awards, case outcomes, client testimonials, or promotional rankings.
- **Practice Areas**: Presented strictly as editable informational categories (`Civil Law`, `Criminal Law`, `Constitutional Law`, `Property Disputes`, `Corporate & Commercial Law`, `Family Law`, `Writ Petitions & Legal Matters`) without implying unverified specialization.
- **Button & Action Labels**: Clear, formal verb phrases (`Schedule a Consultation`, `Send Chambers Enquiry`, `Read Full Note`, `Explore Practice Areas`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
