import { Injectable, Injector, computed, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse, AuthResponse, Role, User } from '../models/user.model';
import { SocketService } from './socket.service';

const TOKEN_KEY = 'tm_token';
const USER_KEY = 'tm_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = `${environment.apiUrl}/auth`;

  /** Reactive current user — components read this via signals. */
  readonly currentUser = signal<User | null>(this.readStoredUser());

  readonly isLoggedIn = computed(() => !!this.currentUser() && !!this.getToken());
  readonly role = computed<Role | null>(() => this.currentUser()?.role ?? null);
  readonly isManager = computed(() => this.role() === 'manager');
  readonly isTeamLead = computed(() => this.role() === 'team_lead');
  readonly isEmployee = computed(() => this.role() === 'employee');
  readonly canAssignOthers = computed(() => this.isManager() || this.isTeamLead());

  constructor(private http: HttpClient, private router: Router, private injector: Injector) {}

  register(payload: {
    username: string;
    email: string;
    password: string;
    role?: Role;
    manager?: string | null;
  }): Observable<ApiResponse<AuthResponse>> {
    return this.http
      .post<ApiResponse<AuthResponse>>(`${this.api}/register`, payload)
      .pipe(tap((res) => this.persistSession(res.data)));
  }

  login(payload: { email: string; password: string }): Observable<ApiResponse<AuthResponse>> {
    return this.http
      .post<ApiResponse<AuthResponse>>(`${this.api}/login`, payload)
      .pipe(tap((res) => this.persistSession(res.data)));
  }

  loadProfile(): Observable<ApiResponse<User>> {
    return this.http
      .get<ApiResponse<User>>(`${this.api}/me`)
      .pipe(tap((res) => this.setUser(res.data)));
  }

  changePassword(currentPassword: string, newPassword: string): Observable<ApiResponse<null>> {
    return this.http.put<ApiResponse<null>>(`${this.api}/change-password`, {
      currentPassword,
      newPassword
    });
  }

  logout(): void {
    // Lazily resolved to avoid a circular DI with SocketService, which injects AuthService.
    this.injector.get(SocketService).disconnect();
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
    this.currentUser.set(null);
    this.router.navigate(['/login']);
  }

  getToken(): string | null {
    return sessionStorage.getItem(TOKEN_KEY);
  }

  /** True when there is a token and it has not expired. */
  hasValidToken(): boolean {
    const token = this.getToken();
    if (!token) return false;
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.exp * 1000 > Date.now();
    } catch {
      return false;
    }
  }

  private persistSession(data: AuthResponse): void {
    sessionStorage.setItem(TOKEN_KEY, data.token);
    this.setUser(data.user);
  }

  private setUser(user: User): void {
    sessionStorage.setItem(USER_KEY, JSON.stringify(user));
    this.currentUser.set(user);
  }

  private readStoredUser(): User | null {
    const raw = sessionStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as User;
    } catch {
      return null;
    }
  }
}
