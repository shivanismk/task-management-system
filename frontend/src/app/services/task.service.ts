import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse } from '../models/user.model';
import { Task, TaskPayload, TaskQuery, TaskStatus } from '../models/task.model';

@Injectable({ providedIn: 'root' })
export class TaskService {
  private readonly api = `${environment.apiUrl}/tasks`;

  constructor(private http: HttpClient) {}

  getTasks(query: TaskQuery = {}): Observable<ApiResponse<Task[]>> {
    let params = new HttpParams();
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '' && value !== 'all') {
        params = params.set(key, String(value));
      }
    });
    return this.http.get<ApiResponse<Task[]>>(this.api, { params });
  }

  getTask(id: string): Observable<ApiResponse<Task>> {
    return this.http.get<ApiResponse<Task>>(`${this.api}/${id}`);
  }

  createTask(payload: TaskPayload): Observable<ApiResponse<Task>> {
    return this.http.post<ApiResponse<Task>>(this.api, payload);
  }

  updateTask(id: string, payload: Partial<TaskPayload>): Observable<ApiResponse<Task>> {
    return this.http.put<ApiResponse<Task>>(`${this.api}/${id}`, payload);
  }

  /** Toggle complete/pending, or set an explicit status. */
  setStatus(id: string, status?: TaskStatus): Observable<ApiResponse<Task>> {
    return this.http.patch<ApiResponse<Task>>(`${this.api}/${id}/status`, status ? { status } : {});
  }

  reassign(id: string, assignedTo: string): Observable<ApiResponse<Task>> {
    return this.http.patch<ApiResponse<Task>>(`${this.api}/${id}/reassign`, { assignedTo });
  }

  deleteTask(id: string): Observable<ApiResponse<{ id: string }>> {
    return this.http.delete<ApiResponse<{ id: string }>>(`${this.api}/${id}`);
  }
}
