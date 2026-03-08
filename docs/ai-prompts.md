# AI Prompt Log

## Prompt 1: Architecture and phases
Asked AI to propose a phased implementation plan with reusable components and consistent naming.

Decision taken:
- Feature-first structure under `features/timeline`
- Shared reusable controls under `shared/components`
- Keep business validation in `core/services/data.service.ts`

## Prompt 2: Timeline date math
Asked for stable date-range calculations for Day/Week/Month zoom.

Decision taken:
- Use UTC-normalized date operations to avoid timezone drift
- Compute `leftPercent` and `widthPercent` from inclusive day ranges

## Prompt 3: Overlap validation
Asked for overlap-safe create/edit logic.

Decision taken:
- Inclusive range intersection check:
  - overlap when `targetStart <= existingEnd && targetEnd >= existingStart`
- Exclude current document id during edit validation

## Prompt 4: UI parity fixes
Asked for fixes to row hover sync, action menu layering, and timeline interaction polish.

Decision taken:
- Synchronize hover state between work-center column and timeline rows
- Raise bar stacking when actions menu is open
- Keep horizontal navigation in timeline area (wheel and drag)
