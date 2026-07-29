export type Role = 'manager' | 'team_lead' | 'employee';

export interface User {
  _id: string;
  id?: string;
  username: string;
  email: string;
  role: Role;
  manager?: User | string | null;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  count?: number;
  total?: number;
  page?: number;
  pages?: number;
}

export interface TaskStats {
  total: number;
  pending: number;
  inProgress: number;
  completed: number;
}

export interface TeamLeadOverview {
  teamLead: User;
  teamSize: number;
  members: User[];
  tasks: import('./task.model').Task[];
  stats: TaskStats;
}

export const ROLE_LABELS: Record<Role, string> = {
  manager: 'Manager',
  team_lead: 'Team Lead',
  employee: 'Employee'
};
