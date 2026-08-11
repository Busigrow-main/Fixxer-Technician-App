---
name: Fixxer Service Core
colors:
  surface: '#faf8ff'
  surface-dim: '#d9d9e4'
  surface-bright: '#faf8ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f3f3fd'
  surface-container: '#ededf8'
  surface-container-high: '#e7e7f2'
  surface-container-highest: '#e1e2ec'
  on-surface: '#191b23'
  on-surface-variant: '#434654'
  inverse-surface: '#2e3038'
  inverse-on-surface: '#f0f0fb'
  outline: '#737685'
  outline-variant: '#c3c6d6'
  surface-tint: '#0c56d0'
  primary: '#003d9b'
  on-primary: '#ffffff'
  primary-container: '#0052cc'
  on-primary-container: '#c4d2ff'
  inverse-primary: '#b2c5ff'
  secondary: '#994700'
  on-secondary: '#ffffff'
  secondary-container: '#fb7800'
  on-secondary-container: '#592600'
  tertiary: '#7b2600'
  on-tertiary: '#ffffff'
  tertiary-container: '#a33500'
  on-tertiary-container: '#ffc6b2'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#dae2ff'
  primary-fixed-dim: '#b2c5ff'
  on-primary-fixed: '#001848'
  on-primary-fixed-variant: '#0040a2'
  secondary-fixed: '#ffdbc8'
  secondary-fixed-dim: '#ffb68b'
  on-secondary-fixed: '#321200'
  on-secondary-fixed-variant: '#753400'
  tertiary-fixed: '#ffdbcf'
  tertiary-fixed-dim: '#ffb59b'
  on-tertiary-fixed: '#380d00'
  on-tertiary-fixed-variant: '#812800'
  background: '#faf8ff'
  on-background: '#191b23'
  surface-variant: '#e1e2ec'
typography:
  headline-lg:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
  headline-md:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 26px
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  label-bold:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '700'
    lineHeight: 20px
    letterSpacing: 0.5px
  status-pill:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '800'
    lineHeight: 16px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  unit: 8px
  touch-target-min: 56px
  gutter: 16px
  margin-mobile: 20px
  stack-gap: 12px
---

## Brand & Style
The design system is engineered for high-utility field service environments where speed, clarity, and reliability are paramount. The brand personality is "The Expert Next Door"—authoritative yet accessible. 

The aesthetic blends **Modern Corporate** reliability with **Tactile** functional elements. It prioritizes "tappability" and glanceable information architecture to support technicians working in various lighting conditions and physical constraints. The visual language uses high-contrast boundaries and clear signposting to ensure the UI never slows down the service delivery process.

## Colors
The palette is rooted in "Safety Blue" to establish institutional trust. "Service Orange" is reserved for critical calls-to-action and urgent notifications.

- **Primary (Safety Blue):** Used for navigation, primary branding, and standard "In-Progress" states.
- **Secondary (Service Orange):** Used for high-visibility alerts or primary action buttons when time-sensitivity is involved.
- **AMC/Warranty (Amber):** A dedicated status color (#FFB800) used specifically to theme jobs with non-standard pricing logic. When an AMC job is active, the card border or a prominent header badge adopts this color to prevent billing errors.
- **Neutral:** A deep navy-grey is used for text to ensure maximum contrast against white backgrounds, surpassing standard accessibility requirements.

## Typography
The design system utilizes **Inter** for its exceptional legibility and neutral, systematic tone. To accommodate technicians in the field, the scale is shifted larger than standard consumer apps.

- **Scale:** Minimum body text is 16px to ensure readability at arm's length or in vibrating environments (e.g., in a van).
- **Hierarchy:** Heavy font weights (600+) are used for data points like Job IDs, Customer Names, and Addresses.
- **Labels:** Small labels use increased letter spacing and uppercase styling to distinguish metadata from user-generated content.

## Layout & Spacing
This is a **mobile-first, fluid-width** system. Layouts rely on a single-column stack for job details to minimize cognitive load.

- **Touch Targets:** All interactive elements (buttons, inputs, toggles) must maintain a minimum height of 56px to accommodate gloved hands or rapid movement.
- **Rhythm:** An 8px linear scale is used. Components are separated by 12px (stack-gap) to maintain distinct visual groups.
- **Safe Zones:** A 20px horizontal margin is enforced on all mobile screens to prevent accidental taps near the bezel.

## Elevation & Depth
The design system uses **Tonal Layers** and **Low-Contrast Outlines** rather than heavy shadows to maintain a clean, "digital tool" feel.

- **Level 0 (Surface):** The main background uses a very light grey (#F4F5F7) to reduce glare.
- **Level 1 (Cards):** Job cards use a white background with a 1px solid border (#DFE1E6). 
- **Level 2 (Active/AMC):** Active jobs or AMC alerts use a thicker 2px colored border (Safety Blue or Amber) to "pop" from the list without needing heavy drop shadows.
- **Interactive:** Buttons use a subtle 2px bottom-offset "press" effect to provide tactile feedback upon tapping.

## Shapes
The shape language is **Rounded (0.5rem / 8px)**. This radius is applied to cards, input fields, and buttons to create a friendly, modern feel that still looks organized and "locked-in." 

Status chips and badges use a **Full Pill (999px)** radius to differentiate them from interactive buttons.

## Components
### Buttons
- **Primary:** Safety Blue background, white text, 56px height.
- **Urgent/Action:** Service Orange background for "Start Job" or "Emergency" states.
- **Stateful:** Buttons transition to a "Disabled" grey when a mandatory field (like a photo upload) is missing.

### Job Cards
- **Structure:** Customer name (Headline-MD) at top-left, Job ID (Label-Bold) at top-right.
- **Status Chip:** Top-right placement, using the high-contrast status palette.
- **AMC/Warranty Indicator:** A full-width Amber header bar or a thick Amber left-border (4px) to immediately signal the specific pricing logic.

### Inputs & Forms
- **High-Contrast:** Input borders must be dark (#7A869A) to be visible in bright sunlight.
- **Inline Labels:** Labels always remain visible above the field (no floating labels that disappear) to ensure the technician knows what they are filling out at all times.

### Status Chips
- **Completed:** Green background (#E3FCEF) with Dark Green text (#1D8127).
- **AMC/Warranty:** Amber background (#FFF0B3) with Dark Brown/Gold text.
- **In-Progress:** Blue background (#DEEBFF) with Safety Blue text.