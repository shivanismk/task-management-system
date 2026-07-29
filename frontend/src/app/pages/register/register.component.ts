import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { SocketService } from '../../services/socket.service';
import { ToastService } from '../../services/toast.service';
import { matchFields, notBlank, strongPassword } from '../../validators/match.validator';
import { Role } from '../../models/user.model';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './register.component.html'
})
export class RegisterComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private socket = inject(SocketService);
  private toast = inject(ToastService);
  private router = inject(Router);

  readonly loading = signal(false);
  readonly serverError = signal<string | null>(null);
  readonly showPassword = signal(false);

  readonly roles: { value: Role; label: string; hint: string }[] = [
    { value: 'employee', label: 'Employee', hint: 'Creates and manages only their own tasks' },
    { value: 'team_lead', label: 'Team Lead', hint: 'Manages tasks for their team members' },
    { value: 'manager', label: 'Manager', hint: 'Full visibility over every user and task' }
  ];

  readonly form = this.fb.nonNullable.group(
    {
      username: [
        '',
        [
          Validators.required,
          Validators.minLength(3),
          Validators.maxLength(30),
          Validators.pattern(/^[a-zA-Z0-9_ .-]+$/),
          notBlank
        ]
      ],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6), strongPassword]],
      confirmPassword: ['', [Validators.required]],
      role: ['employee' as Role, [Validators.required]]
    },
    { validators: matchFields('password', 'confirmPassword') }
  );

  get f() {
    return this.form.controls;
  }

  invalid(control: 'username' | 'email' | 'password' | 'confirmPassword' | 'role'): boolean {
    const c = this.form.controls[control];
    return c.invalid && (c.dirty || c.touched);
  }

  get selectedRoleHint(): string {
    return this.roles.find((r) => r.value === this.f.role.value)?.hint ?? '';
  }

  submit(): void {
    this.serverError.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { username, email, password, role } = this.form.getRawValue();

    this.loading.set(true);
    this.auth.register({ username: username.trim(), email, password, role }).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.socket.connect();
        this.toast.success(`Account created. Welcome, ${res.data.user.username}!`);
        this.router.navigate(['/tasks']);
      },
      error: (err) => {
        this.loading.set(false);
        this.serverError.set(err.friendlyMessage || 'Registration failed. Please try again.');
      }
    });
  }
}
