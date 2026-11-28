import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api, { extractErrorMessage } from "../api/client";
import { Lock, Eye, EyeOff, ArrowLeft, KeyRound } from "lucide-react";

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);
    try {
      const res = await api.post("/auth/reset-password", { token, password });
      setMessage(res.data?.message || "Password reset successfully! You can now sign in.");
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F4F6FC] px-4 py-8">
      <div className="w-full max-w-md">
        {/* Brand Header */}
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-[#151736] shadow-md flex items-center justify-center p-2.5 mx-auto mb-3">
            <svg viewBox="0 0 36 36" fill="none" className="w-full h-full">
              <rect x="4" y="4" width="22" height="28" rx="4" fill="#3B82F6" />
              <path d="M9 10h12M9 15h12M9 20h8" stroke="white" strokeWidth="2" strokeLinecap="round" />
              <circle cx="26" cy="24" r="7" fill="#6366F1" />
              <path d="M23 23a2 2 0 104 0 2 2 0 00-4 0zM21 28c0-1.5 2-2.5 5-2.5s5 1 5 2.5" fill="white" />
            </svg>
          </div>
          <h1 className="font-display text-2xl font-black text-slate-900 tracking-tight">SmartSplit</h1>
          <p className="text-xs text-slate-500 mt-1">Set a new account password</p>
        </div>

        <div className="bg-white rounded-3xl shadow-[0_4px_20px_rgba(0,0,0,0.04)] border border-gray-100 p-6 sm:p-8 space-y-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Set New Password</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Enter a secure password for your SmartSplit account.
            </p>
          </div>

          {!token && (
            <div className="bg-amber-50 border border-amber-200 text-amber-900 text-xs rounded-xl p-3">
              Missing reset token in URL. Please click the link received in your reset email.
            </div>
          )}

          {message && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl p-3.5 space-y-2">
              <p>{message}</p>
              <Link
                to="/signin"
                className="inline-block font-bold text-emerald-900 underline hover:no-underline"
              >
                Click here to Sign In now →
              </Link>
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl p-3 flex items-start gap-2">
              <span className="shrink-0 font-bold">Error:</span>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                New Password *
              </label>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-3 text-slate-400" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={8}
                  placeholder="Min 8 chars, 1 letter + 1 number"
                  className="w-full pl-9.5 pr-10 py-2.5 border border-gray-300 rounded-xl text-xs outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer p-0.5"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !token}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl py-3 text-xs shadow-md shadow-indigo-600/20 transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? (
                <span>Updating password...</span>
              ) : (
                <>
                  <KeyRound size={15} />
                  <span>Update Password</span>
                </>
              )}
            </button>
          </form>

          <div className="pt-2 text-center">
            <Link
              to="/signin"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-800 hover:underline"
            >
              <ArrowLeft size={14} /> Back to Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
