import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
  HostListener,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
} from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { NgbDatepickerModule, NgbDateStruct } from '@ng-bootstrap/ng-bootstrap';
import { NgSelectModule } from '@ng-select/ng-select';
import { WorkOrderStatus } from '../../../../core/models/timeline.model';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';

export type WorkOrderPanelMode = 'create' | 'edit';

export interface WorkOrderPanelData {
  name: string;
  status: WorkOrderStatus;
  startDate: string;
  endDate: string;
}

export interface WorkOrderPanelSubmitPayload extends WorkOrderPanelData {}

interface WorkOrderStatusOption {
  label: string;
  value: WorkOrderStatus;
}

@Component({
  selector: 'app-work-order-panel',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    NgSelectModule,
    NgbDatepickerModule,
    StatusBadgeComponent,
  ],
  templateUrl: './work-order-panel.component.html',
  styleUrl: './work-order-panel.component.scss',
})
export class WorkOrderPanelComponent implements OnChanges {
  @Input({ required: true }) open = false;
  @Input({ required: true }) mode: WorkOrderPanelMode = 'create';
  @Input() initialData: WorkOrderPanelData | null = null;
  @Input() errorMessage: string | null = null;

  @Output() cancelled = new EventEmitter<void>();
  @Output() submitted = new EventEmitter<WorkOrderPanelSubmitPayload>();

  readonly statusOptions: WorkOrderStatusOption[] = [
    { label: 'Open', value: 'open' },
    { label: 'In Progress', value: 'in-progress' },
    { label: 'Complete', value: 'complete' },
    { label: 'Blocked', value: 'blocked' },
  ];
  readonly monthOptions = [
    { value: 1, label: 'Jan' },
    { value: 2, label: 'Feb' },
    { value: 3, label: 'Mar' },
    { value: 4, label: 'Apr' },
    { value: 5, label: 'May' },
    { value: 6, label: 'Jun' },
    { value: 7, label: 'Jul' },
    { value: 8, label: 'Aug' },
    { value: 9, label: 'Sep' },
    { value: 10, label: 'Oct' },
    { value: 11, label: 'Nov' },
    { value: 12, label: 'Dec' },
  ];

  readonly form = new FormGroup(
    {
      name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      status: new FormControl<WorkOrderStatus>('open', {
        nonNullable: true,
        validators: [Validators.required],
      }),
      startDate: new FormControl<NgbDateStruct | null>(null, { validators: [Validators.required] }),
      endDate: new FormControl<NgbDateStruct | null>(null, { validators: [Validators.required] }),
    },
    { validators: [this.validateDateRange.bind(this)] }
  );

  submittedAttempt = false;
  openDatepicker: 'start' | 'end' | null = null;
  startPickerView = { year: new Date().getUTCFullYear(), month: new Date().getUTCMonth() + 1 };
  endPickerView = { year: new Date().getUTCFullYear(), month: new Date().getUTCMonth() + 1 };
  private ignoreNextBackdropClick = false;

  @HostListener('document:keydown.escape', ['$event'])
  onEscape(event: Event): void {
    if (!this.open) {
      return;
    }

    if (!(event instanceof KeyboardEvent)) {
      return;
    }

    event.preventDefault();
    if (this.openDatepicker) {
      this.openDatepicker = null;
      return;
    }
    this.cancelled.emit();
  }

  @HostListener('document:mousedown', ['$event'])
  onDocumentMouseDown(event: Event): void {
    if (!this.open || !(event.target instanceof HTMLElement)) {
      return;
    }

    const insidePanel = !!event.target.closest('.panel');
    const insideDateInput = !!event.target.closest('.date-input-wrap');
    const insideCalendar = !!event.target.closest('.calendar-popup');

    // First outside click closes only open datepicker popup.
    if (this.openDatepicker && !insideDateInput && !insideCalendar) {
      this.openDatepicker = null;
      this.ignoreNextBackdropClick = !insidePanel;
      return;
    }

    // If no popup is open, outside click closes the panel.
    if (!this.openDatepicker && !insidePanel) {
      this.cancelled.emit();
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open']?.currentValue && this.initialData) {
      this.setFormFromInitialData(this.initialData);
    }

    if (changes['open']?.currentValue && !this.initialData) {
      this.resetForm();
    }
  }

  get submitLabel(): string {
    return this.mode === 'edit' ? 'Save' : 'Create';
  }

  get showDateRangeError(): boolean {
    return this.form.hasError('endBeforeStart') && (this.form.touched || this.submittedAttempt);
  }

  onBackdropClick(): void {
    if (this.ignoreNextBackdropClick) {
      this.ignoreNextBackdropClick = false;
      return;
    }

    if (this.openDatepicker) {
      this.openDatepicker = null;
      return;
    }

    this.cancelled.emit();
  }

  onCancel(): void {
    this.cancelled.emit();
  }

  toggleDatepicker(kind: 'start' | 'end'): void {
    if (this.openDatepicker === kind) {
      this.openDatepicker = null;
      return;
    }

    this.syncPickerViewFromControl(kind);
    this.openDatepicker = kind;
  }

  onInlineDateSelect(kind: 'start' | 'end', date: NgbDateStruct): void {
    if (kind === 'start') {
      this.form.controls.startDate.setValue(date);
      this.form.controls.startDate.markAsDirty();
      this.form.controls.startDate.markAsTouched();
      this.openDatepicker = null;
      return;
    }

    this.form.controls.endDate.setValue(date);
    this.form.controls.endDate.markAsDirty();
    this.form.controls.endDate.markAsTouched();
    this.openDatepicker = null;
  }

  onPickerMonthChange(kind: 'start' | 'end', month: number): void {
    if (kind === 'start') {
      this.startPickerView = { ...this.startPickerView, month };
      return;
    }

    this.endPickerView = { ...this.endPickerView, month };
  }

  onPickerYearChange(kind: 'start' | 'end', year: number): void {
    if (kind === 'start') {
      this.startPickerView = { ...this.startPickerView, year };
      return;
    }

    this.endPickerView = { ...this.endPickerView, year };
  }

  getPickerYearOptions(kind: 'start' | 'end'): number[] {
    const baseYear = kind === 'start' ? this.startPickerView.year : this.endPickerView.year;
    const from = baseYear - 12;
    return Array.from({ length: 25 }, (_, index) => from + index);
  }

  resolveStatusValue(item: WorkOrderStatusOption | WorkOrderStatus): WorkOrderStatus {
    return typeof item === 'string' ? item : item.value;
  }

  formatStructForInput(date: NgbDateStruct | null): string {
    return this.structToIso(date) ?? '';
  }

  onSubmit(): void {
    this.submittedAttempt = true;

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const startDate = this.structToIso(this.form.controls.startDate.value);
    const endDate = this.structToIso(this.form.controls.endDate.value);

    if (!startDate || !endDate) {
      return;
    }

    this.submitted.emit({
      name: this.form.controls.name.value.trim(),
      status: this.form.controls.status.value,
      startDate,
      endDate,
    });
  }

  private setFormFromInitialData(data: WorkOrderPanelData): void {
    this.submittedAttempt = false;
    this.form.reset({
      name: data.name,
      status: data.status,
      startDate: this.isoToStruct(data.startDate),
      endDate: this.isoToStruct(data.endDate),
    });
    this.syncPickerViewFromControl('start');
    this.syncPickerViewFromControl('end');
    this.openDatepicker = null;
  }

  private resetForm(): void {
    this.submittedAttempt = false;
    this.form.reset({
      name: '',
      status: 'open',
      startDate: null,
      endDate: null,
    });
    this.syncPickerViewFromControl('start');
    this.syncPickerViewFromControl('end');
    this.openDatepicker = null;
  }

  private syncPickerViewFromControl(kind: 'start' | 'end'): void {
    const controlDate =
      kind === 'start' ? this.form.controls.startDate.value : this.form.controls.endDate.value;

    const fallback = new Date();
    const year = controlDate?.year ?? fallback.getUTCFullYear();
    const month = controlDate?.month ?? fallback.getUTCMonth() + 1;

    if (kind === 'start') {
      this.startPickerView = { year, month };
      return;
    }

    this.endPickerView = { year, month };
  }

  private validateDateRange(control: AbstractControl): ValidationErrors | null {
    const start = control.get('startDate')?.value as NgbDateStruct | null;
    const end = control.get('endDate')?.value as NgbDateStruct | null;

    if (!start || !end) {
      return null;
    }

    const startKey = this.structToSortableKey(start);
    const endKey = this.structToSortableKey(end);

    return endKey < startKey ? { endBeforeStart: true } : null;
  }

  private structToSortableKey(date: NgbDateStruct): number {
    return date.year * 10000 + date.month * 100 + date.day;
  }

  private isoToStruct(isoDate: string): NgbDateStruct | null {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
    if (!match) {
      return null;
    }

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);

    return { year, month, day };
  }

  private structToIso(date: NgbDateStruct | null): string | null {
    if (!date) {
      return null;
    }

    return `${date.year.toString().padStart(4, '0')}-${date.month
      .toString()
      .padStart(2, '0')}-${date.day.toString().padStart(2, '0')}`;
  }
}
