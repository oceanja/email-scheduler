"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { ArrowLeft, Trash2, Users, Clock, Gauge, Timer } from "lucide-react";
import AppShell from "../../../components/AppShell";
import StatusBadge from "../../../components/StatusBadge";
import { api, progress, type EmailJob } from "../../../lib/api";

function EmailDetail() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();

  const [job, setJob] = useState<EmailJob | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const load = useCallback(
    async (silent = false) => {
      if (!id) return;
      try {
        const data = await api.job(id);
        setJob(data);
        setNotFound(false);
      } catch {
        if (!silent) setNotFound(true);
      } finally {
        setLoading(false);
      }
    },
    [id]
  );

  useEffect(() => {
    load();
    const t = setInterval(() => load(true), 6000);
    return () => clearInterval(t);
  }, [load]);

  const handleDelete = async () => {
    if (!job) return;
    if (!confirm(`Delete campaign "${job.subject}"? This cannot be undone.`)) return;
    try {
      await api.cancel(job.id);
      router.push("/dashboard");
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to delete");
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center text-sm text-gray-400">
        Loading…
      </div>
    );
  }

  if (notFound || !job) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-3">
        <p className="text-sm text-gray-500">This campaign no longer exists.</p>
        <button
          onClick={() => router.push("/dashboard")}
          className="text-sm font-medium text-emerald-600 hover:text-emerald-700"
        >
          ← Back to dashboard
        </button>
      </div>
    );
  }

  const p = progress(job);

  return (
    <>
      <header className="bg-white border-b border-gray-200 px-8 py-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => router.push("/dashboard")}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ArrowLeft className="w-5 h-5 text-gray-600" />
            </button>
            <div className="min-w-0">
              <h1 className="text-lg font-semibold text-gray-900 truncate">
                {job.subject}
              </h1>
              <p className="text-xs text-gray-500">
                Created {new Date(job.createdAt).toLocaleString()}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <StatusBadge status={job.status} />
            <button
              onClick={handleDelete}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              Delete
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-8">
        <div className="max-w-3xl mx-auto space-y-6">
          {/* Meta */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Meta icon={<Users className="w-4 h-4" />} label="Recipients" value={`${p.total}`} />
            <Meta icon={<Clock className="w-4 h-4" />} label="Start time" value={new Date(job.startTime).toLocaleString()} />
            <Meta icon={<Timer className="w-4 h-4" />} label="Delay" value={`${job.delayBetweenEmails}s`} />
            <Meta icon={<Gauge className="w-4 h-4" />} label="Hourly limit" value={`${job.hourlyLimit}`} />
          </div>

          {/* Body */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
              Message
            </p>
            <p className="text-sm text-gray-800 whitespace-pre-line">{job.body}</p>
          </div>

          {/* Recipients */}
          <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <p className="text-sm font-semibold text-gray-900">Recipients</p>
              <span className="text-xs text-gray-500">
                {p.sent} sent · {p.pending} pending
              </span>
            </div>
            <div className="divide-y divide-gray-100">
              {job.recipients.map((r) => (
                <div
                  key={r.email}
                  className="px-6 py-3 flex items-center justify-between gap-4"
                >
                  <span className="text-sm text-gray-800 truncate">{r.email}</span>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs text-gray-400">
                      {r.status === "sent" && r.sentAt
                        ? new Date(r.sentAt).toLocaleString()
                        : new Date(r.scheduledAt).toLocaleString()}
                    </span>
                    <StatusBadge status={r.status} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function Meta({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-3">
      <div className="flex items-center gap-1.5 text-gray-400 mb-1">
        {icon}
        <span className="text-xs">{label}</span>
      </div>
      <p className="text-sm font-semibold text-gray-900 truncate">{value}</p>
    </div>
  );
}

export default function Page() {
  return (
    <AppShell>
      <EmailDetail />
    </AppShell>
  );
}
