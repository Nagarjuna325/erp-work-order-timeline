# Work Order Schedule Timeline (Angular)

Interactive manufacturing timeline for planning and editing work orders across work centers.

## Stack

- Angular (standalone components)
- TypeScript (strict)
- SCSS
- Reactive Forms
- `@ng-select/ng-select` (timescale/status selects)
- `@ng-bootstrap/ng-bootstrap` (`ngbDatepicker`)

## Run Locally

1. Install dependencies:

```bash
npm install
```

2. Start dev server:

```bash
ng serve
```

3. Open:

`http://localhost:4200`

## Build and Test

Build:

```bash
ng build
```

Unit tests:

```bash
ng test
```

## Architecture Overview

Feature-first structure with reusable shared UI pieces:

- `src/app/features/timeline`
  - timeline orchestration, date math, interactions
  - reusable feature components:
    - `timeline-header`
    - `work-center-column`
    - `work-order-bar`
    - `work-order-panel`
- `src/app/shared/components`
  - generic shared components:
    - `timescale-select`
    - `status-badge`
    - `order-actions-menu`
- `src/app/core/services/data.service.ts`
  - sample data, validation, overlap detection, CRUD
  - localStorage persistence
- `src/app/core/models/timeline.model.ts`
  - shared data contracts and typing

## Data Model

All documents follow:

```ts
{
  docId: string;
  docType: string;
  data: object;
}
```

Implemented:

- `WorkCenterDocument`
- `WorkOrderDocument`
- `WorkOrderStatus = 'open' | 'in-progress' | 'complete' | 'blocked'`

## Timeline and Access Logic

- Day/Week/Month zoom implemented with dynamic timeline column generation.
- Work-order bar positioning is calculated from date range and visible window.
- Current day indicator and current month pill are computed from UTC-normalized dates.
- Fixed left work-center panel + horizontally scrollable timeline area.

## Validation Rules

Implemented in `TimelineDataService`:

- Required name
- Valid work center and status
- Valid start/end ISO dates
- `endDate >= startDate`
- No overlap on same work center (inclusive range intersection)

## Implemented Features Checklist

- Timeline grid with Day/Week/Month
- Work-order bars with status badges
- 3-dot actions menu (Edit/Delete)
- Create/Edit slide-out panel
- Click empty row to prefill create date
- Overlap prevention on create/edit
- Delete flow
- Current day indicator
- Row hover highlighting
- Local storage persistence (bonus)
- Today button (bonus)
- Drag + wheel horizontal navigation polish

## Known Tradeoffs / Future Improvements

- Pixel-perfect tuning can still be refined by comparing every spacing token with Sketch inspect.
- Additional automated component tests can be added for interaction-heavy UI flows.
- Accessibility can be expanded (full keyboard nav for all timeline actions).

## AI Prompts

Prompts and decision logs are captured in:

- `docs/ai-prompts.md`

## Loom Demo Guide

Demo script and checklist:

- `docs/loom-demo-script.md`
