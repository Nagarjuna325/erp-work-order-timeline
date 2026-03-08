import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import {
  WorkCenterDocument,
  WorkOrderDocument,
  WorkOrderMutationResult,
  WorkOrderStatus,
  WorkOrderUpsertInput,
  WorkOrderValidationResult,
} from '../models/timeline.model';

@Injectable({
  providedIn: 'root'
})
export class TimelineDataService {
  private readonly workOrdersStorageKey = 'erp-timeline-work-orders-v1';
  private readonly validStatuses: WorkOrderStatus[] = ['open', 'in-progress', 'complete', 'blocked'];

  private readonly initialWorkCenters: WorkCenterDocument[] = [
    { docId: 'wc-1', docType: 'workCenter', data: { name: 'Extrusion Line A' } },
    { docId: 'wc-2', docType: 'workCenter', data: { name: 'CNC Machine 1' } },
    { docId: 'wc-3', docType: 'workCenter', data: { name: 'Assembly Station' } },
    { docId: 'wc-4', docType: 'workCenter', data: { name: 'Quality Control' } },
    { docId: 'wc-5', docType: 'workCenter', data: { name: 'Packaging Line' } },
  ];

  private readonly initialWorkOrders: WorkOrderDocument[] = [
    {
      docId: 'wo-1',
      docType: 'workOrder',
      data: {
        name: 'Concentrix Ltd',
        workCenterId: 'wc-1',
        status: 'complete',
        startDate: '2025-08-05',
        endDate: '2025-10-10',
      },
    },
    {
      docId: 'wo-2',
      docType: 'workOrder',
      data: {
        name: 'Rodriques Electrics',
        workCenterId: 'wc-2',
        status: 'in-progress',
        startDate: '2025-09-05',
        endDate: '2025-10-18',
      },
    },
    {
      docId: 'wo-3',
      docType: 'workOrder',
      data: {
        name: 'Konsulting Inc',
        workCenterId: 'wc-3',
        status: 'in-progress',
        startDate: '2025-09-01',
        endDate: '2025-11-15',
      },
    },
    {
      docId: 'wo-4',
      docType: 'workOrder',
      data: {
        name: 'Compleks Systems',
        workCenterId: 'wc-3',
        status: 'in-progress',
        startDate: '2025-11-16',
        endDate: '2026-02-20',
      },
    },
    {
      docId: 'wo-5',
      docType: 'workOrder',
      data: {
        name: 'McMarrow Distribution',
        workCenterId: 'wc-4',
        status: 'blocked',
        startDate: '2025-09-15',
        endDate: '2026-01-31',
      },
    },
    {
      docId: 'wo-6',
      docType: 'workOrder',
      data: {
        name: 'Spartan Distribution',
        workCenterId: 'wc-5',
        status: 'open',
        startDate: '2025-10-01',
        endDate: '2025-12-05',
      },
    },
    {
      docId: 'wo-7',
      docType: 'workOrder',
      data: {
        name: 'McMarrow Plastics',
        workCenterId: 'wc-3',
        status: 'complete',
        startDate: '2026-02-21',
        endDate: '2026-03-10',
      },
    },
    {
      docId: 'wo-8',
      docType: 'workOrder',
      data: {
        name: 'Acme Rework Batch',
        workCenterId: 'wc-1',
        status: 'open',
        startDate: '2025-10-15',
        endDate: '2025-11-02',
      },
    },
    {
      docId: 'wo-9',
      docType: 'workOrder',
      data: {
        name: 'Final Pack Audit',
        workCenterId: 'wc-5',
        status: 'blocked',
        startDate: '2026-01-10',
        endDate: '2026-01-25',
      },
    },
  ];

  private readonly workCentersSubject = new BehaviorSubject<WorkCenterDocument[]>(this.initialWorkCenters);
  private readonly workOrdersSubject = new BehaviorSubject<WorkOrderDocument[]>(
    this.loadPersistedWorkOrders()
  );

  constructor() {
    this.workOrdersSubject.subscribe((workOrders) => {
      this.persistWorkOrders(workOrders);
    });
  }

  getWorkCenters(): Observable<WorkCenterDocument[]> {
    return this.workCentersSubject.asObservable();
  }

  getWorkOrders(): Observable<WorkOrderDocument[]> {
    return this.workOrdersSubject.asObservable();
  }

  getWorkCentersSnapshot(): WorkCenterDocument[] {
    return this.workCentersSubject.getValue();
  }

  getWorkOrdersSnapshot(): WorkOrderDocument[] {
    return this.workOrdersSubject.getValue();
  }

  createWorkOrder(input: WorkOrderUpsertInput): WorkOrderMutationResult {
    const validation = this.validateWorkOrderInput(input);
    if (!validation.valid) {
      return { success: false, error: validation.error };
    }

    const next: WorkOrderDocument = {
      docId: this.generateDocId('wo'),
      docType: 'workOrder',
      data: {
        ...input,
        name: input.name.trim(),
        startDate: this.normalizeDate(input.startDate),
        endDate: this.normalizeDate(input.endDate),
      },
    };

    this.workOrdersSubject.next([...this.workOrdersSubject.getValue(), next]);
    return { success: true, workOrder: next };
  }

  updateWorkOrder(docId: string, input: WorkOrderUpsertInput): WorkOrderMutationResult {
    const existing = this.workOrdersSubject.getValue().find((order) => order.docId === docId);
    if (!existing) {
      return { success: false, error: 'Work order not found.' };
    }

    const validation = this.validateWorkOrderInput(input, docId);
    if (!validation.valid) {
      return { success: false, error: validation.error };
    }

    const updated: WorkOrderDocument = {
      ...existing,
      data: {
        ...input,
        name: input.name.trim(),
        startDate: this.normalizeDate(input.startDate),
        endDate: this.normalizeDate(input.endDate),
      },
    };

    const next = this.workOrdersSubject.getValue().map((order) =>
      order.docId === docId ? updated : order
    );
    this.workOrdersSubject.next(next);

    return { success: true, workOrder: updated };
  }

  deleteWorkOrder(docId: string): boolean {
    const current = this.workOrdersSubject.getValue();
    const next = current.filter((order) => order.docId !== docId);

    if (next.length === current.length) {
      return false;
    }

    this.workOrdersSubject.next(next);
    return true;
  }

  validateWorkOrderInput(
    input: WorkOrderUpsertInput,
    excludeDocId?: string
  ): WorkOrderValidationResult {
    const name = input.name.trim();
    if (!name) {
      return { valid: false, error: 'Work order name is required.' };
    }

    const workCenterExists = this.workCentersSubject
      .getValue()
      .some((center) => center.docId === input.workCenterId);

    if (!workCenterExists) {
      return { valid: false, error: 'Selected work center does not exist.' };
    }

    if (!this.validStatuses.includes(input.status)) {
      return { valid: false, error: 'Invalid work order status.' };
    }

    const startDayMs = this.toDayStartMs(input.startDate);
    const endDayMs = this.toDayEndMs(input.endDate);

    if (startDayMs === null || endDayMs === null) {
      return { valid: false, error: 'Start and End dates must be valid dates.' };
    }

    if (endDayMs < startDayMs) {
      return { valid: false, error: 'End date must be on or after Start date.' };
    }

    const overlappingOrder = this.findOverlappingOrder(
      input.workCenterId,
      this.normalizeDate(input.startDate),
      this.normalizeDate(input.endDate),
      excludeDocId
    );

    if (overlappingOrder) {
      return {
        valid: false,
        error: 'Work order dates overlap with an existing order on this work center.',
        overlappingOrderId: overlappingOrder.docId,
      };
    }

    return { valid: true };
  }

  findOverlappingOrder(
    workCenterId: string,
    startDate: string,
    endDate: string,
    excludeDocId?: string
  ): WorkOrderDocument | null {
    const targetStart = this.toDayStartMs(startDate);
    const targetEnd = this.toDayEndMs(endDate);

    if (targetStart === null || targetEnd === null) {
      return null;
    }

    return (
      this.workOrdersSubject.getValue().find((order) => {
        if (order.data.workCenterId !== workCenterId) {
          return false;
        }

        if (excludeDocId && order.docId === excludeDocId) {
          return false;
        }

        const existingStart = this.toDayStartMs(order.data.startDate);
        const existingEnd = this.toDayEndMs(order.data.endDate);

        if (existingStart === null || existingEnd === null) {
          return false;
        }

        // Inclusive overlap check: [A_start, A_end] intersects [B_start, B_end]
        return targetStart <= existingEnd && targetEnd >= existingStart;
      }) ?? null
    );
  }

  private normalizeDate(date: string): string {
    const parts = this.parseIsoDate(date);
    if (!parts) {
      return date;
    }

    return `${parts.year}-${parts.month.toString().padStart(2, '0')}-${parts.day
      .toString()
      .padStart(2, '0')}`;
  }

  private toDayStartMs(date: string): number | null {
    const parts = this.parseIsoDate(date);
    if (!parts) {
      return null;
    }

    return Date.UTC(parts.year, parts.month - 1, parts.day, 0, 0, 0, 0);
  }

  private toDayEndMs(date: string): number | null {
    const parts = this.parseIsoDate(date);
    if (!parts) {
      return null;
    }

    return Date.UTC(parts.year, parts.month - 1, parts.day, 23, 59, 59, 999);
  }

  private parseIsoDate(date: string): { year: number; month: number; day: number } | null {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date.trim());
    if (!match) {
      return null;
    }

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);

    if (month < 1 || month > 12) {
      return null;
    }

    const maxDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
    if (day < 1 || day > maxDay) {
      return null;
    }

    return { year, month, day };
  }

  private generateDocId(prefix: string): string {
    return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  }

  private loadPersistedWorkOrders(): WorkOrderDocument[] {
    if (typeof localStorage === 'undefined') {
      return this.initialWorkOrders;
    }

    const rawValue = localStorage.getItem(this.workOrdersStorageKey);
    if (!rawValue) {
      return this.initialWorkOrders;
    }

    try {
      const parsed = JSON.parse(rawValue);
      if (!Array.isArray(parsed)) {
        return this.initialWorkOrders;
      }

      const sanitized = parsed.filter((item) => this.isWorkOrderDocument(item));
      if (parsed.length === 0) {
        return [];
      }

      return sanitized.length > 0 ? sanitized : this.initialWorkOrders;
    } catch {
      return this.initialWorkOrders;
    }
  }

  private persistWorkOrders(workOrders: WorkOrderDocument[]): void {
    if (typeof localStorage === 'undefined') {
      return;
    }

    localStorage.setItem(this.workOrdersStorageKey, JSON.stringify(workOrders));
  }

  private isWorkOrderDocument(value: unknown): value is WorkOrderDocument {
    if (!value || typeof value !== 'object') {
      return false;
    }

    const record = value as Partial<WorkOrderDocument>;
    const data = record.data as Partial<WorkOrderDocument['data']> | undefined;

    return (
      typeof record.docId === 'string' &&
      record.docType === 'workOrder' &&
      !!data &&
      typeof data.name === 'string' &&
      typeof data.workCenterId === 'string' &&
      typeof data.startDate === 'string' &&
      typeof data.endDate === 'string' &&
      this.validStatuses.includes(data.status as WorkOrderStatus)
    );
  }
}
