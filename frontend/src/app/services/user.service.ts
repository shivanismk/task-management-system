import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse, Role, TaskStats, TeamLeadOverview, User } from '../models/user.model';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly api = `${environment.apiUrl}/users`;

  constructor(private http: HttpClient) {}

  /** Role-scoped directory of users. */
  getUsers(): Observable<ApiResponse<User[]>> {
    return this.http.get<ApiResponse<User[]>>(this.api);
  }

  /** Users the current account may assign work to. */
  getAssignableUsers(): Observable<ApiResponse<User[]>> {
    return this.http.get<ApiResponse<User[]>>(`${this.api}/assignable`);
  }

  /** Manager-only: team leads with their teams and tasks. */
  getTeamLeadsOverview(): Observable<ApiResponse<TeamLeadOverview[]>> {
    return this.http.get<ApiResponse<TeamLeadOverview[]>>(`${this.api}/team-leads`);
  }

  getStats(): Observable<ApiResponse<TaskStats>> {
    return this.http.get<ApiResponse<TaskStats>>(`${this.api}/stats/overview`);
  }

  updateUserRole(id: string, body: { role?: Role; manager?: string | null }): Observable<ApiResponse<User>> {
    return this.http.put<ApiResponse<User>>(`${this.api}/${id}/role`, body);
  }
}
