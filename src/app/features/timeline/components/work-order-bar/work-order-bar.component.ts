import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { WorkOrderDocument } from '../../../../core/models/timeline.model';
import { OrderActionsMenuComponent } from '../../../../shared/components/order-actions-menu/order-actions-menu.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-work-order-bar',
  standalone: true,
  imports: [CommonModule, StatusBadgeComponent, OrderActionsMenuComponent],
  templateUrl: './work-order-bar.component.html',
  styleUrl: './work-order-bar.component.scss'
})
export class WorkOrderBarComponent {
  @Input({ required: true }) order!: WorkOrderDocument;
  @Input({ required: true }) leftPercent = 0;
  @Input({ required: true }) widthPercent = 10;

  @Output() editRequested = new EventEmitter<string>();
  @Output() deleteRequested = new EventEmitter<string>();
  menuOpen = false;

  get isCompact(): boolean {
    return this.widthPercent < 14;
  }

  get isTiny(): boolean {
    return this.widthPercent < 8;
  }

  onEdit(): void {
    this.editRequested.emit(this.order.docId);
  }

  onDelete(): void {
    this.deleteRequested.emit(this.order.docId);
  }

  onMenuStateChange(isOpen: boolean): void {
    this.menuOpen = isOpen;
  }
}
