import { Injectable, NgZone } from '@angular/core';
import { Observable } from 'rxjs';
import { io, Socket } from 'socket.io-client';
import { environment } from '../../environments/environment';
import { Task } from '../models/task.model';
import { AuthService } from './auth.service';

/**
 * Thin wrapper over socket.io-client. Emits are handled by the server;
 * the client only listens for task:created / task:updated / task:deleted.
 */
@Injectable({ providedIn: 'root' })
export class SocketService {
  private socket: Socket | null = null;

  constructor(private auth: AuthService, private zone: NgZone) {}

  connect(): void {
    const token = this.auth.getToken();
    if (!token || this.socket?.connected) return;

    this.socket = io(environment.socketUrl || window.location.origin, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
      reconnectionDelay: 1000
    });

    this.socket.on('connect_error', (err) => console.warn('[socket] error:', err.message));
  }

  disconnect(): void {
    this.socket?.disconnect();
    this.socket = null;
  }

  /** Generic typed listener that re-enters Angular's zone so the UI updates. */
  on<T>(event: string): Observable<T> {
    return new Observable<T>((subscriber) => {
      if (!this.socket) this.connect();
      const handler = (payload: T) => this.zone.run(() => subscriber.next(payload));
      this.socket?.on(event, handler as never);
      return () => this.socket?.off(event, handler as never);
    });
  }

  onTaskCreated(): Observable<Task> {
    return this.on<Task>('task:created');
  }

  onTaskUpdated(): Observable<Task> {
    return this.on<Task>('task:updated');
  }

  onTaskDeleted(): Observable<Task> {
    return this.on<Task>('task:deleted');
  }
}
