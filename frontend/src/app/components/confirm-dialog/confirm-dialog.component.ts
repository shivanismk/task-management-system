import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="modal fade show d-block" tabindex="-1" style="background: rgba(15,23,42,.5)">
      <div class="modal-dialog modal-dialog-centered modal-sm">
        <div class="modal-content">
          <div class="modal-body text-center p-4">
            <i class="bi bi-exclamation-triangle-fill text-warning fs-1"></i>
            <h6 class="mt-3 mb-1">{{ title }}</h6>
            <p class="text-muted small mb-4">{{ message }}</p>
            <div class="d-flex gap-2">
              <button type="button" class="btn btn-light w-100" (click)="cancel.emit()">
                Cancel
              </button>
              <button
                type="button"
                class="btn btn-danger w-100"
                (click)="confirm.emit()"
                [disabled]="busy"
              >
                <span *ngIf="busy" class="spinner-border spinner-border-sm me-1"></span>
                {{ confirmLabel }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class ConfirmDialogComponent {
  @Input() title = 'Are you sure?';
  @Input() message = 'This action cannot be undone.';
  @Input() confirmLabel = 'Delete';
  @Input() busy = false;

  @Output() confirm = new EventEmitter<void>();
  @Output() cancel = new EventEmitter<void>();
}
