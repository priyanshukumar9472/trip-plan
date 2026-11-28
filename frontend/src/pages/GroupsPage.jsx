import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { extractErrorMessage } from "../api/client";
import { formatCurrency, GROUP_TYPES } from "../utils/format";
import { Plus, Users, X, ArrowRight, Plane, Home as HomeIcon, Utensils, AlertCircle } from "lucide-react";

const AVATAR_COLORS = [
  "bg-blue-600",
  "bg-indigo-600",
  "bg-violet-600",
  "bg-emerald-600",
  "bg-amber-600",
  "bg-rose-600",
];

function getAvatarColor(name) {
  let hash = 0;
  for (let i = 0; i < (name || "").length; i++) {
    hash = (hash << 5) - hash + name.charCodeAt(i);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function getInitials(name) {
  if (!name) return "U";
  const parts = name.trim().split(" ");
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export default function GroupsPage() {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: "", description: "", group_type: "Hostel" });
  const [creating, setCreating] = useState(false);

  const fetchGroups = () => {
    setLoading(true);
    setError("");
    api
      .get("/groups")
      .then((r) => setGroups(r.data?.data?.groups || []))
      .catch((e) => setError(extractErrorMessage(e)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchGroups();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreating(true);
    setError("");
    try {
      await api.post("/groups", form);
      setShowCreate(false);
      setForm({ name: "", description: "", group_type: "Hostel" });
      fetchGroups();
      window.dispatchEvent(new Event("billCreated"));
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setCreating(false);
    }
  };

  const getGroupIcon = (name, type) => {
    const low = (name || "").toLowerCase();
    if (low.includes("trip") || low.includes("tour") || low.includes("vacation") || type === "Trip") {
      return (
        <div className="w-10 h-10 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
          <Plane size={18} />
        </div>
      );
    }
    if (low.includes("food") || low.includes("dinner") || low.includes("mess")) {
      return (
        <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
          <Utensils size={18} />
        </div>
      );
    }
    return (
      <div className="w-10 h-10 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
        <HomeIcon size={18} />
      </div>
    );
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-gray-200/60">
        <div>
          <h1 className="font-display text-2xl font-black text-slate-900 tracking-tight">
            My Groups
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage your shared expense circles, roommates, and travel groups
          </p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-md transition-all self-start sm:self-auto cursor-pointer"
        >
          <Plus size={16} />
          <span>New Group</span>
        </button>
      </div>

      {error && (
        <div className="bg-red-50 text-red-700 text-xs rounded-xl p-3.5 border border-red-200 flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-2">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
          <button onClick={fetchGroups} className="text-xs font-bold underline hover:text-red-900">
            Retry
          </button>
        </div>
      )}

      {/* Create Group Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreate}
            className="bg-white rounded-3xl shadow-2xl p-6 w-full max-w-md space-y-4 border border-gray-100 animate-in fade-in zoom-in-95 duration-150"
          >
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h2 className="text-base font-bold text-slate-900">Create New Group</h2>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X size={18} />
              </button>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Group Name *</label>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
                minLength={2}
                placeholder="e.g. Goa Trip 2026, Flat 402"
                className="w-full border border-gray-300 rounded-xl px-3.5 py-2 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Category Type</label>
              <select
                value={form.group_type}
                onChange={(e) => setForm({ ...form, group_type: e.target.value })}
                className="w-full border border-gray-300 rounded-xl px-3.5 py-2 text-xs outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
              >
                {GROUP_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Description (optional)
              </label>
              <textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                rows={2}
                placeholder="Brief purpose of this group..."
                className="w-full border border-gray-300 rounded-xl px-3.5 py-2 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <button
              type="submit"
              disabled={creating}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl py-2.5 text-xs transition-colors disabled:opacity-50 mt-2 cursor-pointer shadow-sm"
            >
              {creating ? "Creating..." : "Create Group"}
            </button>
          </form>
        </div>
      )}

      {/* Content State */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-white rounded-3xl p-5 border border-gray-100 shadow-2xs animate-pulse space-y-3"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-slate-200" />
                <div className="space-y-1.5 flex-1">
                  <div className="w-28 h-3.5 bg-slate-200 rounded" />
                  <div className="w-16 h-2.5 bg-slate-100 rounded" />
                </div>
              </div>
              <div className="w-full h-8 bg-slate-100 rounded-xl" />
            </div>
          ))}
        </div>
      ) : groups.length === 0 ? (
        <div className="bg-white rounded-3xl border border-gray-100 shadow-2xs text-center py-16 text-slate-400 space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto shadow-xs">
            <Users size={28} />
          </div>
          <div>
            <h3 className="font-bold text-sm text-slate-800">No groups yet</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Create a group to start splitting expenses with friends!
            </p>
          </div>
          <button
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 px-4 py-2 rounded-xl transition-colors shadow-xs"
          >
            <Plus size={14} /> Create First Group
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {groups.map((g) => {
            const netVal = g.my_net_balance_num || 0;
            const isZero = Math.abs(netVal) < 0.01;
            const isPositive = netVal > 0;
            const members = g.members || [];

            return (
              <Link
                key={g.id}
                to={`/groups/${g.id}`}
                className="bg-white rounded-3xl border border-gray-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] p-5 hover:shadow-md transition-all hover:-translate-y-0.5 flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {getGroupIcon(g.name, g.group_type)}
                      <div className="min-w-0">
                        <h3 className="font-bold text-sm text-slate-900 truncate group-hover:text-indigo-600 transition-colors">
                          {g.name}
                        </h3>
                        <span className="text-[10px] font-semibold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full inline-block mt-0.5">
                          {g.group_type}
                        </span>
                      </div>
                    </div>
                    <div className="w-7 h-7 rounded-full bg-slate-100 group-hover:bg-indigo-50 text-slate-400 group-hover:text-indigo-600 flex items-center justify-center transition-colors">
                      <ArrowRight size={13} />
                    </div>
                  </div>

                  <p className="text-xs text-slate-500 mb-4 line-clamp-2 leading-relaxed">
                    {g.description || "No description provided."}
                  </p>
                </div>

                <div className="pt-3 border-t border-gray-100/80 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5">
                      <div className="flex -space-x-1.5 overflow-hidden">
                        {members.slice(0, 3).map((m, idx) => (
                          <div
                            key={idx}
                            title={m.name}
                            className={`inline-block h-4 w-4 rounded-full ring-1 ring-white flex items-center justify-center text-[8px] font-bold text-white ${getAvatarColor(
                              m.name
                            )}`}
                          >
                            {getInitials(m.name)}
                          </div>
                        ))}
                      </div>
                      <span className="text-[11px] text-slate-400">
                        {g.member_count || members.length} members · {g.expense_count || 0} bills
                      </span>
                    </div>
                    <span className="text-[11px] font-semibold text-slate-500">
                      {formatCurrency(g.total_spending_num)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] text-slate-400">Your Balance</span>
                    <span
                      className={`text-xs font-black px-2.5 py-0.5 rounded-xl ${
                        isZero
                          ? "bg-emerald-50 text-emerald-700"
                          : isPositive
                          ? "bg-indigo-50 text-indigo-700"
                          : "bg-rose-50 text-rose-700"
                      }`}
                    >
                      {isZero ? "Settled" : formatCurrency(netVal)}
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
