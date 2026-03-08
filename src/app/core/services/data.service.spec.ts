import { TimelineDataService } from './data.service';

describe('TimelineDataService', () => {
  const storageKey = 'erp-timeline-work-orders-v1';

  const createInput = {
    name: 'Non Overlap Test',
    workCenterId: 'wc-2',
    status: 'open' as const,
    startDate: '2026-03-15',
    endDate: '2026-03-20',
  };

  beforeEach(() => {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(storageKey);
    }
  });

  it('rejects overlapping work orders on the same work center', () => {
    const service = new TimelineDataService();

    const result = service.createWorkOrder({
      name: 'Overlap Test',
      workCenterId: 'wc-3',
      status: 'open',
      startDate: '2025-11-20',
      endDate: '2025-12-01',
    });

    expect(result.success).toBeFalsy();
    expect(result.error).toContain('overlap');
  });

  it('allows non-overlapping work orders on the same work center', () => {
    const service = new TimelineDataService();

    const result = service.createWorkOrder(createInput);

    expect(result.success).toBeTruthy();
    expect(result.workOrder?.data.name).toBe('Non Overlap Test');
  });

  it('rejects when end date is before start date', () => {
    const service = new TimelineDataService();

    const result = service.createWorkOrder({
      name: 'Invalid Date Range',
      workCenterId: 'wc-1',
      status: 'open',
      startDate: '2026-03-20',
      endDate: '2026-03-19',
    });

    expect(result.success).toBeFalsy();
    expect(result.error).toContain('End date');
  });

  it('allows update for an order without self-overlap false positive', () => {
    const service = new TimelineDataService();
    const existing = service.getWorkOrdersSnapshot().find((order) => order.docId === 'wo-3');
    expect(existing).toBeTruthy();

    const result = service.updateWorkOrder('wo-3', {
      name: 'Konsulting Inc Updated',
      workCenterId: 'wc-3',
      status: 'in-progress',
      startDate: '2025-09-01',
      endDate: '2025-11-15',
    });

    expect(result.success).toBeTruthy();
    expect(result.workOrder?.data.name).toBe('Konsulting Inc Updated');
  });
});
