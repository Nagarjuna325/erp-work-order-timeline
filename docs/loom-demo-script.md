# Loom Demo Script (5-10 min)

## 1. Intro (30s)
- Show app landing page.
- Mention goal: manufacturing work-order timeline with Day/Week/Month planning.

## 2. Timeline views (1-2 min)
- Switch Timescale: Day -> Week -> Month.
- Show header labels update and bar scaling behavior.
- Click **Today** to recenter.

## 3. Create flow (1-2 min)
- Click an empty timeline row area.
- Show slide-out **Work Order Details** panel.
- Confirm prefilled dates (start from clicked date, end +7 days).
- Fill name/status and click **Create**.
- Show new bar rendered in selected work center.

## 4. Edit/Delete flow (1-2 min)
- Open a bar’s 3-dot menu.
- Click **Edit**, change fields, click **Save**.
- Reopen menu and click **Delete**.

## 5. Overlap validation (1 min)
- Try creating/editing a work order that overlaps an existing one on same work center.
- Show validation error and blocked save.

## 6. Layout/interaction details (1 min)
- Show fixed work-center column with horizontally scrollable timeline.
- Show current-day vertical indicator.
- Show row hover highlight sync between left and right sections.

## 7. Code walkthrough (1-2 min)
- `timeline.component.ts`: date columns, layout mapping, interaction handlers.
- `data.service.ts`: CRUD + overlap validation + localStorage persistence.
- `work-order-panel.component.ts`: reactive form and date validation.

## Demo Checklist
- [ ] Day/Week/Month switching shown
- [ ] Create shown
- [ ] Edit shown
- [ ] Delete shown
- [ ] Overlap error shown
- [ ] Current day line shown
- [ ] Fixed left panel + horizontal timeline scroll shown
- [ ] Code structure explained
