"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  RefreshCw,
  Trash2,
  Users,
  Send,
  Clock,
  Inbox,
  Mail,
} from "lucide-react";
import AppShell from "../../components/AppShell";
import StatusBadge from "../../components/StatusBadge";
import { api, progress, type EmailJob } from "../../lib/api";

function StatCard({
  icon,
  label,
  value,
  tint,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  tint: string;
}) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-5 flex items-center gap-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${tint}`}>
        {icon}
      </div>
      <div>
        <p className="text-2xl font-bold text-gray-900">{value}</p>
        <p className="text-xs text-gray-500">{label}</p>
      </div>
    </div>
  );
}

function Dashboard() {
  const [jobs, setJobs] = useState<EmailJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState("");

  const load = useCallback(async (silent = false) => {
    if (!silent) setRefreshing(true);
    try {
      const data = await api.scheduled();
      setJobs(data);
    } catch (err) {
      console.error("Failed to load campaigns", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(() => load(true), 8000); // live status updates
    return () => clearInterval(t);
  }, [load]);

  const handleCancel = async (id: string, subject: string) => {
    if (!confirm(`Delete campaign "${subject}"? This cannot be undone.`)) return;
    try {
      await api.cancel(id);
      setJobs((prev) => prev.filter((j) => j.id !== id));
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to delete");
    }
  };

  const stats = useMemo(() => {
    let recipients = 0;
    let sent = 0;
    for (const j of jobs) {
      recipients += j.recipients.length;
      sent += j.recipients.filter((r) => r.status === "sent").length;
    }
    return {
      campaigns: jobs.length,
      recipients,
      sent,
      pending: recipients - sent,
    };
  }, [jobs]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return jobs;
    return jobs.filter(
      (j) =>
        j.subject.toLowerCase().includes(q) ||
        j.body.toLowerCase().includes(q) ||
        j.recipients.some((r) => r.email.toLowerCase().includes(q))
    );
  }, [jobs, query]);

  return (
    <>
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-8 py-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Scheduled Campaigns</h1>
            <p className="text-sm text-gray-500">
              Track and manage your scheduled email batches
            </p>
          </div>
          <button
            onClick={() => load()}
            className="flex items-center gap-2 px-4 py-2.5 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-lg text-sm font-medium text-gray-700 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-8 space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            icon={<Mail className="w-6 h-6 text-emerald-600" />}
            label="Campaigns"
            value={stats.campaigns}
            tint="bg-emerald-50"
          />
          <StatCard
            icon={<Users className="w-6 h-6 text-indigo-600" />}
            label="Total Recipients"
            value={stats.recipients}
            tint="bg-indigo-50"
          />
          <StatCard
            icon={<Send className="w-6 h-6 text-green-600" />}
            label="Sent"
            value={stats.sent}
            tint="bg-green-50"
          />
          <StatCard
            icon={<Clock className="w-6 h-6 text-orange-600" />}
            label="Pending"
            value={stats.pending}
            tint="bg-orange-50"
          />
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by subject, body or recipient…"
            className="w-full pl-10 pr-4 py-3 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-gray-700 placeholder-gray-400"
          />
        </div>

        {/* List */}
        <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
          {loading ? (
            <div className="px-6 py-16 text-center text-sm text-gray-400">
              Loading campaigns…
            </div>
          ) : filtered.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <Inbox className="w-10 h-10 text-gray-300 mx-auto mb-3" />
              <p className="text-sm text-gray-500">
                {query ? "No campaigns match your search." : "No campaigns yet."}
              </p>
              {!query && (
                <Link
                  href="/compose"
                  className="inline-block mt-3 text-sm font-medium text-emerald-600 hover:text-emerald-700"
                >
                  Compose your first email →
                </Link>
              )}
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {filtered.map((job) => {
                const p = progress(job);
                const pct = p.total ? Math.round((p.sent / p.total) * 100) : 0;
                return (
                  <div
                    key={job.id}
                    className="px-6 py-4 hover:bg-gray-50 transition-colors group"
                  >
                    <div className="flex items-start gap-4">
                      <Link href={`/email/${job.id}`} className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 mb-1.5 flex-wrap">
                          <StatusBadge status={job.status} />
                          <span className="inline-flex items-center gap-1.5 text-xs text-gray-500">
                            <Clock className="w-3 h-3" />
                            {new Date(job.startTime).toLocaleString()}
                          </span>
                          <span className="inline-flex items-center gap-1.5 text-xs text-gray-500">
                            <Users className="w-3 h-3" />
                            {p.total} recipient{p.total === 1 ? "" : "s"}
                          </span>
                        </div>
                        <h3 className="text-sm font-semibold text-gray-900 truncate">
                          {job.subject}
                        </h3>
                        <p className="text-sm text-gray-500 truncate">{job.body}</p>

                        {/* Progress */}
                        <div className="mt-3 flex items-center gap-3 max-w-md">
                          <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="text-xs text-gray-500 tabular-nums">
                            {p.sent}/{p.total}
                          </span>
                        </div>
                      </Link>

                      <button
                        onClick={() => handleCancel(job.id, job.subject)}
                        title="Delete campaign"
                        className="opacity-0 group-hover:opacity-100 transition-opacity p-2 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export default function Page() {
  return (
    <AppShell>
      <Dashboard />
    </AppShell>
  );
}
