export type IsoDateString = string;

export type WorkOrderStatus = 'open' | 'in-progress' | 'complete' | 'blocked';
export type Timescale = 'hour' | 'day' | 'week' | 'month';

export interface BaseDocument<TType extends string, TData> {
  docId: string;
  docType: TType;
  data: TData;
}

export interface WorkCenterData {
  name: string;
}

export interface WorkOrderData {
  name: string;
  workCenterId: string;
  status: WorkOrderStatus;
  startDate: IsoDateString;
  endDate: IsoDateString;
}

export type WorkCenterDocument = BaseDocument<'workCenter', WorkCenterData>;
export type WorkOrderDocument = BaseDocument<'workOrder', WorkOrderData>;

export interface WorkOrderUpsertInput {
  name: string;
  workCenterId: string;
  status: WorkOrderStatus;
  startDate: IsoDateString;
  endDate: IsoDateString;
}

export interface WorkOrderValidationResult {
  valid: boolean;
  error?: string;
  overlappingOrderId?: string;
}

export interface WorkOrderMutationResult {
  success: boolean;
  error?: string;
  workOrder?: WorkOrderDocument;
}
