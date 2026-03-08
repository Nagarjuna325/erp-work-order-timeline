import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Timescale } from '../../../../core/models/timeline.model';
import {
  TimescaleOption,
  TimescaleSelectComponent,
} from '../../../../shared/components/timescale-select/timescale-select.component';

@Component({
  selector: 'app-timeline-header',
  standalone: true,
  imports: [CommonModule, TimescaleSelectComponent],
  templateUrl: './timeline-header.component.html',
  styleUrl: './timeline-header.component.scss'
})
export class TimelineHeaderComponent {
  @Input({ required: true }) timescale: Timescale = 'month';
  @Input({ required: true }) timescaleOptions: TimescaleOption[] = [];
  @Output() timescaleChange = new EventEmitter<Timescale>();
  @Output() todayClicked = new EventEmitter<void>();

  onTimescaleChange(next: Timescale): void {
    this.timescaleChange.emit(next);
  }

  onTodayClick(): void {
    this.todayClicked.emit();
  }
}
