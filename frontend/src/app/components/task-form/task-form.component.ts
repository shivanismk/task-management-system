import { Component, EventEmitter, Input, OnInit, Output, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Task, TASK_PRIORITIES, TASK_STATUSES, TaskPayload } from '../../models/task.model';
import { ROLE_LABELS, User } from '../../models/user.model';
import { AuthService } from '../../services/auth.service';
import { notBlank } from '../../validators/match.validator';

/**
 * Modal form used for both creating and editing a task.
 * The assignee dropdown is hidden for employees — their tasks are always
 * auto-assigned to themselves.
 */
@Component({
  selector: 'app-task-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './task-form.component.html'
})
export class TaskFormComponent implements OnInit {
  @Input() task: Task | null = null;
  @Input() assignableUsers: User[] = [];
  @Input() saving = false;

  @Output() save = new EventEmitter<TaskPayload>();
  @Output() cancel = new EventEmitter<void>();

  private fb = inject(FormBuilder);
  readonly auth = inject(AuthService);

  readonly statuses = TASK_STATUSES;
  readonly priorities = TASK_PRIORITIES;
  readonly roleLabels = ROLE_LABELS;
  readonly submitted = signal(false);

  readonly form = this.fb.nonNullable.group({
    title: [
      '',
      [Validators.required, Validators.minLength(3), Validators.maxLength(120), notBlank]
    ],
    description: ['', [Validators.maxLength(1000)]],
    status: ['pending' as Task['status'], [Validators.required]],
    priority: ['medium' as Task['priority'], [Validators.required]],
    dueDate: [''],
    assignedTo: ['']
  });

  get f() {
    return this.form.controls;
  }

  get isEdit(): boolean {
    return !!this.task;
  }

  ngOnInit(): void {
    if (this.task) {
      this.form.patchValue({
        title: this.task.title,
        description: this.task.description || '',
        status: this.task.status,
        priority: this.task.priority || 'medium',
        dueDate: this.task.dueDate ? this.task.dueDate.substring(0, 10) : '',
        assignedTo: this.task.assignedTo?._id || ''
      });
    } else if (this.auth.canAssignOthers()) {
      this.form.patchValue({ assignedTo: this.auth.currentUser()?._id || '' });
    }
  }

  invalid(
    control: 'title' | 'description' | 'status' | 'priority' | 'dueDate' | 'assignedTo'
  ): boolean {
    const c = this.form.controls[control];
    return c.invalid && (c.dirty || c.touched || this.submitted());
  }

  descriptionLength(): number {
    return (this.f.description.value || '').length;
  }

  submit(): void {
    this.submitted.set(true);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const payload: TaskPayload = {
      title: raw.title.trim(),
      description: (raw.description || '').trim(),
      status: raw.status,
      priority: raw.priority,
      dueDate: raw.dueDate ? new Date(raw.dueDate).toISOString() : null
    };

    if (this.auth.canAssignOthers() && raw.assignedTo) {
      payload.assignedTo = raw.assignedTo;
    }

    this.save.emit(payload);
  }
}
