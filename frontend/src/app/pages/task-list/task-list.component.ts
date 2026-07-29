import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, debounceTime, distinctUntilChanged, takeUntil } from 'rxjs';

import { Task, TaskPayload, TaskStatus } from '../../models/task.model';
import { ROLE_LABELS, TaskStats, User } from '../../models/user.model';
import { TaskService } from '../../services/task.service';
import { UserService } from '../../services/user.service';
import { AuthService } from '../../services/auth.service';
import { SocketService } from '../../services/socket.service';
import { ToastService } from '../../services/toast.service';
import { TaskFormComponent } from '../../components/task-form/task-form.component';
import { ConfirmDialogComponent } from '../../components/confirm-dialog/confirm-dialog.component';

type StatusFilter = TaskStatus | 'all';

@Component({
  selector: 'app-task-list',
  standalone: true,
  imports: [CommonModule, FormsModule, TaskFormComponent, ConfirmDialogComponent],
  templateUrl: './task-list.component.html'
})
export class TaskListComponent implements OnInit, OnDestroy {
  private taskService = inject(TaskService);
  private userService = inject(UserService);
  private socket = inject(SocketService);
  private toast = inject(ToastService);
  readonly auth = inject(AuthService);

  private destroy$ = new Subject<void>();
  private searchInput$ = new Subject<string>();

  readonly roleLabels = ROLE_LABELS;

  readonly tasks = signal<Task[]>([]);
  readonly assignableUsers = signal<User[]>([]);
  readonly stats = signal<TaskStats>({ total: 0, pending: 0, inProgress: 0, completed: 0 });

  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly deleting = signal(false);

  readonly statusFilter = signal<StatusFilter>('all');
  readonly assigneeFilter = signal<string>('all');
  readonly searchTerm = signal('');
  readonly sortBy = signal<string>('-updatedAt');

  readonly showForm = signal(false);
  readonly editingTask = signal<Task | null>(null);
  readonly taskToDelete = signal<Task | null>(null);

  /** Client-side filtering keeps the UI instant; the API also supports filters. */
  readonly filteredTasks = computed(() => {
    const status = this.statusFilter();
    const assignee = this.assigneeFilter();
    const term = this.searchTerm().trim().toLowerCase();

    return this.tasks().filter((t) => {
      if (status !== 'all' && t.status !== status) return false;
      if (assignee !== 'all' && t.assignedTo?._id !== assignee) return false;
      if (term) {
        const haystack = `${t.title} ${t.description || ''}`.toLowerCase();
        if (!haystack.includes(term)) return false;
      }
      return true;
    });
  });

  readonly counts = computed(() => {
    const all = this.tasks();
    return {
      all: all.length,
      pending: all.filter((t) => t.status === 'pending').length,
      'in-progress': all.filter((t) => t.status === 'in-progress').length,
      completed: all.filter((t) => t.status === 'completed').length
    };
  });

  ngOnInit(): void {
    this.loadTasks();
    this.loadAssignableUsers();
    this.loadStats();
    this.subscribeToRealtime();

    this.searchInput$
      .pipe(debounceTime(250), distinctUntilChanged(), takeUntil(this.destroy$))
      .subscribe((value) => this.searchTerm.set(value));
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }


  loadTasks(): void {
    this.loading.set(true);
    this.taskService.getTasks({ limit: 100, sort: this.sortBy() }).subscribe({
      next: (res) => {
        this.tasks.set(res.data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  private loadAssignableUsers(): void {
    this.userService.getAssignableUsers().subscribe({
      next: (res) => this.assignableUsers.set(res.data),
      error: () => this.assignableUsers.set([])
    });
  }

  private loadStats(): void {
    this.userService.getStats().subscribe({
      next: (res) => this.stats.set(res.data)
    });
  }


  private subscribeToRealtime(): void {
    this.socket.connect();

    this.socket
      .onTaskCreated()
      .pipe(takeUntil(this.destroy$))
      .subscribe((task) => {
        if (this.tasks().some((t) => t._id === task._id)) return;
        this.tasks.update((list) => [task, ...list]);
        this.loadStats();
      });

    this.socket
      .onTaskUpdated()
      .pipe(takeUntil(this.destroy$))
      .subscribe((task) => {
        const exists = this.tasks().some((t) => t._id === task._id);
        this.tasks.update((list) =>
          exists ? list.map((t) => (t._id === task._id ? task : t)) : [task, ...list]
        );
        this.loadStats();
      });

    this.socket
      .onTaskDeleted()
      .pipe(takeUntil(this.destroy$))
      .subscribe((task) => {
        const id = task._id || (task as unknown as { id: string }).id;
        this.tasks.update((list) => list.filter((t) => t._id !== id));
        this.loadStats();
      });
  }

  openCreate(): void {
    this.editingTask.set(null);
    this.showForm.set(true);
  }

  openEdit(task: Task): void {
    this.editingTask.set(task);
    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
    this.editingTask.set(null);
  }

  handleSave(payload: TaskPayload): void {
    this.saving.set(true);
    const editing = this.editingTask();

    const request$ = editing
      ? this.taskService.updateTask(editing._id, payload)
      : this.taskService.createTask(payload);

    request$.subscribe({
      next: (res) => {
        this.saving.set(false);
        this.upsertTask(res.data);
        this.toast.success(editing ? 'Task updated' : 'Task created');
        this.closeForm();
        this.loadStats();
      },
      error: () => this.saving.set(false)
    });
  }


  toggleComplete(task: Task): void {
    const next: TaskStatus = task.status === 'completed' ? 'pending' : 'completed';
    this.taskService.setStatus(task._id, next).subscribe({
      next: (res) => {
        this.upsertTask(res.data);
        this.toast.success(next === 'completed' ? 'Task completed' : 'Task reopened');
        this.loadStats();
      }
    });
  }

  changeStatus(task: Task, status: TaskStatus): void {
    if (task.status === status) return;
    this.taskService.setStatus(task._id, status).subscribe({
      next: (res) => {
        this.upsertTask(res.data);
        this.loadStats();
      }
    });
  }

  reassign(task: Task, userId: string): void {
    if (!userId || userId === task.assignedTo?._id) return;
    this.taskService.reassign(task._id, userId).subscribe({
      next: (res) => {
        this.upsertTask(res.data);
        this.toast.success(`Task reassigned to ${res.data.assignedTo.username}`);
      }
    });
  }

  askDelete(task: Task): void {
    this.taskToDelete.set(task);
  }

  confirmDelete(): void {
    const task = this.taskToDelete();
    if (!task) return;

    this.deleting.set(true);
    this.taskService.deleteTask(task._id).subscribe({
      next: () => {
        this.deleting.set(false);
        this.tasks.update((list) => list.filter((t) => t._id !== task._id));
        this.taskToDelete.set(null);
        this.toast.success('Task deleted');
        this.loadStats();
      },
      error: () => {
        this.deleting.set(false);
        this.taskToDelete.set(null);
      }
    });
  }

 
  onSearch(value: string): void {
    this.searchInput$.next(value);
  }

  clearFilters(): void {
    this.statusFilter.set('all');
    this.assigneeFilter.set('all');
    this.searchTerm.set('');
  }

  onSortChange(value: string): void {
    this.sortBy.set(value);
    this.loadTasks();
  }

  canModify(task: Task): boolean {
    const me = this.auth.currentUser();
    if (!me) return false;
    if (this.auth.isManager()) return true;
    if (task.assignedTo?._id === me._id || task.createdBy?._id === me._id) return true;
    if (this.auth.isTeamLead()) {
      const leadId = (task.assignedTo?.manager as User | string | null | undefined);
      const leadIdStr = typeof leadId === 'string' ? leadId : leadId?._id;
      return leadIdStr === me._id;
    }
    return false;
  }

  isOverdue(task: Task): boolean {
    if (!task.dueDate || task.status === 'completed') return false;
    return new Date(task.dueDate).getTime() < Date.now();
  }

  trackById = (_: number, task: Task) => task._id;

  private upsertTask(task: Task): void {
    const exists = this.tasks().some((t) => t._id === task._id);
    this.tasks.update((list) =>
      exists ? list.map((t) => (t._id === task._id ? task : t)) : [task, ...list]
    );
  }
}
