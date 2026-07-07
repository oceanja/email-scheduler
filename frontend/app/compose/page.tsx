"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  ArrowLeft,
  Upload,
  X,
  Send,
  Clock,
  Users,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import AppShell from "../../components/AppShell";
import { api } from "../../lib/api";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const inputCls =
  "w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all";

type Notice = { type: "error" | "success"; text: string } | null;

function Compose() {
  const { data: session } = useSession();
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const [recipients, setRecipients] = useState<string[]>([]);
  const [recipientInput, setRecipientInput] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [startTime, setStartTime] = useState("");
  const [delay, setDelay] = useState("5");
  const [hourlyLimit, setHourlyLimit] = useState("100");
  const [notice, setNotice] = useState<Notice>(null);
  const [submitting, setSubmitting] = useState(false);

  const addRecipient = (raw: string) => {
    const email = raw.trim();
    if (!email) return;
    if (!emailRegex.test(email)) {
      setNotice({ type: "error", text: `Invalid email: ${email}` });
      return;
    }
    setRecipients((prev) => (prev.includes(email) ? prev : [...prev, email]));
    setRecipientInput("");
    setNotice(null);
  };

  const removeRecipient = (email: string) =>
    setRecipients((prev) => prev.filter((r) => r !== email));

  const handleFileUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = (e.target?.result as string) || "";
      const parsed = text
        .split(/[\n,;\s]+/)
        .map((s) => s.trim())
        .filter((s) => emailRegex.test(s));

      if (parsed.length === 0) {
        setNotice({ type: "error", text: "No valid emails found in file." });
        return;
      }
      setRecipients((prev) => Array.from(new Set([...prev, ...parsed])));
      setNotice({ type: "success", text: `Added ${parsed.length} email(s) from file.` });
    };
    reader.onerror = () => setNotice({ type: "error", text: "Failed to read file." });
    reader.readAsText(file);
  };

  const delayNum = Number(delay);
  const limitNum = Number(hourlyLimit);

  const validation = useMemo(() => {
    if (!subject.trim()) return "Subject is required";
    if (!body.trim()) return "Email body is required";
    if (recipients.length === 0) return "Add at least one recipient";
    if (isNaN(delayNum) || delayNum < 0) return "Delay must be a non-negative number";
    if (isNaN(limitNum) || limitNum <= 0) return "Hourly limit must be greater than 0";
    return null;
  }, [subject, body, recipients, delayNum, limitNum]);

  const handleSubmit = async () => {
    if (validation) {
      setNotice({ type: "error", text: validation });
      return;
    }
    setSubmitting(true);
    setNotice(null);
    try {
      await api.schedule({
        subject: subject.trim(),
        body: body.trim(),
        emails: recipients,
        startTime: startTime
          ? new Date(startTime).toISOString()
          : new Date().toISOString(),
        delayBetweenEmails: delayNum,
        hourlyLimit: limitNum,
        userEmail: session?.user?.email ?? null,
        userName: session?.user?.name ?? null,
      });
      setNotice({ type: "success", text: "Scheduled! Redirecting…" });
      setTimeout(() => router.push("/dashboard"), 700);
    } catch (err) {
      setNotice({
        type: "error",
        text: err instanceof Error ? err.message : "Scheduling failed",
      });
      setSubmitting(false);
    }
  };

  return (
    <>
      <header className="bg-white border-b border-gray-200 px-8 py-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push("/dashboard")}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ArrowLeft className="w-5 h-5 text-gray-600" />
            </button>
            <h1 className="text-lg font-semibold text-gray-900">Compose Email</h1>
          </div>
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 disabled:opacity-60 text-white font-semibold rounded-lg shadow-lg shadow-emerald-200 transition-all"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : startTime ? (
              <Clock className="w-4 h-4" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            {startTime ? "Schedule" : "Send Now"}
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-8">
        <div className="max-w-3xl mx-auto">
          {notice && (
            <div
              className={`mb-5 flex items-center gap-2 px-4 py-3 rounded-xl text-sm ${
                notice.type === "error"
                  ? "bg-red-50 text-red-700 border border-red-200"
                  : "bg-green-50 text-green-700 border border-green-200"
              }`}
            >
              {notice.type === "error" ? (
                <AlertCircle className="w-4 h-4 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              )}
              {notice.text}
            </div>
          )}

          <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
            {/* From */}
            <Row label="From">
              <span className="text-sm text-gray-900">
                {session?.user?.email ?? "you@example.com"}
              </span>
            </Row>

            {/* Recipients */}
            <Row label="To" align="start">
              <div className="flex-1">
                <div className="flex flex-wrap gap-2 items-center">
                  {recipients.map((email) => (
                    <span
                      key={email}
                      className="flex items-center gap-1.5 pl-3 pr-2 py-1 bg-emerald-50 text-emerald-700 rounded-full text-sm font-medium border border-emerald-200"
                    >
                      {email}
                      <button
                        onClick={() => removeRecipient(email)}
                        className="hover:bg-emerald-100 rounded-full p-0.5"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                  <input
                    value={recipientInput}
                    onChange={(e) => setRecipientInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === ",") {
                        e.preventDefault();
                        addRecipient(recipientInput);
                      }
                    }}
                    onBlur={() => recipientInput && addRecipient(recipientInput)}
                    placeholder="Add recipient & press Enter"
                    className="flex-1 min-w-[220px] text-sm text-gray-700 focus:outline-none placeholder-gray-400 py-1"
                  />
                </div>

                <div className="flex items-center gap-4 mt-2">
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".csv,.txt"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files?.[0]) handleFileUpload(e.target.files[0]);
                      e.target.value = "";
                    }}
                  />
                  <button
                    onClick={() => fileRef.current?.click()}
                    className="text-sm text-emerald-600 hover:text-emerald-700 font-medium flex items-center gap-1.5"
                  >
                    <Upload className="w-4 h-4" />
                    Upload CSV / TXT
                  </button>
                  <span className="text-xs text-gray-400 flex items-center gap-1">
                    <Users className="w-3 h-3" />
                    {recipients.length} recipient{recipients.length === 1 ? "" : "s"}
                  </span>
                </div>
              </div>
            </Row>

            {/* Subject */}
            <Row label="Subject">
              <input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Subject"
                className="flex-1 text-sm text-gray-700 focus:outline-none placeholder-gray-400"
              />
            </Row>

            {/* Scheduling controls */}
            <div className="px-6 py-4 border-b border-gray-100 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Field label="Start time">
                <input
                  type="datetime-local"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className={inputCls}
                />
                <span className="text-[11px] text-gray-400">Empty = send now</span>
              </Field>
              <Field label="Delay between emails (sec)">
                <input
                  type="number"
                  min={0}
                  value={delay}
                  onChange={(e) => setDelay(e.target.value)}
                  className={inputCls}
                />
              </Field>
              <Field label="Hourly limit">
                <input
                  type="number"
                  min={1}
                  value={hourlyLimit}
                  onChange={(e) => setHourlyLimit(e.target.value)}
                  className={inputCls}
                />
              </Field>
            </div>

            {/* Body */}
            <div className="px-6 py-4">
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Write your message…"
                className="w-full min-h-64 text-sm text-gray-700 resize-y focus:outline-none placeholder-gray-400"
              />
              <p className="text-xs text-gray-400 text-right">
                {body.length} characters
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function Row({
  label,
  children,
  align = "center",
}: {
  label: string;
  children: React.ReactNode;
  align?: "center" | "start";
}) {
  return (
    <div
      className={`flex ${
        align === "start" ? "items-start" : "items-center"
      } gap-4 px-6 py-4 border-b border-gray-100`}
    >
      <label className="w-20 text-sm font-medium text-gray-500 pt-1">{label}</label>
      {children}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs font-medium text-gray-500">{label}</label>
      {children}
    </div>
  );
}

export default function Page() {
  return (
    <AppShell>
      <Compose />
    </AppShell>
  );
}
