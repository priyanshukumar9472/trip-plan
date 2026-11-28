import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { extractErrorMessage } from "../api/client";
import { Mail, Lock, Eye, EyeOff, Sparkles, ArrowRight } from "lucide-react";

export default function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleDemoFill = () => {
    setEmail("aarav.demo@smartsplit.local");
    setPassword("DemoPass123!");
    setError("");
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
          <p className="text-xs text-slate-500 mt-1">Split. Track. Settle. Smart Travel & Group Expenses</p>
        </div>

        {/* Card Form */}
        <div className="bg-white rounded-3xl shadow-[0_4px_20px_rgba(0,0,0,0.04)] border border-gray-100 p-6 sm:p-8">
          {/* Sign In / Sign Up Segmented Switcher */}
          <div className="flex bg-slate-100 p-1 rounded-xl mb-6 text-xs font-bold">
            <button
              type="button"
              className="flex-1 py-2 text-center rounded-lg bg-white text-indigo-600 shadow-xs cursor-default"
            >
              Sign In
            </button>
            <Link
              to="/signup"
              className="flex-1 py-2 text-center rounded-lg text-slate-500 hover:text-slate-900 transition-colors"
            >
              Sign Up
            </Link>
          </div>

          <div className="mb-5">
            <h2 className="text-lg font-bold text-slate-900">Welcome back</h2>
            <p className="text-xs text-slate-500 mt-0.5">Enter your credentials to access your trips and expenses</p>
          </div>

          {error && (
            <div className="mb-4 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl p-3 flex items-start gap-2">
              <span className="shrink-0 font-bold">Error:</span>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Email Address *
              </label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-3 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="name@example.com"
                  className="w-full pl-9.5 pr-3.5 py-2.5 border border-gray-300 rounded-xl text-xs outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Password *
                </label>
                <Link
                  to="/forgot-password"
                  className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-700 hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-3 text-slate-400" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="••••••••"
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
              disabled={loading}
              className="w-full mt-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl py-3 text-xs shadow-md shadow-indigo-600/20 transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? (
                <span>Signing in...</span>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight size={15} />
                </>
              )}
            </button>
          </form>

          {/* Quick Demo Fill Button */}
          <div className="mt-5 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={handleDemoFill}
              className="w-full py-2.5 px-3 border border-dashed border-indigo-200 hover:border-indigo-400 bg-indigo-50/40 hover:bg-indigo-50 text-indigo-700 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Sparkles size={14} className="text-indigo-600" /> Quick-Fill Demo Account (Aarav Sharma)
            </button>
          </div>

          <p className="text-center text-xs text-slate-500 mt-5">
            Don't have an account?{" "}
            <Link to="/signup" className="font-bold text-indigo-600 hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
