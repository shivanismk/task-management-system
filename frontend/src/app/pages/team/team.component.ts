import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ROLE_LABELS, Role, TeamLeadOverview, User } from '../../models/user.model';
import { Task } from '../../models/task.model';
import { UserService } from '../../services/user.service';
import { TaskService } from '../../services/task.service';
import { AuthService } from '../../services/auth.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-team',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './team.component.html'
})
export class TeamComponent implements OnInit {
  private userService = inject(UserService);
  private taskService = inject(TaskService);
  private toast = inject(ToastService);
  readonly auth = inject(AuthService);

  readonly roleLabels = ROLE_LABELS;
  readonly roleOptions: Role[] = ['manager', 'team_lead', 'employee'];

  readonly loading = signal(true);
  readonly overview = signal<TeamLeadOverview[]>([]);
  readonly members = signal<User[]>([]);
  readonly memberTasks = signal<Task[]>([]);
  readonly expanded = signal<Record<string, boolean>>({});

  ngOnInit(): void {
    if (this.auth.isManager()) {
      this.loadManagerView();
    } else {
      this.loadTeamLeadView();
    }
  }

  private loadManagerView(): void {
    this.loading.set(true);
    this.userService.getTeamLeadsOverview().subscribe({
      next: (res) => {
        this.overview.set(res.data);
        // Expand the first team lead by default.
        if (res.data.length) {
          this.expanded.set({ [res.data[0].teamLead._id]: true });
        }
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  private loadTeamLeadView(): void {
    this.loading.set(true);
    this.userService.getUsers().subscribe({
      next: (res) => {
        this.members.set(res.data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });

    this.taskService.getTasks({ limit: 100 }).subscribe({
      next: (res) => this.memberTasks.set(res.data)
    });
  }

  toggle(leadId: string): void {
    this.expanded.update((state) => ({ ...state, [leadId]: !state[leadId] }));
  }

  isExpanded(leadId: string): boolean {
    return !!this.expanded()[leadId];
  }

  tasksFor(userId: string): Task[] {
    return this.memberTasks().filter((t) => t.assignedTo?._id === userId);
  }

  changeRole(user: User, role: Role): void {
    if (user.role === role) return;
    this.userService.updateUserRole(user._id, { role }).subscribe({
      next: () => {
        this.toast.success(`${user.username} is now a ${ROLE_LABELS[role]}`);
        this.ngOnInit();
      }
    });
  }

  managerName(user: User): string {
    const m = user.manager;
    if (!m) return '—';
    return typeof m === 'string' ? '—' : m.username;
  }

  trackByLead = (_: number, item: TeamLeadOverview) => item.teamLead._id;
  trackByUser = (_: number, item: User) => item._id;
  trackByTask = (_: number, item: Task) => item._id;
}
