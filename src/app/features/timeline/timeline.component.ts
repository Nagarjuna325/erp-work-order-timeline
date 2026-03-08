import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, ElementRef, HostListener, ViewChild } from '@angular/core';
import { BehaviorSubject, Observable, combineLatest, map, tap } from 'rxjs';
import {
  Timescale,
  WorkCenterDocument,
  WorkOrderDocument,
} from '../../core/models/timeline.model';
import { TimelineDataService } from '../../core/services/data.service';
import { TimescaleOption } from '../../shared/components/timescale-select/timescale-select.component';
import { TimelineHeaderComponent } from './components/timeline-header/timeline-header.component';
import {
  WorkOrderPanelComponent,
  WorkOrderPanelData,
  WorkOrderPanelMode,
  WorkOrderPanelSubmitPayload,
} from './components/work-order-panel/work-order-panel.component';
import { WorkCenterColumnComponent } from './components/work-center-column/work-center-column.component';
import { WorkOrderBarComponent } from './components/work-order-bar/work-order-bar.component';

interface TimelineColumn {
  key: string;
  label: string;
  startMs: number;
  endMs: number;
}

interface TimelineOrderView {
  order: WorkOrderDocument;
  leftPercent: number;
  widthPercent: number;
}

interface TimelineRowView {
  workCenter: WorkCenterDocument;
  orders: TimelineOrderView[];
}

interface TimelineViewModel {
  timescale: Timescale;
  columns: TimelineColumn[];
  rows: TimelineRowView[];
  timelineWidthPx: number;
  timelineRightPaddingPx: number;
  rangeStartMs: number;
  rangeEndMs: number;
  currentDayLeftPercent: number | null;
  currentMonthLeftPercent: number | null;
}

@Component({
  selector: 'app-timeline',
  standalone: true,
  imports: [
    CommonModule,
    TimelineHeaderComponent,
    WorkCenterColumnComponent,
    WorkOrderBarComponent,
    WorkOrderPanelComponent,
  ],
  templateUrl: './timeline.component.html',
  styleUrl: './timeline.component.scss',
})
export class TimelineComponent implements AfterViewInit {
  @ViewChild('timelineGridScroll') private timelineGridScroll?: ElementRef<HTMLDivElement>;

  readonly timescaleOptions: TimescaleOption[] = [
    { label: 'Hour', value: 'hour' },
    { label: 'Day', value: 'day' },
    { label: 'Week', value: 'week' },
    { label: 'Month', value: 'month' },
  ];

  selectedTimescale: Timescale = 'day';
  panelOpen = false;
  panelMode: WorkOrderPanelMode = 'create';
  panelInitialData: WorkOrderPanelData | null = null;
  panelErrorMessage: string | null = null;
  hoveredWorkCenterId: string | null = null;

  readonly workCenters$: Observable<WorkCenterDocument[]>;
  readonly viewModel$: Observable<TimelineViewModel>;

  private readonly selectedTimescaleSubject = new BehaviorSubject<Timescale>(this.selectedTimescale);
  private latestViewModel: TimelineViewModel | null = null;
  private lastAutoCenteredTimescale: Timescale | null = null;
  private isTimelinePanning = false;
  private panStartClientX = 0;
  private panStartScrollLeft = 0;
  private panMoved = false;
  private suppressNextRowClick = false;
  private panelWorkCenterId: string | null = null;
  private editingOrderId: string | null = null;

  constructor(private timelineDataService: TimelineDataService) {
    this.workCenters$ = this.timelineDataService.getWorkCenters();

    this.viewModel$ = combineLatest([
      this.timelineDataService.getWorkCenters(),
      this.timelineDataService.getWorkOrders(),
      this.selectedTimescaleSubject,
    ]).pipe(
      map(([workCenters, workOrders, timescale]) =>
        this.buildViewModel(workCenters, workOrders, timescale)
      ),
      tap((viewModel) => {
        this.latestViewModel = viewModel;
        this.scheduleCenterOnToday(viewModel);
      })
    );
  }

  ngAfterViewInit(): void {
    // Initial centering is driven by the view model stream (tap), after the view exists.
  }

  onTimescaleChange(next: Timescale): void {
    this.selectedTimescale = next;
    this.selectedTimescaleSubject.next(next);
  }

  onTimelineWheel(event: WheelEvent): void {
    const container = this.timelineGridScroll?.nativeElement;
    if (!container) {
      return;
    }

    // Keep scrolling scoped to timeline dates grid and convert wheel motion to horizontal motion.
    const delta =
      Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;

    if (delta === 0) {
      return;
    }

    event.preventDefault();
    container.scrollLeft += delta;
  }

  onTimelineMouseDown(event: MouseEvent): void {
    const container = this.timelineGridScroll?.nativeElement;
    if (!container || event.button !== 0) {
      return;
    }

    const target = event.target as HTMLElement | null;
    if (
      target?.closest(
        'button, input, textarea, select, a, .work-order-bar, .menu-panel, .ng-select-container'
      )
    ) {
      return;
    }

    this.isTimelinePanning = true;
    this.panMoved = false;
    this.panStartClientX = event.clientX;
    this.panStartScrollLeft = container.scrollLeft;
    container.classList.add('is-dragging');
    event.preventDefault();
  }

  @HostListener('document:mousemove', ['$event'])
  onDocumentMouseMove(event: MouseEvent): void {
    if (!this.isTimelinePanning) {
      return;
    }

    const container = this.timelineGridScroll?.nativeElement;
    if (!container) {
      return;
    }

    const deltaX = event.clientX - this.panStartClientX;
    if (Math.abs(deltaX) > 3) {
      this.panMoved = true;
    }

    container.scrollLeft = this.panStartScrollLeft - deltaX;
    event.preventDefault();
  }

  @HostListener('document:mouseup')
  onDocumentMouseUp(): void {
    if (!this.isTimelinePanning) {
      return;
    }

    const container = this.timelineGridScroll?.nativeElement;
    if (container) {
      container.classList.remove('is-dragging');
    }

    this.suppressNextRowClick = this.panMoved;
    this.isTimelinePanning = false;
  }

  onTodayRequested(): void {
    if (!this.latestViewModel) {
      return;
    }

    this.centerOnCurrentDay(this.latestViewModel);
  }

  onRowHoverChange(workCenterId: string | null): void {
    this.hoveredWorkCenterId = workCenterId;
  }

  isRowHovered(workCenterId: string): boolean {
    return this.hoveredWorkCenterId === workCenterId;
  }

  onTimelineRowClick(workCenterId: string, event: MouseEvent, viewModel: TimelineViewModel): void {
    if (this.suppressNextRowClick) {
      this.suppressNextRowClick = false;
      return;
    }

    const clickDate = this.resolveIsoDateFromPointer(event, viewModel);
    if (!clickDate) {
      return;
    }

    this.panelMode = 'create';
    this.panelOpen = true;
    this.panelWorkCenterId = workCenterId;
    this.editingOrderId = null;
    this.panelErrorMessage = null;
    this.panelInitialData = {
      name: '',
      status: 'open',
      startDate: clickDate,
      endDate: this.addDaysToIso(clickDate, 7),
    };
  }

  onEditOrder(docId: string): void {
    const order = this.timelineDataService.getWorkOrdersSnapshot().find((item) => item.docId === docId);
    if (!order) {
      return;
    }

    this.panelMode = 'edit';
    this.panelOpen = true;
    this.panelWorkCenterId = order.data.workCenterId;
    this.editingOrderId = docId;
    this.panelErrorMessage = null;
    this.panelInitialData = {
      name: order.data.name,
      status: order.data.status,
      startDate: order.data.startDate,
      endDate: order.data.endDate,
    };
  }

  onDeleteOrder(docId: string): void {
    this.timelineDataService.deleteWorkOrder(docId);

    if (this.editingOrderId === docId) {
      this.closePanel();
    }
  }

  onPanelCancel(): void {
    this.closePanel();
  }

  onPanelSubmit(payload: WorkOrderPanelSubmitPayload): void {
    if (!this.panelWorkCenterId) {
      this.panelErrorMessage = 'Work center context is missing.';
      return;
    }

    const input = {
      ...payload,
      workCenterId: this.panelWorkCenterId,
    };

    const result =
      this.panelMode === 'create'
        ? this.timelineDataService.createWorkOrder(input)
        : this.editingOrderId
        ? this.timelineDataService.updateWorkOrder(this.editingOrderId, input)
        : { success: false, error: 'Edit context is missing.' };

    if (!result.success) {
      this.panelErrorMessage = result.error ?? 'Failed to save work order.';
      return;
    }

    this.closePanel();
  }

  trackByColumn(_: number, column: TimelineColumn): string {
    return column.key;
  }

  trackByRow(_: number, row: TimelineRowView): string {
    return row.workCenter.docId;
  }

  trackByOrder(_: number, rowOrder: TimelineOrderView): string {
    return rowOrder.order.docId;
  }

  private closePanel(): void {
    this.panelOpen = false;
    this.panelMode = 'create';
    this.panelInitialData = null;
    this.panelErrorMessage = null;
    this.panelWorkCenterId = null;
    this.editingOrderId = null;
  }

  private buildViewModel(
    workCenters: WorkCenterDocument[],
    workOrders: WorkOrderDocument[],
    timescale: Timescale
  ): TimelineViewModel {
    const columns = this.generateColumns(timescale);
    const timelineWidthPx = columns.length * this.getColumnWidthPx(timescale);

    if (columns.length === 0) {
      return {
        timescale,
        columns,
        rows: [],
        timelineWidthPx,
        timelineRightPaddingPx: this.getTimelineRightPaddingPx(timescale),
        rangeStartMs: 0,
        rangeEndMs: 0,
        currentDayLeftPercent: null,
        currentMonthLeftPercent: null,
      };
    }

    const rangeStartMs = columns[0].startMs;
    const rangeEndMs = columns[columns.length - 1].endMs;

    const rows = workCenters.map((workCenter) => ({
      workCenter,
      orders: workOrders
        .filter((order) => order.data.workCenterId === workCenter.docId)
        .map((order) => this.computeOrderLayout(order, rangeStartMs, rangeEndMs))
        .filter((order): order is TimelineOrderView => order !== null),
    }));

    const currentDayLeftPercent = this.computeCurrentDayLeftPercent(rangeStartMs, rangeEndMs);
    const currentMonthLeftPercent =
      timescale === 'month' ? this.computeCurrentMonthLeftPercent(rangeStartMs, rangeEndMs) : null;

    return {
      timescale,
      columns,
      rows,
      timelineWidthPx,
      timelineRightPaddingPx: this.getTimelineRightPaddingPx(timescale),
      rangeStartMs,
      rangeEndMs,
      currentDayLeftPercent,
      currentMonthLeftPercent,
    };
  }

  private generateColumns(timescale: Timescale): TimelineColumn[] {
    const today = this.toUtcDate(new Date());

    if (timescale === 'hour') {
      const hourStart = new Date(
        Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate(), 0, 0, 0, 0)
      );
      return this.generateHourColumns(this.addUtcHours(hourStart, -24), 72);
    }

    if (timescale === 'day') {
      return this.generateDayColumns(this.addUtcDays(today, -14), 29);
    }

    if (timescale === 'week') {
      const weekStart = this.startOfUtcWeek(today);
      return this.generateWeekColumns(this.addUtcDays(weekStart, -56), 17);
    }

    const monthStart = this.startOfUtcMonth(today);
    return this.generateMonthColumns(this.addUtcMonths(monthStart, -6), 13);
  }

  private generateDayColumns(startDate: Date, count: number): TimelineColumn[] {
    return Array.from({ length: count }, (_, index) => {
      const dayDate = this.addUtcDays(startDate, index);
      const startMs = this.toDayStartMsFromDate(dayDate);
      const endMs = this.toDayEndMsFromDate(dayDate);

      return {
        key: this.formatIso(dayDate),
        label: this.formatDayLabel(dayDate),
        startMs,
        endMs,
      };
    });
  }

  private generateHourColumns(startHourDate: Date, count: number): TimelineColumn[] {
    return Array.from({ length: count }, (_, index) => {
      const hourStart = this.addUtcHours(startHourDate, index);
      const hourEnd = new Date(hourStart.getTime() + 60 * 60 * 1000 - 1);

      return {
        key: `${this.formatIso(hourStart)}-h${hourStart.getUTCHours()}`,
        label: this.formatHourLabel(hourStart),
        startMs: hourStart.getTime(),
        endMs: hourEnd.getTime(),
      };
    });
  }

  private generateWeekColumns(startWeekDate: Date, count: number): TimelineColumn[] {
    return Array.from({ length: count }, (_, index) => {
      const weekStart = this.addUtcDays(startWeekDate, index * 7);
      const weekEnd = this.addUtcDays(weekStart, 6);

      return {
        key: `${this.formatIso(weekStart)}-week`,
        label: `Wk ${this.getIsoWeekNumber(weekStart)}`,
        startMs: this.toDayStartMsFromDate(weekStart),
        endMs: this.toDayEndMsFromDate(weekEnd),
      };
    });
  }

  private generateMonthColumns(startMonthDate: Date, count: number): TimelineColumn[] {
    return Array.from({ length: count }, (_, index) => {
      const monthStart = this.addUtcMonths(startMonthDate, index);
      const monthEnd = this.endOfUtcMonth(monthStart);

      return {
        key: `${monthStart.getUTCFullYear()}-${monthStart.getUTCMonth() + 1}`,
        label: this.formatMonthLabel(monthStart),
        startMs: this.toDayStartMsFromDate(monthStart),
        endMs: this.toDayEndMsFromDate(monthEnd),
      };
    });
  }

  private getColumnWidthPx(timescale: Timescale): number {
    switch (timescale) {
      case 'hour':
        return 86;
      case 'day':
        return 96;
      case 'week':
        return 168;
      case 'month':
      default:
        return 140;
    }
  }

  private getTimelineRightPaddingPx(timescale: Timescale): number {
    return timescale === 'month' ? 113 : 0;
  }

  private computeOrderLayout(
    order: WorkOrderDocument,
    rangeStartMs: number,
    rangeEndMs: number
  ): TimelineOrderView | null {
    // We map full-day ISO dates to inclusive millisecond ranges so bar widths stay accurate
    // across all zoom levels and edge days render without truncation.
    const orderStartMs = this.toDayStartMs(order.data.startDate);
    const orderEndMs = this.toDayEndMs(order.data.endDate);

    if (orderStartMs === null || orderEndMs === null) {
      return null;
    }

    const visibleStart = Math.max(orderStartMs, rangeStartMs);
    const visibleEnd = Math.min(orderEndMs, rangeEndMs);

    if (visibleEnd < visibleStart) {
      return null;
    }

    const totalMs = rangeEndMs - rangeStartMs + 1;

    return {
      order,
      leftPercent: ((visibleStart - rangeStartMs) / totalMs) * 100,
      widthPercent: Math.max(((visibleEnd - visibleStart + 1) / totalMs) * 100, 2.5),
    };
  }

  private computeCurrentDayLeftPercent(rangeStartMs: number, rangeEndMs: number): number | null {
    const today = this.toUtcDate(new Date());
    const todayMidMs = Date.UTC(
      today.getUTCFullYear(),
      today.getUTCMonth(),
      today.getUTCDate(),
      12,
      0,
      0,
      0
    );

    if (todayMidMs < rangeStartMs || todayMidMs > rangeEndMs) {
      return null;
    }

    const totalMs = rangeEndMs - rangeStartMs + 1;
    return ((todayMidMs - rangeStartMs) / totalMs) * 100;
  }

  private computeCurrentMonthLeftPercent(rangeStartMs: number, rangeEndMs: number): number | null {
    const today = this.toUtcDate(new Date());
    const currentMonthStart = this.startOfUtcMonth(today);
    const currentMonthEnd = this.endOfUtcMonth(today);

    const monthMidMs =
      (this.toDayStartMsFromDate(currentMonthStart) + this.toDayEndMsFromDate(currentMonthEnd)) / 2;

    if (monthMidMs < rangeStartMs || monthMidMs > rangeEndMs) {
      return null;
    }

    const totalMs = rangeEndMs - rangeStartMs + 1;
    return ((monthMidMs - rangeStartMs) / totalMs) * 100;
  }

  private scheduleCenterOnToday(viewModel: TimelineViewModel): void {
    if (this.lastAutoCenteredTimescale === viewModel.timescale) {
      return;
    }

    this.lastAutoCenteredTimescale = viewModel.timescale;
    this.centerOnCurrentDay(viewModel);
  }

  private centerOnCurrentDay(viewModel: TimelineViewModel): void {
    const leftPercent = viewModel.currentDayLeftPercent;
    if (leftPercent === null) {
      return;
    }

    queueMicrotask(() => {
      const container = this.timelineGridScroll?.nativeElement;
      if (!container) {
        return;
      }

      const markerX = (leftPercent / 100) * viewModel.timelineWidthPx;
      const target = markerX - container.clientWidth / 2;
      const maxScroll = Math.max(0, viewModel.timelineWidthPx - container.clientWidth);
      container.scrollLeft = Math.min(Math.max(0, target), maxScroll);
    });
  }

  private resolveIsoDateFromPointer(event: MouseEvent, viewModel: TimelineViewModel): string | null {
    const scrollElement = this.timelineGridScroll?.nativeElement;
    if (!scrollElement) {
      return null;
    }

    const rect = scrollElement.getBoundingClientRect();
    const pointerX = event.clientX - rect.left;
    const contentX = scrollElement.scrollLeft + pointerX;
    const clampedX = Math.max(0, Math.min(viewModel.timelineWidthPx, contentX));

    const ratio = viewModel.timelineWidthPx === 0 ? 0 : clampedX / viewModel.timelineWidthPx;
    const targetMs = viewModel.rangeStartMs + ratio * (viewModel.rangeEndMs - viewModel.rangeStartMs);

    return this.isoFromUtcMs(targetMs);
  }

  private addDaysToIso(isoDate: string, days: number): string {
    const parsed = this.parseIsoDate(isoDate);
    if (!parsed) {
      return isoDate;
    }

    const base = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day));
    base.setUTCDate(base.getUTCDate() + days);

    return this.formatIso(base);
  }

  private isoFromUtcMs(ms: number): string {
    const date = new Date(ms);
    return this.formatIso(date);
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

  private toDayStartMsFromDate(date: Date): number {
    return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 0, 0, 0, 0);
  }

  private toDayEndMsFromDate(date: Date): number {
    return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 23, 59, 59, 999);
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

  private toUtcDate(date: Date): Date {
    return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  }

  private addUtcDays(date: Date, days: number): Date {
    const next = new Date(date.getTime());
    next.setUTCDate(next.getUTCDate() + days);
    return next;
  }

  private addUtcMonths(date: Date, months: number): Date {
    return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months, 1));
  }

  private addUtcHours(date: Date, hours: number): Date {
    return new Date(date.getTime() + hours * 60 * 60 * 1000);
  }

  private startOfUtcWeek(date: Date): Date {
    const day = date.getUTCDay();
    const mondayOffset = day === 0 ? -6 : 1 - day;
    return this.addUtcDays(date, mondayOffset);
  }

  private startOfUtcMonth(date: Date): Date {
    return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
  }

  private endOfUtcMonth(date: Date): Date {
    return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0));
  }

  private formatIso(date: Date): string {
    const year = date.getUTCFullYear();
    const month = `${date.getUTCMonth() + 1}`.padStart(2, '0');
    const day = `${date.getUTCDate()}`.padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private formatDayLabel(date: Date): string {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    }).format(date);
  }

  private formatWeekLabel(date: Date): string {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    }).format(date);
  }

  private formatHourLabel(date: Date): string {
    return new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      hour12: true,
      timeZone: 'UTC',
    }).format(date);
  }

  private formatMonthLabel(date: Date): string {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(date);
  }

  private getIsoWeekNumber(date: Date): number {
    const utcDate = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
    const dayNum = utcDate.getUTCDay() || 7;
    utcDate.setUTCDate(utcDate.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(utcDate.getUTCFullYear(), 0, 1));
    return Math.ceil((((utcDate.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  }
}
