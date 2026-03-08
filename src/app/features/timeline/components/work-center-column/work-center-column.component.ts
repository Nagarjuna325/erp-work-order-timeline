import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { WorkCenterDocument } from '../../../../core/models/timeline.model';

@Component({
  selector: 'app-work-center-column',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './work-center-column.component.html',
  styleUrl: './work-center-column.component.scss'
})
export class WorkCenterColumnComponent {
  @Input({ required: true }) workCenters: WorkCenterDocument[] = [];
  @Input() hoveredWorkCenterId: string | null = null;
  @Output() hoverChange = new EventEmitter<string | null>();

  onRowEnter(workCenterId: string): void {
    this.hoverChange.emit(workCenterId);
  }

  onRowLeave(): void {
    this.hoverChange.emit(null);
  }

  trackByWorkCenter(_: number, workCenter: WorkCenterDocument): string {
    return workCenter.docId;
  }
}
