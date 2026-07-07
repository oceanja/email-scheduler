"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Search, RefreshCw, Send, Check } from "lucide-react";
import AppShell from "../../components/AppShell";
import { api, type SentEmail } from "../../lib/api";

function Sent() {
  const [emails, setEmails] = useState<SentEmail[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState("");

  const load = useCallback(async (silent = false) => {
    if (!silent) setRefreshing(true);
    try {
      setEmails(await api.sent());
    } catch (err) {
      console.error("Failed to load sent emails", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(() => load(true), 8000);
    return () => clearInterval(t);
  }, [load]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return emails;
    return emails.filter(
      (e) =>
        e.to.toLowerCase().includes(q) ||
        e.subject.toLowerCase().includes(q) ||
        e.preview.toLowerCase().includes(q)
    );
  }, [emails, query]);

  return (
    <>
      <header className="bg-white border-b border-gray-200 px-8 py-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Sent</h1>
            <p className="text-sm text-gray-500">
              Successfully delivered emails ({emails.length})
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
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search sent emails…"
            className="w-full pl-10 pr-4 py-3 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-gray-700 placeholder-gray-400"
          />
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
          {loading ? (
            <div className="px-6 py-16 text-center text-sm text-gray-400">
              Loading…
            </div>
          ) : filtered.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <Send className="w-10 h-10 text-gray-300 mx-auto mb-3" />
              <p className="text-sm text-gray-500">
                {query ? "No sent emails match your search." : "No sent emails yet."}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {filtered.map((email) => (
                <div
                  key={email.id}
                  className="px-6 py-4 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-9 h-9 rounded-full bg-green-50 text-green-600 flex items-center justify-center shrink-0">
                      <Check className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-1 flex-wrap">
                        <span className="text-sm text-gray-600">
                          To:{" "}
                          <span className="font-semibold text-gray-900">
                            {email.to}
                          </span>
                        </span>
                        <span className="px-2.5 py-0.5 bg-gray-100 text-gray-600 text-xs rounded-full">
                          {email.time}
                        </span>
                      </div>
                      <h3 className="text-sm font-semibold text-gray-900 truncate">
                        {email.subject}
                      </h3>
                      <p className="text-sm text-gray-500 truncate">
                        {email.preview}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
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
      <Sent />
    </AppShell>
  );
}
