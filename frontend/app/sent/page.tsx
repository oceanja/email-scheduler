'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Clock, Send, Filter, RefreshCw, Star, ChevronDown } from 'lucide-react';
import { useSession } from 'next-auth/react';

export default function EmailSentPage() {
  const { data: session } = useSession();
  const [emails, setEmails] = useState<any[]>([]);

  const name = session?.user?.name || '—';
  const email = session?.user?.email || '—';

  const initials = name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  useEffect(() => {
    const fetchSentEmails = async () => {
      try {
        const res = await fetch('http://localhost:4000/api/email/sent');
        const data = await res.json();
        setEmails(data);
      } catch (err) {
        console.error('Failed to fetch sent emails', err);
      }
    };

    fetchSentEmails();
  }, []);

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <div className="w-64 bg-white border-r border-gray-200 flex flex-col">
        <div className="p-6">
          <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-gray-800 to-gray-600 bg-clip-text text-transparent">
            ONE
          </h1>
        </div>

        <div className="px-4 mb-4">
          <div className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 cursor-pointer transition-colors">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-400 to-pink-500 flex items-center justify-center text-white font-semibold">
              {initials}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-gray-900">
                {name}
              </p>
              <p className="text-xs text-gray-500 truncate">
                {email}
              </p>
            </div>
            <ChevronDown className="w-4 h-4 text-gray-400" />
          </div>
        </div>

        <div className="px-4 mb-6">
          <button className="w-full py-3 bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-semibold rounded-xl shadow-lg">
            Compose
          </button>
        </div>

        <div className="flex-1 px-4 overflow-y-auto">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-3 mb-2">
            Core
          </p>

          <nav className="space-y-1">
            <Link href="/dashboard">
              <button className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-gray-600 hover:bg-gray-100 font-medium">
                <Clock className="w-4 h-4" />
                Scheduled
              </button>
            </Link>

            <button className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg bg-emerald-50 text-emerald-700 font-medium">
              <div className="flex items-center gap-3">
                <Send className="w-4 h-4" />
                Sent
              </div>
              <span className="text-xs bg-white px-2 py-0.5 rounded-full">
                {emails.length}
              </span>
            </button>
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        <div className="bg-white border-b border-gray-200 px-6 py-4">
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <input
                type="text"
                placeholder="Search"
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <Filter className="w-5 h-5 text-gray-600" />
            <RefreshCw className="w-5 h-5 text-gray-600" />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-gray-100">
          {emails.map((email) => (
            <div
              key={email.id}
              className="px-6 py-4 hover:bg-gray-50 cursor-pointer group"
            >
              <div className="flex items-start gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-sm text-gray-600">
                      To:{' '}
                      <span className="font-semibold text-gray-900">
                        {email.to}
                      </span>
                    </span>
                    <span className="px-2.5 py-1 bg-gray-100 text-gray-700 text-xs rounded-full">
                      {email.time}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-gray-900">
                    {email.subject}
                  </h3>
                  <p className="text-sm text-gray-500 truncate">
                    {email.preview}
                  </p>
                </div>
                <Star className="w-5 h-5 text-gray-400 hover:text-yellow-400 opacity-0 group-hover:opacity-100" />
              </div>
            </div>
          ))}

          {emails.length === 0 && (
            <div className="px-6 py-10 text-center text-sm text-gray-500">
              No sent emails yet
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
