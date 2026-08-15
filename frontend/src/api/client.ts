import axios from "axios";

export const api = axios.create({
  baseURL: "/api",
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export type ApplicationStatus = "APPLIED" | "INTERVIEW" | "OFFER" | "REJECTED";

export interface JobApplication {
  id: number;
  company: string;
  role: string;
  status: ApplicationStatus;
  applied_date: string;
  notes: string | null;
}

export interface Stats {
  total: number;
  byStatus: Record<ApplicationStatus, number>;
}

export async function registerUser(email: string, password: string) {
  const res = await api.post("/auth/register", { email, password });
  return res.data;
}

export async function loginUser(email: string, password: string) {
  const res = await api.post("/auth/login", { email, password });
  return res.data;
}

export async function forgotPassword(email: string) {
  const res = await api.post("/auth/forgot-password", { email });
  return res.data;
}

export async function resetPassword(token: string, newPassword: string) {
  const res = await api.post("/auth/reset-password", { token, newPassword });
  return res.data;
}

export async function fetchApplications(status?: string): Promise<JobApplication[]> {
  const res = await api.get("/applications", { params: status ? { status } : {} });
  return res.data;
}

export async function fetchStats(): Promise<Stats> {
  const res = await api.get("/applications/stats");
  return res.data;
}

export async function createApplication(payload: {
  company: string;
  role: string;
  status: ApplicationStatus;
  appliedDate: string;
  notes?: string;
}) {
  const res = await api.post("/applications", payload);
  return res.data;
}

export async function updateApplicationStatus(id: number, status: ApplicationStatus) {
  const res = await api.put(`/applications/${id}`, { status });
  return res.data;
}

export async function deleteApplicationById(id: number) {
  await api.delete(`/applications/${id}`);
}
