'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { ArrowLeft, Star, Trash2 } from 'lucide-react';

export default function EmailOpenPage() {
  const router = useRouter();
  const { id } = useParams();

  const [email, setEmail] = useState<any>(null);

  useEffect(() => {
    const fetchEmail = async () => {
      try {
        const res = await fetch('http://localhost:4000/api/email/scheduled');
        const data = await res.json();

        const found = data.find((e: any) => e.id === id);
        setEmail(found);
      } catch (err) {
        console.error('Failed to fetch email', err);
      }
    };

    fetchEmail();
  }, [id]);

  if (!email) {
    return <div className="p-6">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.back()}
            className="p-2 hover:bg-gray-100 rounded-lg transition"
          >
            <ArrowLeft className="w-5 h-5 text-gray-600" />
          </button>

          <h1 className="text-lg font-semibold text-gray-900">
            {email.subject}
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <button className="p-2 hover:bg-gray-100 rounded-lg transition">
            <Star className="w-5 h-5 text-gray-400 hover:text-yellow-400" />
          </button>

          <button className="p-2 hover:bg-gray-100 rounded-lg transition">
            <Trash2 className="w-5 h-5 text-gray-400 hover:text-red-500" />
          </button>

          <img
            src="https://i.pravatar.cc/40"
            alt="avatar"
            className="w-8 h-8 rounded-full"
          />
        </div>
      </div>

      {/* Email Body */}
      <div className="max-w-4xl mx-auto px-6 py-8 bg-white mt-6 rounded-xl shadow-sm">
        {/* Sender */}
        <div className="flex items-center gap-4 mb-6">
          <div className="w-10 h-10 rounded-full bg-green-500 flex items-center justify-center text-white font-semibold">
            A
          </div>

          <div className="flex-1">
            <p className="font-semibold text-gray-900">
              Scheduled Email
              <span className="text-gray-500 font-normal ml-2">
                &lt;no-reply@domain.io&gt;
              </span>
            </p>
            <p className="text-sm text-gray-500">
              To: {email.recipients.map((r: any) => r.email).join(', ')}
            </p>
          </div>

          <p className="text-sm text-gray-400">
            {new Date(email.startTime).toLocaleString()}
          </p>
        </div>

        {/* Content */}
        <div className="space-y-4 text-gray-800 whitespace-pre-line">
          {email.body}
        </div>
      </div>
    </div>
  );
}
