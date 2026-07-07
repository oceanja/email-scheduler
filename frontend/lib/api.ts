export const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export interface Recipient {
  email: string;
  scheduledAt: string;
  status: "pending" | "sent" | string;
  sentAt: string | null;
}

export interface EmailJob {
  id: string;
  subject: string;
  body: string;
  startTime: string;
  delayBetweenEmails: number;
  hourlyLimit: number;
  recipients: Recipient[];
  status: "scheduled" | "sending" | "sent" | string;
  createdAt: string;
}

export interface SentEmail {
  id: string;
  to: string;
  subject: string;
  preview: string;
  sentAt: string | null;
  time: string;
}

async function http<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    ...init,
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data?.message || `Request failed (${res.status})`);
  }

  return res.json() as Promise<T>;
}

export interface SchedulePayload {
  subject: string;
  body: string;
  emails: string[];
  startTime: string;
  delayBetweenEmails: number;
  hourlyLimit: number;
  userEmail: string | null;
  userName: string | null;
}

export const api = {
  scheduled: () => http<EmailJob[]>("/api/email/scheduled"),
  sent: () => http<SentEmail[]>("/api/email/sent"),
  job: (id: string) => http<EmailJob>(`/api/email/${id}`),
  schedule: (payload: SchedulePayload) =>
    http<{ message: string; jobId: string }>("/api/email/schedule", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  cancel: (id: string) =>
    http<{ message: string }>(`/api/email/${id}`, { method: "DELETE" }),
};

/** Recipient progress helper: how many of a job's emails have been sent. */
export function progress(job: EmailJob) {
  const total = job.recipients.length;
  const sent = job.recipients.filter((r) => r.status === "sent").length;
  return { sent, total, pending: total - sent };
}
