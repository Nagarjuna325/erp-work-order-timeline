import { CommonModule } from '@angular/common';
import { Component, EventEmitter, HostListener, Output } from '@angular/core';

@Component({
  selector: 'app-order-actions-menu',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './order-actions-menu.component.html',
  styleUrl: './order-actions-menu.component.scss'
})
export class OrderActionsMenuComponent {
  @Output() editClicked = new EventEmitter<void>();
  @Output() deleteClicked = new EventEmitter<void>();
  @Output() openStateChange = new EventEmitter<boolean>();

  isOpen = false;

  @HostListener('document:click')
  closeFromOutsideClick(): void {
    if (!this.isOpen) {
      return;
    }

    this.isOpen = false;
    this.openStateChange.emit(false);
  }

  toggleMenu(event: MouseEvent): void {
    event.stopPropagation();
    this.isOpen = !this.isOpen;
    this.openStateChange.emit(this.isOpen);
  }

  onEdit(event: MouseEvent): void {
    event.stopPropagation();
    this.isOpen = false;
    this.openStateChange.emit(false);
    this.editClicked.emit();
  }

  onDelete(event: MouseEvent): void {
    event.stopPropagation();
    this.isOpen = false;
    this.openStateChange.emit(false);
    this.deleteClicked.emit();
  }
}
