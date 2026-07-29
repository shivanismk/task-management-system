import { Routes } from '@angular/router';
import { authGuard, guestGuard, roleGuard } from './guards/auth.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'tasks' },

  {
    path: 'login',
    canActivate: [guestGuard],
    title: 'Sign in · Task Manager',
    loadComponent: () => import('./pages/login/login.component').then((m) => m.LoginComponent)
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    title: 'Create account · Task Manager',
    loadComponent: () =>
      import('./pages/register/register.component').then((m) => m.RegisterComponent)
  },
  {
    path: 'tasks',
    canActivate: [authGuard],
    title: 'My Tasks · Task Manager',
    loadComponent: () =>
      import('./pages/task-list/task-list.component').then((m) => m.TaskListComponent)
  },
  {
    path: 'team',
    canActivate: [authGuard, roleGuard(['manager', 'team_lead'])],
    title: 'Team · Task Manager',
    loadComponent: () => import('./pages/team/team.component').then((m) => m.TeamComponent)
  },
  {
    path: 'profile',
    canActivate: [authGuard],
    title: 'Profile · Task Manager',
    loadComponent: () => import('./pages/profile/profile.component').then((m) => m.ProfileComponent)
  },

  { path: '**', redirectTo: 'tasks' }
];
