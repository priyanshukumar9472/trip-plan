import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api, { extractErrorMessage } from "../api/client";

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(""); setMessage(""); setLoading(true);
    try {
      const res = await api.post("/auth/reset-password", { token, password });
      setMessage(res.data?.message || "Password reset successfully!");
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] px-4">
      <div className="w-full max-w-md">
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 space-y-5">
          <h2 className="text-xl font-semibold text-center">Reset Password</h2>
          {!token && <div className="bg-yellow-50 text-yellow-700 text-sm rounded-lg p-3">Missing reset token. Please use the link from your email.</div>}
          {message && <div className="bg-emerald-50 text-emerald-600 text-sm rounded-lg p-3">{message} <Link to="/login" className="underline">Sign in now</Link></div>}
          {error && <div className="bg-red-50 text-red-600 text-sm rounded-lg p-3">{error}</div>}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8}
              placeholder="Min 8 chars, 1 letter + 1 number"
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 outline-none" />
          </div>
          <button type="submit" disabled={loading || !token} className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-medium rounded-lg py-2.5 text-sm disabled:opacity-50">
            {loading ? "Resetting..." : "Reset Password"}
          </button>
          <p className="text-center text-sm"><Link to="/login" className="text-emerald-600 hover:underline">Back to login</Link></p>
        </form>
      </div>
    </div>
  );
}
