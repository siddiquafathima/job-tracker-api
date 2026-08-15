import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  fetchApplications,
  fetchStats,
  updateApplicationStatus,
  deleteApplicationById,
} from "../api/client";
import type { JobApplication, ApplicationStatus, Stats } from "../api/client";
import { useAuth } from "../context/AuthContext";
import StatusBadge from "../components/StatusBadge";
import NewApplicationForm from "../components/NewApplicationForm";

const STATUS_OPTIONS: (ApplicationStatus | "ALL")[] = ["ALL", "APPLIED", "INTERVIEW", "OFFER", "REJECTED"];

export default function DashboardPage() {
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [filter, setFilter] = useState<ApplicationStatus | "ALL">("ALL");
  const [loading, setLoading] = useState(true);
  const [celebrate, setCelebrate] = useState(false);
  const { email, logout } = useAuth();

  const load = useCallback(async () => {
    setLoading(true);
    const [apps, statsData] = await Promise.all([
      fetchApplications(filter === "ALL" ? undefined : filter),
      fetchStats(),
    ]);
    setApplications(apps);
    setStats(statsData);
    setLoading(false);
  }, [filter]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleStatusChange(id: number, status: ApplicationStatus) {
    await updateApplicationStatus(id, status);
    if (status === "OFFER") {
      setCelebrate(true);
      setTimeout(() => setCelebrate(false), 1400);
    }
    load();
  }

  async function handleDelete(id: number) {
    await deleteApplicationById(id);
    load();
  }

  return (
    <div className="min-h-screen bg-slate-50 relative overflow-hidden">
      <AnimatePresence>
        {celebrate && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 flex items-center justify-center pointer-events-none z-50"
          >
            <motion.div
              initial={{ scale: 0, rotate: -10 }}
              animate={{ scale: 1.2, rotate: 0 }}
              exit={{ scale: 0, opacity: 0 }}
              transition={{ type: "spring", stiffness: 260, damping: 12 }}
              className="text-7xl"
            >
              🎉
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.header
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between"
      >
        <h1 className="text-lg font-semibold text-slate-900">Job Application Tracker</h1>
        <div className="flex items-center gap-4">
          <span className="text-sm text-slate-500">{email}</span>
          <button onClick={logout} className="text-sm text-slate-500 hover:text-slate-700 transition-colors">
            Sign out
          </button>
        </div>
      </motion.header>

      <main className="max-w-4xl mx-auto px-6 py-8 space-y-6">
        {stats && (
          <div className="grid grid-cols-5 gap-3">
            <StatCard label="Total" value={stats.total} delay={0} />
            <StatCard label="Applied" value={stats.byStatus.APPLIED} delay={0.05} />
            <StatCard label="Interview" value={stats.byStatus.INTERVIEW} delay={0.1} />
            <StatCard label="Offer" value={stats.byStatus.OFFER} delay={0.15} accent="text-green-600" />
            <StatCard label="Rejected" value={stats.byStatus.REJECTED} delay={0.2} accent="text-red-500" />
          </div>
        )}

        <NewApplicationForm onCreated={load} />

        <div className="flex gap-2">
          {STATUS_OPTIONS.map((s) => (
            <motion.button
              key={s}
              onClick={() => setFilter(s)}
              whileTap={{ scale: 0.95 }}
              className={`relative px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                filter === s
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-600 border-slate-300 hover:bg-slate-100"
              }`}
            >
              {s}
            </motion.button>
          ))}
        </div>

        <div className="bg-white rounded-lg border border-slate-200 divide-y divide-slate-100 min-h-[80px]">
          {loading ? (
            <p className="p-6 text-sm text-slate-400">Loading...</p>
          ) : applications.length === 0 ? (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="p-6 text-sm text-slate-400"
            >
              No applications yet — add your first one above 🚀
            </motion.p>
          ) : (
            <AnimatePresence initial={false}>
              {applications.map((app) => (
                <motion.div
                  key={app.id}
                  layout
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: 40, transition: { duration: 0.2 } }}
                  transition={{ duration: 0.25 }}
                  className="p-4 flex items-center justify-between gap-4"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-900">
                      {app.role} · {app.company}
                    </p>
                    <p className="text-xs text-slate-500">
                      Applied {new Date(app.applied_date).toLocaleDateString()}
                      {app.notes ? ` · ${app.notes}` : ""}
                    </p>
                  </div>
                  <select
                    value={app.status}
                    onChange={(e) => handleStatusChange(app.id, e.target.value as ApplicationStatus)}
                    className="text-xs border border-slate-300 rounded-md px-2 py-1"
                  >
                    <option value="APPLIED">Applied</option>
                    <option value="INTERVIEW">Interview</option>
                    <option value="OFFER">Offer</option>
                    <option value="REJECTED">Rejected</option>
                  </select>
                  <StatusBadge status={app.status} />
                  <motion.button
                    whileTap={{ scale: 0.9 }}
                    onClick={() => handleDelete(app.id)}
                    className="text-xs text-red-500 hover:text-red-700 transition-colors"
                  >
                    Delete
                  </motion.button>
                </motion.div>
              ))}
            </AnimatePresence>
          )}
        </div>
      </main>
    </div>
  );
}

function StatCard({
  label,
  value,
  delay,
  accent,
}: {
  label: string;
  value: number;
  delay: number;
  accent?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay, duration: 0.25 }}
      whileHover={{ y: -2 }}
      className="bg-white rounded-lg border border-slate-200 p-3 text-center shadow-sm"
    >
      <motion.p
        key={value}
        initial={{ scale: 1.3 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 15 }}
        className={`text-2xl font-semibold ${accent || "text-slate-900"}`}
      >
        {value}
      </motion.p>
      <p className="text-xs text-slate-500">{label}</p>
    </motion.div>
  );
}
