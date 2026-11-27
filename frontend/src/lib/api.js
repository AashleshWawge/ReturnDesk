import axios from 'axios';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

export function extractErrorMessage(err) {
  const serverMessage = err?.response?.data?.error?.message;
  if (serverMessage) return serverMessage;
  if (err?.message) return err.message;
  return 'Something went wrong. Please try again.';
}

export async function checkHealth(timeout = 45000) {
  const { data } = await api.get('/health', { timeout });
  return Boolean(data?.ok);
}

export async function fetchRequests(params) {
  const { data } = await api.get('/requests', { params });
  return data;
}

export async function fetchRequest(id) {
  const { data } = await api.get(`/requests/${id}`);
  return data.data;
}

export async function createRequest(payload) {
  const { data } = await api.post('/requests', payload);
  return data.data;
}

export async function updateRequest(id, payload) {
  const { data } = await api.patch(`/requests/${id}`, payload);
  return data.data;
}

export async function transitionRequest(id, payload) {
  const { data } = await api.post(`/requests/${id}/transition`, payload);
  return data.data;
}

export async function removeRequest(id) {
  const { data } = await api.delete(`/requests/${id}`);
  return data.data;
}

export async function addNote(id, payload) {
  const { data } = await api.post(`/requests/${id}/notes`, payload);
  return data.data;
}
