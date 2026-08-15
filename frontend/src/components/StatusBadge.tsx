import type { ApplicationStatus } from "../api/client";

const STYLES: Record<ApplicationStatus, string> = {
  APPLIED: "bg-blue-100 text-blue-700",
  INTERVIEW: "bg-amber-100 text-amber-700",
  OFFER: "bg-green-100 text-green-700",
  REJECTED: "bg-red-100 text-red-700",
};

export default function StatusBadge({ status }: { status: ApplicationStatus }) {
  return (
    <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${STYLES[status]}`}>
      {status}
    </span>
  );
}
