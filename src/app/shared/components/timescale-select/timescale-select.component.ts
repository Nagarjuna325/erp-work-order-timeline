import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgSelectModule } from '@ng-select/ng-select';
import { Timescale } from '../../../core/models/timeline.model';

export interface TimescaleOption {
  label: string;
  value: Timescale;
}

@Component({
  selector: 'app-timescale-select',
  standalone: true,
  imports: [CommonModule, FormsModule, NgSelectModule],
  templateUrl: './timescale-select.component.html',
  styleUrl: './timescale-select.component.scss'
})
export class TimescaleSelectComponent {
  @Input({ required: true }) value: Timescale = 'month';
  @Input({ required: true }) options: TimescaleOption[] = [];
  @Output() valueChange = new EventEmitter<Timescale>();

  onValueChanged(next: Timescale): void {
    this.valueChange.emit(next);
  }
}