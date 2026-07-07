import { Check, Clock, Loader2 } from "lucide-react";

const STYLES: Record<string, { cls: string; icon: React.ReactNode; label: string }> = {
  sent: {
    cls: "bg-green-50 text-green-700 border-green-200",
    icon: <Check className="w-3 h-3" />,
    label: "Sent",
  },
  sending: {
    cls: "bg-blue-50 text-blue-700 border-blue-200",
    icon: <Loader2 className="w-3 h-3 animate-spin" />,
    label: "Sending",
  },
  scheduled: {
    cls: "bg-orange-50 text-orange-700 border-orange-200",
    icon: <Clock className="w-3 h-3" />,
    label: "Scheduled",
  },
  pending: {
    cls: "bg-gray-100 text-gray-600 border-gray-200",
    icon: <Clock className="w-3 h-3" />,
    label: "Pending",
  },
};

export default function StatusBadge({ status }: { status: string }) {
  const s = STYLES[status] ?? STYLES.pending;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-full border ${s.cls}`}
    >
      {s.icon}
      {s.label}
    </span>
  );
}
