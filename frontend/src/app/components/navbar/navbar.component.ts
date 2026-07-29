import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ROLE_LABELS } from '../../models/user.model';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  template: `
    <nav class="navbar navbar-expand-lg bg-white shadow-sm sticky-top">
      <div class="container">
        <a class="navbar-brand fw-bold text-brand" routerLink="/tasks">
          <i class="bi bi-check2-square me-1"></i> Task Manager
        </a>

        <button
          class="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#mainNav"
          aria-controls="mainNav"
          aria-expanded="false"
          aria-label="Toggle navigation"
        >
          <span class="navbar-toggler-icon"></span>
        </button>

        <div class="collapse navbar-collapse" id="mainNav">
          <ul class="navbar-nav me-auto">
            <li class="nav-item">
              <a class="nav-link" routerLink="/tasks" routerLinkActive="active fw-semibold">
                <i class="bi bi-list-task me-1"></i>Tasks
              </a>
            </li>
            <li class="nav-item" *ngIf="auth.canAssignOthers()">
              <a class="nav-link" routerLink="/team" routerLinkActive="active fw-semibold">
                <i class="bi bi-people me-1"></i>{{ auth.isManager() ? 'Team Leads' : 'My Team' }}
              </a>
            </li>
          </ul>

          <div class="d-flex align-items-center gap-3">
            <span class="badge rounded-pill bg-light text-dark border">
              {{ roleLabel }}
            </span>
            <div class="dropdown">
              <button
                class="btn btn-sm btn-outline-secondary dropdown-toggle"
                type="button"
                data-bs-toggle="dropdown"
                aria-expanded="false"
              >
                <i class="bi bi-person-circle me-1"></i>{{ auth.currentUser()?.username }}
              </button>
              <ul class="dropdown-menu dropdown-menu-end">
                <li><a class="dropdown-item" routerLink="/profile">Profile</a></li>
                <li><hr class="dropdown-divider" /></li>
                <li>
                  <button class="dropdown-item text-danger" type="button" (click)="logout()">
                    <i class="bi bi-box-arrow-right me-1"></i>Sign out
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </nav>
  `
})
export class NavbarComponent {
  readonly auth = inject(AuthService);

  get roleLabel(): string {
    const role = this.auth.role();
    return role ? ROLE_LABELS[role] : '';
  }

  logout(): void {
    this.auth.logout();
  }
}
