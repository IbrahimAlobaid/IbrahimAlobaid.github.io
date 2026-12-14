---
name: Ibrahim Alobaid · IA 01
description: A bilingual engineering portfolio with a grayscale portrait and technical drawings on dotted paper.
colors:
  paper: "#fafbf9"
  ink: "#172028"
  signal: "#ff4628"
  slate: "#465967"
  steel: "#a4b0b6"
  mist: "#e2e7e9"
  line: "#ced6d9"
  plate: "#edf1f2"
  chip: "#ebeff0"
typography:
  display:
    fontFamily: 'Plex, "Plex Arabic", sans-serif'
    fontSize: "clamp(48px,5.95vw,86px)"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-.04em"
  display-ar:
    fontFamily: 'Plex, "Plex Arabic", sans-serif'
    fontSize: "clamp(56px,6.55vw,96px)"
    fontWeight: 700
    lineHeight: 1.24
    letterSpacing: "0"
  headline:
    fontSize: "clamp(2rem,3.25vw,3rem)"
    fontWeight: 700
    lineHeight: 1.18
    letterSpacing: "-.035em"
  title:
    fontSize: "clamp(1.24rem,1.65vw,1.52rem)"
    fontWeight: 600
  body:
    fontFamily: 'Plex, "Plex Arabic", sans-serif'
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontSize: ".9rem"
    fontWeight: 600
rounded:
  chip: "5px"
  button: "7px"
  plate: "12px"
  circle: "50%"
spacing:
  gutter: "clamp(22px, 6.9vw, 112px)"
  section: "clamp(54px,5.5vw,88px)"
  project-gap: "clamp(18px,2vw,30px)"
components:
  button-solid:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.button}"
    padding: "10px 23px"
  button-solid-hover:
    backgroundColor: "{colors.signal}"
    textColor: "{colors.ink}"
  hero-action:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.button}"
    padding: "10px"
  button-ghost:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.button}"
    padding: "10px 23px"
  navigation:
    backgroundColor: "{colors.paper}"
    height: "86px"
  project-control:
    rounded: "{rounded.circle}"
    size: "44px"
  project-plate:
    backgroundColor: "{colors.plate}"
    rounded: "{rounded.plate}"
  tech-chip:
    backgroundColor: "{colors.chip}"
    textColor: "{colors.slate}"
    rounded: "{rounded.chip}"
    padding: "4px 9px"
  question-input:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.chip}"
    padding: "0.55rem 0.8rem"
---
# Design System: Ibrahim Alobaid · IA 01

## Overview
**Creative North Star: "IA 01 on paper"**

Ibrahim’s portrait sits on the same dotted paper as his project diagrams. Fine construction lines and an orange orbit frame the photograph.

Readers and employers get equal priority. The introduction pairs a direct route to the articles with a direct route to the projects in both languages.

**Key Characteristics**
- A fixed grayscale portrait inside a moving orbit
- English and Arabic signatures drawn together
- Technical drawings above short project descriptions

## Colors
Signal orange marks the orbit, heading punctuation, focus rings and selected links. Ink and paper swap roles in the writing and contact sections.

Slate carries secondary copy on paper. Steel draws the grid and control borders. Mist softens contact text on ink. On dark sections, muted text becomes #bdc9cf and rules become #394854.

## Typography
IBM Plex Sans and IBM Plex Sans Arabic share the page. The name is the largest type, followed by section headings and semibold project titles. Dates use tabular figures.

Arabic headings use zero tracking and 1.42 line height except for the name. At mobile widths the name scales from 34 to 68px in English and 40 to 72px in Arabic.

## Layout
Center content within 1240px. The introduction takes 53% of the opening spread and the portrait takes 47%. Mirror the columns for Arabic. Keep the drawing and photograph in their original orientation.

At 1100px the gutters narrow to 5vw. At 970px the navigation folds into a menu and three project columns become two. At 760px the portrait moves below the centered introduction, sections use 42px vertical padding and the project strip shows part of the next diagram.

## Elevation & Depth
Use thin rules and changes in paper tone to separate sections. The drawing sits behind the portrait. Project surfaces have no shadows.

## Shapes
Circles frame the photo and project arrows. A small orange square punctuates the name and section headings. Project diagrams sit in rounded frames with a 1.88 aspect ratio and a 15px dot grid.

## Components
- **Navigation** keeps the bilingual signature, language switch and contact action visible. A 2px orange rule marks the current or hovered link.
- **Paired actions** use two equal columns in both languages. Both buttons have an ink fill and a minimum height of 52px on desktop. Each turns orange on hover or keyboard focus. Keyboard focus uses a 3px orange outline with a 4px offset.
- **Projects** use horizontal scroll snapping. Boundary arrows fade to 40% opacity. Open the ruled disclosure for implementation details and compact technology labels.
- **Writing** pairs a featured article with a numbered list. Hovering underlines the title in orange.
- **Questions** use native disclosures. The plus rotates 45 degrees when open. The assistant text field has a thin border and compact corners.

## Do's and Don'ts
### Do:
- **Do** preserve the supplied bilingual signature paths in the header and footer.
- **Do** respect reduced motion by disabling animations, transitions and smooth scrolling.

### Don't:
- **Don't** stretch, mirror or animate the original 864 × 864 grayscale portrait. Keep movement in the surrounding drawing.
- **Don't** apply Latin letter spacing to Arabic headings.
