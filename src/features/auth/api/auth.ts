import api from '../../../api/axios';
import type { User, UserRole } from '../../../types';

export async function getCurrentUser(signal: AbortSignal) {
  return (await api.get<User>('/api/auth/me', { signal })).data;
}

export async function signIn(email: string, password: string) {
  return (await api.post<{ token: string; user: User }>('/api/auth/login', { email, password })).data;
}

/** Developer only. */
export async function createStaffAccount(input: { name: string; email: string; password: string; role: UserRole }) {
  return (await api.post<User>('/api/auth/users', input)).data;
}
