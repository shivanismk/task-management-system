import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ToastService } from '../../services/toast.service';
import { ROLE_LABELS, User } from '../../models/user.model';
import { matchFields, strongPassword } from '../../validators/match.validator';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './profile.component.html'
})
export class ProfileComponent {
  private fb = inject(FormBuilder);
  private toast = inject(ToastService);
  readonly auth = inject(AuthService);

  readonly roleLabels = ROLE_LABELS;
  readonly saving = signal(false);

  readonly form = this.fb.nonNullable.group(
    {
      currentPassword: ['', [Validators.required]],
      newPassword: ['', [Validators.required, Validators.minLength(6), strongPassword]],
      confirmPassword: ['', [Validators.required]]
    },
    { validators: matchFields('newPassword', 'confirmPassword') }
  );

  get f() {
    return this.form.controls;
  }

  invalid(control: 'currentPassword' | 'newPassword' | 'confirmPassword'): boolean {
    const c = this.form.controls[control];
    return c.invalid && (c.dirty || c.touched);
  }

  managerName(): string {
    const m = this.auth.currentUser()?.manager as User | string | null | undefined;
    if (!m) return '—';
    return typeof m === 'string' ? '—' : m.username;
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { currentPassword, newPassword } = this.form.getRawValue();
    this.saving.set(true);

    this.auth.changePassword(currentPassword, newPassword).subscribe({
      next: () => {
        this.saving.set(false);
        this.form.reset();
        this.toast.success('Password updated successfully');
      },
      error: () => this.saving.set(false)
    });
  }
}
