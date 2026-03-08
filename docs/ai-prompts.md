# AI Prompt Log

This file captures the key AI prompts I used during implementation and debugging.
I kept the prompts close to my original questions, but rewrote them in clear professional English.

## Prompt 1: Project architecture and phased plan
**Prompt used:**  
"Please provide a phase-by-phase implementation plan. Use small reusable UI components, consistent naming, and clean separation of concerns."

**Outcome:**  
- Feature-first structure under `features/timeline`  
- Shared reusable controls under `shared/components`  
- Business rules and overlap validation in `core/services/data.service.ts`

## Prompt 2: Timeline date calculations
**Prompt used:**  
"How should I calculate timeline bar position and width for Day, Week, and Month views without date drift issues?"

**Outcome:**  
- UTC-based date normalization for stable calculations  
- `leftPercent` and `widthPercent` computed from inclusive date ranges

## Prompt 3: Overlap detection logic
**Prompt used:**  
"Give me a reliable overlap validation rule for create and edit operations in the same work center."

**Outcome:**  
- Inclusive intersection rule:  
  - overlap when `targetStart <= existingEnd && targetEnd >= existingStart`  
- Excluded the current order id during edit validation

## Prompt 4: Sidebar panel behavior
**Prompt used:**  
"When the side panel is open, first outside click should close only the datepicker popup. Second outside click should close the panel. How do I implement this cleanly?"

**Outcome:**  
- Added popup-aware outside-click handling  
- Added one-shot ignore flag for backdrop click sequencing

## Prompt 5: Datepicker month/year selection
**Prompt used:**  
"I need explicit month and year selection in the datepicker. How can I implement it without changing the page layout?"

**Outcome:**  
- Added controlled calendar popup with Month and Year selects  
- Synced selected values with reactive form controls

## Prompt 6: Actions menu visibility and layering
**Prompt used:**  
"My Edit/Delete menu opens but appears hidden under other elements. How can I fix z-index and overflow correctly?"

**Outcome:**  
- Raised stacking order when menu is open  
- Ensured menu container can render outside clipped bar bounds

## Prompt 7: Timescale options and labels
**Prompt used:**  
"Add the Hour timescale option, and make Week headers look like real week labels instead of day-like labels."

**Outcome:**  
- Added `Hour` to timescale options  
- Updated weekly labels to `Wk <ISO week number>`

## Prompt 8: Status color consistency in panel
**Prompt used:**  
"In the side panel, selected status and dropdown options should use the same status colors as timeline badges. How do I apply this consistently?"

**Outcome:**  
- Reused `StatusBadgeComponent` inside ng-select templates  
- Matched selected value and option list styling

## Prompt 9: Pixel parity and visual polish
**Prompt used:**  
"Please help me tune shadows, spacing, row highlights, and separator lines to match the Sketch design more closely."

**Outcome:**  
- Adjusted panel edge shadow treatment  
- Refined grid/header/row visual details to align with reference

## Prompt 10: Interaction quality
**Prompt used:**  
"Improve timeline interaction so horizontal wheel and drag work naturally without breaking click actions."

**Outcome:**  
- Implemented horizontal wheel-to-scroll behavior  
- Added drag-to-pan with click suppression after drag
