import api from '../../../api/axios';
import { studentAuthHeader } from '../../student-auth/api/studentAuth';
import type { AdminAwards, AdminPerson, Audience, AwardTimes, ClassmateOption, Gender, StudentAwards } from '../model/types';

const as = (token: string) => ({ headers: studentAuthHeader(token) });

export const getStudentAwards = async (token: string, signal?: AbortSignal) => (await api.get<StudentAwards>('/api/awards', { ...as(token), signal })).data;
export const getClassmates = async (token: string, signal?: AbortSignal) => (await api.get<ClassmateOption[]>('/api/awards/classmates', { ...as(token), signal })).data;
export const saveNomination = (token: string, categoryId: string, nomineeId: string | null) => api.put(`/api/awards/categories/${categoryId}/nomination`, { nomineeId }, as(token));
export const saveOptOut = (token: string, categoryId: string, optedOut: boolean) => api.put(`/api/awards/categories/${categoryId}/opt-out`, { optedOut }, as(token));
export const saveVote = (token: string, categoryId: string, finalistId: string | null) => api.put(`/api/awards/categories/${categoryId}/vote`, { finalistId }, as(token));
export const saveMyGender = (token: string, gender: Gender) => api.put('/api/awards/me/gender', { gender }, as(token));
export const suggestCategory = (token: string, text: string) => api.post('/api/awards/suggestions', { text }, as(token));

const ADMIN = '/api/awards/admin';
export const getAdminAwards = async (signal?: AbortSignal) => (await api.get<AdminAwards>(ADMIN, { signal })).data;
export const openNominations = async () => (await api.post<AdminAwards>(`${ADMIN}/open`)).data;
export const changeTimes = async (times: Partial<AwardTimes>) => (await api.patch<AdminAwards>(`${ADMIN}/times`, times)).data;
export const approveFinalists = async () => (await api.post<AdminAwards>(`${ADMIN}/approve`)).data;
export const revealAward = async (categoryId?: string) => (await api.post<AdminAwards>(categoryId ? `${ADMIN}/categories/${categoryId}/reveal` : `${ADMIN}/reveal`)).data;
export const addCategory = async (input: { section: string; title: string; suggestionId?: string }) => (await api.post<AdminAwards>(`${ADMIN}/categories`, input)).data;
export const editCategory = async (id: string, input: { title?: string; isHidden?: boolean } & Partial<Audience>) => (await api.patch<AdminAwards>(`${ADMIN}/categories/${id}`, input)).data;
export const setFinalists = async (id: string, nomineeIds: string[]) => (await api.put<AdminAwards>(`${ADMIN}/categories/${id}/finalists`, { nomineeIds })).data;
export const hideNominee = async (id: string, nomineeId: string, hidden: boolean) => (await api.put<AdminAwards>(`${ADMIN}/categories/${id}/nominees/${nomineeId}`, { hidden })).data;
export const getPeople = async (signal?: AbortSignal) => (await api.get<AdminPerson[]>(`${ADMIN}/people`, { signal })).data;
export const markPerson = (id: string, input: { gender?: Gender | null; isDirectEntry?: boolean }) => api.put(`${ADMIN}/people/${id}`, input);
export const savePhoto = (id: string, photo: File) => { const form = new FormData(); form.append('photo', photo); return api.put(`${ADMIN}/people/${id}/photo`, form); };
export const removePhoto = (id: string) => api.delete(`${ADMIN}/people/${id}/photo`);
export const dismissSuggestion = async (id: string) => (await api.delete<AdminAwards>(`${ADMIN}/suggestions/${id}`)).data;
