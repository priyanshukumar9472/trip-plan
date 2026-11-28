import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import api, { extractErrorMessage } from "../api/client";

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const [name, setName] = useState(user?.name || "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwMsg, setPwMsg] = useState("");
  const [pwErr, setPwErr] = useState("");
  const [pwSaving, setPwSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true); setError(""); setMessage("");
    try {
      await api.patch("/users/me", { name });
      await refreshUser();
      setMessage("Profile updated!");
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handlePassword = async (e) => {
    e.preventDefault();
    setPwSaving(true); setPwErr(""); setPwMsg("");
    try {
      await api.patch("/users/me/password", { current_password: currentPassword, new_password: newPassword });
      setPwMsg("Password updated!");
      setCurrentPassword(""); setNewPassword("");
    } catch (err) {
      setPwErr(extractErrorMessage(err));
    } finally {
      setPwSaving(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <h1 className="font-display text-2xl font-bold text-[#0F172A]">Profile</h1>

      <form onSubmit={handleSave} className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 space-y-4">
        <h2 className="font-semibold text-lg">Account Info</h2>
        {message && <div className="bg-emerald-50 text-emerald-600 text-sm rounded-lg p-3">{message}</div>}
        {error && <div className="bg-red-50 text-red-600 text-sm rounded-lg p-3">{error}</div>}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
          <input value={user?.email || ""} disabled className="w-full border border-gray-200 bg-gray-50 rounded-lg px-3 py-2 text-sm text-gray-500" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} required minLength={2}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none" />
        </div>
        <button type="submit" disabled={saving} className="bg-emerald-500 hover:bg-emerald-600 text-white font-medium rounded-lg px-4 py-2 text-sm disabled:opacity-50">
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </form>

      <form onSubmit={handlePassword} className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 space-y-4">
        <h2 className="font-semibold text-lg">Change Password</h2>
        {pwMsg && <div className="bg-emerald-50 text-emerald-600 text-sm rounded-lg p-3">{pwMsg}</div>}
        {pwErr && <div className="bg-red-50 text-red-600 text-sm rounded-lg p-3">{pwErr}</div>}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Current Password</label>
          <input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
          <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required minLength={8}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none" />
        </div>
        <button type="submit" disabled={pwSaving} className="bg-emerald-500 hover:bg-emerald-600 text-white font-medium rounded-lg px-4 py-2 text-sm disabled:opacity-50">
          {pwSaving ? "Updating..." : "Update Password"}
        </button>
      </form>
    </div>
  );
}
