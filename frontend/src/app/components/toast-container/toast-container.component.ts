import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      class="toast-container position-fixed bottom-0 end-0 p-3"
      style="z-index: 1090"
      aria-live="polite"
      aria-atomic="true"
    >
      <div
        *ngFor="let toast of toastService.toasts()"
        class="toast show align-items-center border-0 mb-2"
        [ngClass]="{
          'text-bg-success': toast.type === 'success',
          'text-bg-danger': toast.type === 'error',
          'text-bg-secondary': toast.type === 'info'
        }"
        role="alert"
      >
        <div class="d-flex">
          <div class="toast-body">
            <i
              class="bi me-2"
              [ngClass]="{
                'bi-check-circle': toast.type === 'success',
                'bi-exclamation-triangle': toast.type === 'error',
                'bi-info-circle': toast.type === 'info'
              }"
            ></i>
            {{ toast.message }}
          </div>
          <button
            type="button"
            class="btn-close btn-close-white me-2 m-auto"
            aria-label="Close"
            (click)="toastService.dismiss(toast.id)"
          ></button>
        </div>
      </div>
    </div>
  `
})
export class ToastContainerComponent {
  readonly toastService = inject(ToastService);
}
