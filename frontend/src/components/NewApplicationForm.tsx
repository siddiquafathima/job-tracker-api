import { useState } from "react";
import type { FormEvent } from "react";
import { createApplication } from "../api/client";
import type { ApplicationStatus } from "../api/client";

export default function NewApplicationForm({ onCreated }: { onCreated: () => void }) {
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState<ApplicationStatus>("APPLIED");
  const [appliedDate, setAppliedDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await createApplication({ company, role, status, appliedDate, notes });
      setCompany("");
      setRole("");
      setStatus("APPLIED");
      setNotes("");
      onCreated();
    } catch (err: any) {
      setError(err.response?.data?.error || "Failed to create application");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white p-5 rounded-lg border border-slate-200 space-y-3">
      <h2 className="text-sm font-semibold text-slate-900">Add application</h2>

      <div className="grid grid-cols-2 gap-3">
        <input
          placeholder="Company"
          required
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          className="px-3 py-2 border border-slate-300 rounded-md text-sm"
        />
        <input
          placeholder="Role"
          required
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className="px-3 py-2 border border-slate-300 rounded-md text-sm"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as ApplicationStatus)}
          className="px-3 py-2 border border-slate-300 rounded-md text-sm"
        >
          <option value="APPLIED">Applied</option>
          <option value="INTERVIEW">Interview</option>
          <option value="OFFER">Offer</option>
          <option value="REJECTED">Rejected</option>
        </select>
        <input
          type="date"
          required
          value={appliedDate}
          onChange={(e) => setAppliedDate(e.target.value)}
          className="px-3 py-2 border border-slate-300 rounded-md text-sm"
        />
      </div>

      <textarea
        placeholder="Notes (optional)"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        rows={2}
        className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
      />

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={submitting}
        className="bg-slate-900 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-slate-800 disabled:opacity-50"
      >
        {submitting ? "Adding..." : "Add application"}
      </button>
    </form>
  );
}
