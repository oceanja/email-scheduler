'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Clock, Send, Filter, RefreshCw, Star, ChevronDown } from 'lucide-react';
import { useSession, signOut } from 'next-auth/react';
import { useRouter } from 'next/navigation';

export default function EmailInbox() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [emails, setEmails] = useState<any[]>([]);

  // 🔐 basic auth guard
  useEffect(() => {
    if (status === 'unauthenticated') {
      router.replace('/login');
    }
  }, [status, router]);

  useEffect(() => {
    const fetchScheduledEmails = async () => {
      try {
        const res = await fetch('http://localhost:4000/api/email/scheduled');
        const data = await res.json();
        setEmails(data);
      } catch (err) {
        console.error('Failed to fetch scheduled emails', err);
      }
    };

    fetchScheduledEmails();
  }, []);

  if (status === 'loading') return null;

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <div className="w-64 bg-white border-r border-gray-200 flex flex-col">
        {/* Logo */}
        <div className="p-6">
          <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-gray-800 to-gray-600 bg-clip-text text-transparent">
            ONE
          </h1>
        </div>

        {/* User Profile */}
        <div className="px-4 mb-4">
          <div className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 cursor-pointer transition-colors">
            {session?.user?.image ? (
              <img
                src={session.user.image}
                alt="avatar"
                className="w-10 h-10 rounded-full"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-400 to-pink-500 flex items-center justify-center text-white font-semibold">
                {session?.user?.name?.[0] || 'U'}
              </div>
            )}

            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-gray-900">
                {session?.user?.name}
              </p>
              <p className="text-xs text-gray-500 truncate">
                {session?.user?.email}
              </p>
            </div>

            <ChevronDown className="w-4 h-4 text-gray-400" />
          </div>

          {/* Logout (logic only, UI minimal) */}
          <button
            onClick={() => signOut({ callbackUrl: '/login' })}
            className="mt-2 w-full text-xs text-red-500 hover:underline text-left px-3"
          >
            Logout
          </button>
        </div>

        {/* Compose Button */}
        <div className="px-4 mb-6">
          <Link href="/compose">
            <button className="w-full py-3 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-semibold rounded-xl transition-all duration-200 shadow-lg shadow-emerald-200 hover:shadow-xl hover:-translate-y-0.5">
              Compose
            </button>
          </Link>
        </div>

        {/* Navigation */}
        <div className="flex-1 px-4 overflow-y-auto">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-3 mb-2">
            Core
          </p>

          <nav className="space-y-1">
            <button className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg bg-emerald-50 text-emerald-700 font-medium">
              <div className="flex items-center gap-3">
                <Clock className="w-4 h-4" />
                <span>Scheduled</span>
              </div>
              <span className="text-xs bg-white px-2 py-0.5 rounded-full">
                {emails.length}
              </span>
            </button>

            <Link
              href="/sent"
              className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg bg-emerald-50 text-emerald-700 font-medium transition-colors"
            >
              <div className="flex items-center gap-3">
                <Send className="w-4 h-4" />
                <span>Sent</span>
              </div>
              <span className="text-xs bg-white px-2 py-0.5 rounded-full">
                —
              </span>
            </Link>
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="bg-white border-b border-gray-200 px-6 py-4">
          <div className="flex items-center gap-4">
            <div className="flex-1 relative">
              <input
                type="text"
                placeholder="Search"
                className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-gray-700 placeholder-gray-400"
              />
            </div>
            <button className="p-2.5 hover:bg-gray-100 rounded-lg">
              <Filter className="w-5 h-5 text-gray-600" />
            </button>
            <button className="p-2.5 hover:bg-gray-100 rounded-lg">
              <RefreshCw className="w-5 h-5 text-gray-600" />
            </button>
          </div>
        </div>

        {/* Email List */}
        <div className="flex-1 overflow-y-auto">
          <div className="divide-y divide-gray-100">
            {emails.map((job) => {
              const firstRecipient = job.recipients?.[0];

              return (
                <Link href={`/email/${job.id}`} key={job.id}>
                  <div className="px-6 py-4 hover:bg-gray-50 cursor-pointer transition-colors group">
                    <div className="flex items-start gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 mb-2">
                          <span className="text-sm text-gray-600">
                            To:{' '}
                            <span className="font-semibold text-gray-900">
                              {firstRecipient?.email || '—'}
                            </span>
                          </span>

                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-orange-50 text-orange-700 text-xs font-medium rounded-full">
                            <Clock className="w-3 h-3" />
                            {new Date(job.startTime).toLocaleString()}
                          </span>
                        </div>

                        <h3 className="text-sm font-semibold text-gray-900 mb-1">
                          {job.subject}
                        </h3>

                        <p className="text-sm text-gray-500 truncate">
                          {job.body}
                        </p>
                      </div>

                      <button className="opacity-0 group-hover:opacity-100 transition-opacity p-1">
                        <Star className="w-5 h-5 text-gray-400 hover:text-yellow-400" />
                      </button>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
