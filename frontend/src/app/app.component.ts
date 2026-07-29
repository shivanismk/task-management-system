import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { NavbarComponent } from './components/navbar/navbar.component';
import { ToastContainerComponent } from './components/toast-container/toast-container.component';
import { AuthService } from './services/auth.service';
import { SocketService } from './services/socket.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, NavbarComponent, ToastContainerComponent],
  template: `
    <app-navbar *ngIf="auth.isLoggedIn()"></app-navbar>
    <main [class.container]="auth.isLoggedIn()" [class.py-4]="auth.isLoggedIn()">
      <router-outlet></router-outlet>
    </main>
    <app-toast-container></app-toast-container>
  `
})
export class AppComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly socket = inject(SocketService);

  ngOnInit(): void {
    // Restore the session on a hard refresh.
    if (this.auth.hasValidToken()) {
      this.auth.loadProfile().subscribe({ error: () => this.auth.logout() });
      this.socket.connect();
    } else if (this.auth.currentUser()) {
      this.auth.logout();
    }
  }
}
