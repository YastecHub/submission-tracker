import api from '../../../api/axios';
import { studentAuthHeader } from '../../student-auth/api/studentAuth';

// The API keeps these under /api/bulletin so devices already signed up keep working.
export async function getStudentPushConfig(studentToken: string) {
  return (await api.get<{ configured: boolean; publicKey: string | null }>('/api/bulletin/push/config', {
    headers: studentAuthHeader(studentToken),
  })).data;
}

export async function getStudentPushSubscriptionStatus(endpoint: string, studentToken: string) {
  return (await api.post<{ subscribed: boolean }>('/api/bulletin/push/subscriptions/status', { endpoint }, {
    headers: studentAuthHeader(studentToken),
  })).data;
}

export async function saveStudentPushSubscription(subscription: PushSubscriptionJSON, studentToken: string) {
  return (await api.post<{ subscribed: true }>('/api/bulletin/push/subscriptions', { subscription }, {
    headers: studentAuthHeader(studentToken),
  })).data;
}

export async function deleteStudentPushSubscription(endpoint: string, studentToken: string) {
  return (await api.delete<{ subscribed: false }>('/api/bulletin/push/subscriptions', {
    headers: studentAuthHeader(studentToken),
    data: { endpoint },
  })).data;
}
