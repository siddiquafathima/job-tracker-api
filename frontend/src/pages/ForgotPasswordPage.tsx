import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { forgotPassword } from "../api/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [devToken, setDevToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const data = await forgotPassword(email);
      setSubmitted(true);
      // Dev-only: this project has no email service wired up, so the
      // reset token is surfaced directly here instead of being emailed.
      // See README for why.
      setDevToken(data.devOnlyResetToken || null);
    } catch (err: any) {
      setError(err.response?.data?.error || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
        className="w-full max-w-sm bg-white p-8 rounded-xl shadow-lg border border-slate-200"
      >
        <h1 className="text-xl font-semibold text-slate-900 mb-1">Reset your password</h1>
        <p className="text-sm text-slate-500 mb-6">
          Enter your email and we'll generate a reset link.
        </p>

        <AnimatePresence mode="wait">
          {!submitted ? (
            <motion.form
              key="form"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onSubmit={handleSubmit}
              className="space-y-4"
            >
              <input
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-slate-400"
              />

              {error && <p className="text-sm text-red-600">{error}</p>}

              <motion.button
                type="submit"
                disabled={loading}
                whileHover={{ scale: loading ? 1 : 1.02 }}
                whileTap={{ scale: loading ? 1 : 0.98 }}
                className="w-full bg-slate-900 text-white py-2 rounded-md text-sm font-medium hover:bg-slate-800 disabled:opacity-50"
              >
                {loading ? "Sending..." : "Send reset link"}
              </motion.button>
            </motion.form>
          ) : (
            <motion.div
              key="confirmation"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-3"
            >
              <p className="text-sm text-slate-700">
                If an account with that email exists, a reset link has been generated.
              </p>

              {devToken && (
                <div className="bg-amber-50 border border-amber-200 rounded-md p-3">
                  <p className="text-xs text-amber-800 font-medium mb-2">
                    Dev mode — no email service configured, so here's your reset link directly:
                  </p>
                  <Link
                    to={`/reset-password?token=${devToken}`}
                    className="text-xs text-blue-600 hover:underline break-all"
                  >
                    Click here to reset your password →
                  </Link>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        <Link
          to="/login"
          className="mt-4 text-sm text-slate-500 hover:text-slate-700 w-full text-center block transition-colors"
        >
          Back to sign in
        </Link>
      </motion.div>
    </div>
  );
}
