'use client'
import React, { useState } from 'react';
import {
  ArrowLeft,
  Paperclip,
  Clock,
  ChevronDown,
  Undo,
  Redo,
  Bold,
  Italic,
  Underline,
  AlignLeft,
  List,
  ListOrdered,
  Quote,
  X,
  Upload
} from 'lucide-react';

export default function ComposeEmail() {
  const [recipients, setRecipients] = useState<string[]>([]);
  const [recipientInput, setRecipientInput] = useState('recipient@example.com');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [delay, setDelay] = useState('');
  const [hourlyLimit, setHourlyLimit] = useState('');
  const [fileError, setFileError] = useState<string | null>(null);

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const addRecipient = (email: string) => {
    if (email && emailRegex.test(email) && !recipients.includes(email)) {
      setRecipients((prev) => [...prev, email]);
      setRecipientInput('');
    }
  };

  const removeRecipient = (email: string) => {
    setRecipients(recipients.filter((r) => r !== email));
  };

  const handleFileUpload = (file: File) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;

        const emails = text
          .split(/[\n,]/)
          .map((e) => e.trim())
          .filter((e) => emailRegex.test(e));

        setRecipients((prev) => {
          const merged = new Set([...prev, ...emails]);
          return Array.from(merged);
        });

        setFileError(null);
      } catch {
        setFileError('Failed to parse file');
      }
    };

    reader.readAsText(file);
  };

  const handleScheduleEmail = async () => {
    // ---------- FRONTEND VALIDATION ----------
    if (!subject.trim()) {
      alert('Subject is required');
      return;
    }

    if (!body.trim()) {
      alert('Email body is required');
      return;
    }

    if (recipients.length === 0) {
      alert('Please add at least one recipient');
      return;
    }

    const invalidEmail = recipients.find((e) => !emailRegex.test(e));
    if (invalidEmail) {
      alert(`Invalid email detected: ${invalidEmail}`);
      return;
    }

    const delayNum = Number(delay);
    if (isNaN(delayNum) || delayNum < 0) {
      alert('Delay must be a valid non-negative number');
      return;
    }

    const hourlyLimitNum = Number(hourlyLimit);
    if (isNaN(hourlyLimitNum) || hourlyLimitNum <= 0) {
      alert('Hourly limit must be greater than 0');
      return;
    }

    // ---------- API CALL ----------
    try {
      const res = await fetch('http://localhost:4000/api/email/schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: subject.trim(),
          body: body.trim(),
          emails: recipients,
          startTime: new Date().toISOString(),
          delayBetweenEmails: delayNum,
          hourlyLimit: hourlyLimitNum,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || 'Failed');

      alert('Email scheduled successfully');
    } catch (err) {
      console.error(err);
      alert('Scheduling failed');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-200">

          {/* Header */}
          <div className="border-b border-gray-200 px-8 py-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                  <ArrowLeft className="w-5 h-5 text-gray-600" />
                </button>
                <h1 className="text-xl font-semibold text-gray-900">
                  Compose New Email
                </h1>
              </div>

              <div className="flex items-center gap-3">
                <button className="p-2.5 hover:bg-gray-100 rounded-lg transition-colors">
                  <Paperclip className="w-5 h-5 text-emerald-600" />
                </button>

                <button className="p-2.5 hover:bg-gray-100 rounded-lg transition-colors">
                  <Clock className="w-5 h-5 text-emerald-600" />
                </button>

                <button
                  onClick={handleScheduleEmail}
                  className="px-6 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-semibold rounded-lg shadow-lg shadow-emerald-200 hover:shadow-xl transition-all"
                >
                  Send Later
                </button>
              </div>
            </div>
          </div>

          {/* Form */}
          <div className="px-8 py-6">

            {/* From */}
            <div className="flex items-center py-4 border-b border-gray-100">
              <label className="w-24 text-sm font-medium text-gray-700">From</label>
              <span className="text-sm text-gray-900">oceanjayant629@gmail.com</span>
              <ChevronDown className="ml-2 w-4 h-4 text-gray-400" />
            </div>

            {/* To */}
            <div className="flex items-start py-4 border-b border-gray-100">
              <label className="w-24 text-sm font-medium text-gray-700 pt-2">To</label>
              <div className="flex-1">
                <div className="flex flex-wrap gap-2">
                  {recipients.map((email) => (
                    <span
                      key={email}
                      className="flex items-center gap-2 px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-full text-sm font-medium border border-emerald-200"
                    >
                      {email}
                      <button
                        onClick={() => removeRecipient(email)}
                        className="hover:bg-emerald-100 rounded-full p-0.5 transition-colors"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                  <input
                    value={recipientInput}
                    onChange={(e) => setRecipientInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addRecipient(recipientInput);
                      }
                    }}
                    placeholder="recipient@example.com"
                    className="min-w-[220px] text-sm text-gray-500 focus:outline-none placeholder-gray-400"
                  />
                </div>

                <input
                  type="file"
                  accept=".csv,.txt"
                  id="email-upload"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.[0]) {
                      handleFileUpload(e.target.files[0]);
                    }
                  }}
                />

                <button
                  onClick={() =>
                    document.getElementById('email-upload')?.click()
                  }
                  className="text-sm text-emerald-600 hover:text-emerald-700 font-medium mt-2 flex items-center gap-2 transition-colors"
                >
                  <Upload className="w-4 h-4" />
                  Upload List
                </button>

                {fileError && (
                  <p className="text-sm text-red-500 mt-1">{fileError}</p>
                )}
              </div>
            </div>

            {/* Subject */}
            <div className="flex items-center py-4 border-b border-gray-100">
              <label className="w-24 text-sm font-medium text-gray-700">Subject</label>
              <input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Subject"
                className="flex-1 text-sm text-gray-700 focus:outline-none placeholder-gray-400"
              />
            </div>

            {/* Delay & Limit */}
            <div className="flex gap-6 py-4 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <label className="text-sm font-medium text-gray-700">
                  Delay between 2 emails
                </label>
                <input
                  placeholder="00"
                  value={delay}
                  onChange={(e) => setDelay(e.target.value)}
                  className="w-20 px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
                />
              </div>
              <div className="flex items-center gap-3">
                <label className="text-sm font-medium text-gray-700">
                  Hourly Limit
                </label>
                <input
                  placeholder="00"
                  value={hourlyLimit}
                  onChange={(e) => setHourlyLimit(e.target.value)}
                  className="w-20 px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
                />
              </div>
            </div>

            {/* Body */}
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Type Your Reply..."
              className="w-full min-h-64 py-6 text-sm text-gray-700 resize-none focus:outline-none placeholder-gray-400"
            />

            {/* Toolbar */}
            <div className="flex gap-1 border-t border-gray-100 pt-4">
              {[Undo, Redo, Bold, Italic, Underline, AlignLeft, List, ListOrdered, Quote].map(
                (Icon, i) => (
                  <button key={i} className="p-2 hover:bg-gray-100 rounded transition-colors">
                    <Icon className="w-4 h-4 text-gray-600" />
                  </button>
                )
              )}
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
