import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { WorkOrderStatus } from '../../../core/models/timeline.model';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './status-badge.component.html',
  styleUrl: './status-badge.component.scss'
})
export class StatusBadgeComponent {
  @Input({ required: true }) status: WorkOrderStatus = 'open';

  get label(): string {
    switch (this.status) {
      case 'open':
        return 'Open';
      case 'in-progress':
        return 'In progress';
      case 'complete':
        return 'Complete';
      case 'blocked':
        return 'Blocked';
      default:
        return this.status;
    }
  }
}