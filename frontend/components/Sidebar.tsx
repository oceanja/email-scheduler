"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { Clock, Send, Plus, LogOut, Mail } from "lucide-react";
import { api } from "../lib/api";

export default function Sidebar() {
  const { data: session } = useSession();
  const pathname = usePathname();

  const [counts, setCounts] = useState<{ scheduled: number; sent: number }>({
    scheduled: 0,
    sent: 0,
  });

  // Lightweight independent fetch so counts are correct on every page.
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const jobs = await api.scheduled();
        if (!active) return;
        const sent = jobs.reduce(
          (n, j) => n + j.recipients.filter((r) => r.status === "sent").length,
          0
        );
        const scheduled = jobs.filter((j) => j.status !== "sent").length;
        setCounts({ scheduled, sent });
      } catch {
        /* ignore — sidebar counts are best-effort */
      }
    };
    load();
    const t = setInterval(load, 8000);
    return () => {
      active = false;
      clearInterval(t);
    };
  }, [pathname]);

  const name = session?.user?.name || "User";
  const email = session?.user?.email || "—";
  const initials = name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const navItem = (
    href: string,
    icon: React.ReactNode,
    label: string,
    count: number
  ) => {
    const active = pathname === href;
    return (
      <Link
        href={href}
        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg font-medium transition-colors ${
          active
            ? "bg-emerald-50 text-emerald-700"
            : "text-gray-600 hover:bg-gray-100"
        }`}
      >
        <div className="flex items-center gap-3">
          {icon}
          <span>{label}</span>
        </div>
        <span
          className={`text-xs px-2 py-0.5 rounded-full ${
            active ? "bg-white" : "bg-gray-100"
          }`}
        >
          {count}
        </span>
      </Link>
    );
  };

  return (
    <aside className="w-64 bg-white border-r border-gray-200 flex flex-col shrink-0">
      {/* Logo */}
      <div className="p-6 flex items-center gap-2">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center text-white">
          <Mail className="w-5 h-5" />
        </div>
        <h1 className="text-xl font-bold tracking-tight text-gray-900">
          MailFlow
        </h1>
      </div>

      {/* User */}
      <div className="px-4 mb-4">
        <div className="flex items-center gap-3 p-3 rounded-xl bg-gray-50">
          {session?.user?.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={session.user.image}
              alt="avatar"
              className="w-10 h-10 rounded-full"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-400 to-pink-500 flex items-center justify-center text-white font-semibold">
              {initials}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-gray-900 truncate">{name}</p>
            <p className="text-xs text-gray-500 truncate">{email}</p>
          </div>
        </div>
      </div>

      {/* Compose */}
      <div className="px-4 mb-6">
        <Link href="/compose">
          <button className="w-full flex items-center justify-center gap-2 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-semibold rounded-xl transition-all duration-200 shadow-lg shadow-emerald-200 hover:shadow-xl hover:-translate-y-0.5">
            <Plus className="w-4 h-4" />
            Compose
          </button>
        </Link>
      </div>

      {/* Nav */}
      <div className="flex-1 px-4 overflow-y-auto">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-3 mb-2">
          Core
        </p>
        <nav className="space-y-1">
          {navItem("/dashboard", <Clock className="w-4 h-4" />, "Scheduled", counts.scheduled)}
          {navItem("/sent", <Send className="w-4 h-4" />, "Sent", counts.sent)}
        </nav>
      </div>

      {/* Logout */}
      <div className="p-4 border-t border-gray-100">
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-gray-600 hover:bg-red-50 hover:text-red-600 font-medium transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </button>
      </div>
    </aside>
  );
}
