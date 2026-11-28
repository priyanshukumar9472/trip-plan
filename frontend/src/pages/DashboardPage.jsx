import { useEffect, useState, useMemo } from "react";
import { Link, useOutletContext, useNavigate } from "react-router-dom";
import api, { extractErrorMessage } from "../api/client";
import { formatCurrency, formatDate } from "../utils/format";
import FriendsIllustration from "../components/FriendsIllustration";
import {
  Users,
  FileText,
  Check,
  ArrowRight,
  Clock,
  Zap,
  Plus,
  Compass,
  Settings,
  TrendingUp,
  PieChart as PieChartIcon,
  RefreshCw,
  Utensils,
  Home as HomeIcon,
  Plane,
  AlertCircle,
  Receipt,
  UserCheck,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

const AVATAR_COLORS = [
  "bg-blue-600",
  "bg-indigo-600",
  "bg-violet-600",
  "bg-emerald-600",
  "bg-amber-600",
  "bg-rose-600",
  "bg-cyan-600",
  "bg-teal-600",
];

const CHART_COLORS = [
  "#4F46E5", // Indigo
  "#10B981", // Emerald
  "#F59E0B", // Amber
  "#EF4444", // Rose
  "#06B6D4", // Cyan
  "#8B5CF6", // Purple
  "#EC4899", // Pink
  "#64748B", // Slate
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

function getRelativeTime(isoDate) {
  if (!isoDate) return "Recently";
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "Recently";
  const now = new Date();
  const diffSec = Math.floor((now - date) / 1000);
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const outletCtx = useOutletContext() || {};
  const openNewBill = outletCtx.openNewBill || (() => {});

  const [overview, setOverview] = useState(null);
  const [groups, setGroups] = useState([]);
  const [recentExpenses, setRecentExpenses] = useState([]);
  const [totalBillsCount, setTotalBillsCount] = useState(0);
  const [monthlySeries, setMonthlySeries] = useState([]);
  const [categoryData, setCategoryData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchData = async () => {
    setLoading(true);
    setError("");
    try {
      const [overviewRes, groupsRes, expensesRes, monthlyRes, catRes] = await Promise.all([
        api.get("/analytics/overview"),
        api.get("/groups"),
        api.get("/expenses?per_page=8"),
        api.get("/analytics/monthly"),
        api.get("/analytics/categories"),
      ]);

      const ov = overviewRes.data?.data || null;
      setOverview(ov);
      setGroups(groupsRes.data?.data?.groups || []);

      const expData = expensesRes.data?.data;
      setRecentExpenses(expData?.expenses || []);
      setTotalBillsCount(expData?.total !== undefined ? expData.total : (expData?.expenses?.length || 0));

      setMonthlySeries(monthlyRes.data?.data?.monthly || []);
      setCategoryData(catRes.data?.data?.categories || []);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();

    // Auto-refresh when a bill is created or settled
    const handleRefresh = () => fetchData();
    window.addEventListener("billCreated", handleRefresh);
    window.addEventListener("settlementCreated", handleRefresh);
    return () => {
      window.removeEventListener("billCreated", handleRefresh);
      window.removeEventListener("settlementCreated", handleRefresh);
    };
  }, []);

  // Compute stat card metrics strictly from real backend records
  const totalGroupsCount = groups.length;
  const totalAmountNum = overview?.lifetime_share_num !== undefined ? overview.lifetime_share_num : 0;
  const youAreOwedNum = overview?.you_are_owed_num !== undefined ? overview.you_are_owed_num : 0;

  // Build combined recent activities from real expenses and pending settlements
  const recentActivities = useMemo(() => {
    const list = [];

    // Add expenses
    if (recentExpenses && recentExpenses.length > 0) {
      recentExpenses.slice(0, 5).forEach((e) => {
        list.push({
          id: `exp-${e.id}`,
          type: "expense",
          title: e.title || "Bill Added",
          subtitle: `${e.group_name || "Group"} • ${formatCurrency(e.amount_num)}`,
          date: e.expense_date || e.created_at,
          amount: e.amount_num,
          groupName: e.group_name,
        });
      });
    }

    // Add pending settlements from overview
    if (overview?.pending_settlements && overview.pending_settlements.length > 0) {
      overview.pending_settlements.slice(0, 3).forEach((s, idx) => {
        list.push({
          id: `set-${idx}`,
          type: "settlement",
          title: "Settlement Pending",
          subtitle: `${s.group_name} • ${s.from_user_name} owes ${s.to_user_name}`,
          date: new Date().toISOString(),
          amount: s.amount_num,
          groupName: s.group_name,
        });
      });
    }

    // Sort by date desc
    return list.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0)).slice(0, 5);
  }, [recentExpenses, overview]);

  // Group Icon Helper
  const getGroupIcon = (name, type) => {
    const low = (name || "").toLowerCase();
    if (low.includes("trip") || low.includes("tour") || low.includes("vacation") || type === "Trip") {
      return (
        <div className="w-10 h-10 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center shrink-0 shadow-xs">
          <Plane size={18} />
        </div>
      );
    }
    if (low.includes("food") || low.includes("dinner") || low.includes("lunch") || low.includes("mess")) {
      return (
        <div className="w-10 h-10 rounded-2xl bg-[#FEF3E2] text-[#F59E0B] flex items-center justify-center shrink-0 shadow-xs">
          <Utensils size={18} />
        </div>
      );
    }
    return (
      <div className="w-10 h-10 rounded-2xl bg-[#E0E7FF] text-[#4F46E5] flex items-center justify-center shrink-0 shadow-xs">
        <HomeIcon size={18} />
      </div>
    );
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Error Banner with Retry */}
      {error && (
        <div className="bg-red-50 text-red-700 rounded-2xl p-4 text-xs font-medium border border-red-200 flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
          <button
            onClick={fetchData}
            className="flex items-center gap-1 bg-red-100 hover:bg-red-200 text-red-800 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors"
          >
            <RefreshCw size={12} /> Retry
          </button>
        </div>
      )}

      {/* HERO BANNER - Clean Modern SaaS Header matching Reference Design */}
      <div className="relative rounded-[28px] bg-gradient-to-r from-[#3A52F5] via-[#484FED] to-[#5545EB] text-white p-6 sm:p-8 sm:px-10 shadow-lg overflow-hidden flex flex-col lg:flex-row items-center justify-between gap-6 min-h-[220px]">
        {/* Left text column */}
        <div className="space-y-3.5 z-10 max-w-lg text-center lg:text-left">
          <h1 className="font-display font-extrabold text-3xl sm:text-5xl tracking-tight text-white leading-tight">
            Bill Splitter
          </h1>
          <p className="text-white/90 text-xs sm:text-sm font-medium leading-relaxed max-w-md">
            Easily split bills with your friends, keep track of who owes what!
          </p>
          <div className="pt-2 flex items-center justify-center lg:justify-start">
            <button
              onClick={openNewBill}
              className="inline-flex items-center gap-2 bg-white text-slate-900 hover:bg-slate-50 font-bold text-xs sm:text-sm px-6 py-2.5 rounded-full shadow-md transition-all hover:scale-102 active:scale-98 cursor-pointer"
            >
              <span>Create New Bill</span>
              <ArrowRight size={15} strokeWidth={2.5} />
            </button>
          </div>
        </div>

        {/* Right Illustration: 4 Friends at table with speech bubble */}
        <div className="w-full lg:w-auto flex justify-center lg:justify-end z-10 shrink-0">
          <FriendsIllustration />
        </div>

        {/* Decorative background glows */}
        <div className="absolute top-0 right-10 w-96 h-96 bg-white/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-10 left-10 w-64 h-64 bg-indigo-950/30 rounded-full blur-2xl pointer-events-none" />
      </div>

      {/* 4 METRIC STAT CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Groups */}
        <Link
          to="/groups"
          className="bg-[#EEEFFE] hover:bg-[#E7E8FD] transition-all hover:-translate-y-0.5 rounded-2xl p-4 sm:p-5 flex items-center justify-between shadow-xs border border-[#E0E2FD] group"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#DEE1FE] text-[#5C54E5] flex items-center justify-center font-bold shadow-xs">
              <Users size={22} />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">Total Groups</p>
              {loading ? (
                <div className="h-7 w-12 bg-slate-200/80 rounded animate-pulse mt-1" />
              ) : (
                <p className="text-2xl font-black text-slate-900 mt-0.5">{totalGroupsCount}</p>
              )}
            </div>
          </div>
          <div className="w-8 h-8 rounded-full bg-white/80 group-hover:bg-white text-[#5C54E5] flex items-center justify-center shadow-xs transition-colors">
            <ArrowRight size={14} />
          </div>
        </Link>

        {/* Card 2: Total Bills */}
        <Link
          to="/expenses"
          className="bg-[#EAFAF1] hover:bg-[#E2F7EB] transition-all hover:-translate-y-0.5 rounded-2xl p-4 sm:p-5 flex items-center justify-between shadow-xs border border-[#D5F5E3] group"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#D4F5E2] text-[#10B981] flex items-center justify-center font-bold shadow-xs">
              <FileText size={22} />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">Total Bills</p>
              {loading ? (
                <div className="h-7 w-12 bg-slate-200/80 rounded animate-pulse mt-1" />
              ) : (
                <p className="text-2xl font-black text-slate-900 mt-0.5">{totalBillsCount}</p>
              )}
            </div>
          </div>
          <div className="w-8 h-8 rounded-full bg-white/80 group-hover:bg-white text-[#10B981] flex items-center justify-center shadow-xs transition-colors">
            <ArrowRight size={14} />
          </div>
        </Link>

        {/* Card 3: Total Amount */}
        <Link
          to="/expenses"
          className="bg-[#FEF4E8] hover:bg-[#FDF0E0] transition-all hover:-translate-y-0.5 rounded-2xl p-4 sm:p-5 flex items-center justify-between shadow-xs border border-[#FDE5CC] group"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#FDE4CB] text-[#F59E0B] flex items-center justify-center font-black text-xl shadow-xs">
              ₹
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">Total Amount</p>
              {loading ? (
                <div className="h-7 w-20 bg-slate-200/80 rounded animate-pulse mt-1" />
              ) : (
                <p className="text-2xl font-black text-slate-900 mt-0.5">
                  {formatCurrency(totalAmountNum)}
                </p>
              )}
            </div>
          </div>
          <div className="w-8 h-8 rounded-full bg-white/80 group-hover:bg-white text-[#F59E0B] flex items-center justify-center shadow-xs transition-colors">
            <ArrowRight size={14} />
          </div>
        </Link>

        {/* Card 4: You are Owed */}
        <Link
          to="/settlements"
          className="bg-[#E8F8F2] hover:bg-[#DFFAF0] transition-all hover:-translate-y-0.5 rounded-2xl p-4 sm:p-5 flex items-center justify-between shadow-xs border border-[#D0F5E6] group"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#CDF3E2] text-[#059669] flex items-center justify-center font-bold shadow-xs">
              <Check size={22} strokeWidth={3} />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">You are Owed</p>
              {loading ? (
                <div className="h-7 w-20 bg-slate-200/80 rounded animate-pulse mt-1" />
              ) : (
                <p className="text-2xl font-black text-slate-900 mt-0.5">
                  {formatCurrency(youAreOwedNum)}
                </p>
              )}
            </div>
          </div>
          <div className="w-8 h-8 rounded-full bg-white/80 group-hover:bg-white text-[#059669] flex items-center justify-center shadow-xs transition-colors">
            <ArrowRight size={14} />
          </div>
        </Link>
      </div>

      {/* 3 COLUMN SECTION (Your Groups, Recent Activity, Quick Actions) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* COLUMN 1: YOUR GROUPS (4 cols) */}
        <div className="lg:col-span-4 bg-white rounded-3xl p-5 shadow-[0_2px_12px_rgba(0,0,0,0.03)] border border-gray-100 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3.5 border-b border-gray-100">
              <h2 className="font-bold text-base text-slate-800 flex items-center gap-2">
                <Users size={18} className="text-[#5C54E5]" />
                Your Groups
              </h2>
              <Link to="/groups" className="text-xs font-bold text-[#5C54E5] hover:underline">
                View All →
              </Link>
            </div>

            <div className="divide-y divide-gray-50 pt-1">
              {loading ? (
                // Skeletons
                <div className="space-y-3 py-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="flex items-center justify-between animate-pulse">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-slate-200" />
                        <div className="space-y-1.5">
                          <div className="w-24 h-3 bg-slate-200 rounded" />
                          <div className="w-16 h-2 bg-slate-100 rounded" />
                        </div>
                      </div>
                      <div className="w-12 h-6 bg-slate-200 rounded-xl" />
                    </div>
                  ))}
                </div>
              ) : groups.length > 0 ? (
                // Real DB Groups
                groups.slice(0, 4).map((g) => {
                  const netVal = g.my_net_balance_num || 0;
                  const isZero = Math.abs(netVal) < 0.01;
                  const isPositive = netVal > 0;
                  const memberList = g.members || [];
                  const memberCount = g.member_count || memberList.length || 1;

                  return (
                    <Link
                      key={g.id}
                      to={`/groups/${g.id}`}
                      className="py-3 flex items-center justify-between group hover:bg-slate-50/80 px-2 rounded-2xl transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {getGroupIcon(g.name, g.group_type)}
                        <div className="min-w-0">
                          <h3 className="font-bold text-xs sm:text-sm text-slate-800 truncate group-hover:text-indigo-600 transition-colors">
                            {g.name}
                          </h3>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-[11px] text-slate-400 truncate">
                              {memberCount} members • {isZero ? "Settled" : "1 pending"}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`text-xs font-bold px-2.5 py-1 rounded-xl ${
                            isZero
                              ? "bg-[#EAFBF3] text-[#10B981]"
                              : "bg-[#EEF0FE] text-[#5352ED]"
                          }`}
                        >
                          {isZero ? "₹0" : formatCurrency(Math.abs(netVal))}
                        </span>
                        <div className="w-6 h-6 rounded-full bg-slate-100 text-slate-400 group-hover:text-slate-700 flex items-center justify-center transition-colors">
                          <ArrowRight size={12} />
                        </div>
                      </div>
                    </Link>
                  );
                })
              ) : (
                // Real Empty State
                <div className="py-8 text-center space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-500 mx-auto flex items-center justify-center">
                    <Users size={24} />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-700">No groups yet</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Create your first group to start splitting bills!
                    </p>
                  </div>
                  <Link
                    to="/groups"
                    className="inline-block text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 px-4 py-1.5 rounded-xl transition-colors"
                  >
                    + Create Group
                  </Link>
                </div>
              )}
            </div>
          </div>

          <Link
            to="/groups"
            className="mt-3 block text-center text-xs font-bold text-indigo-600 hover:text-indigo-800 py-1"
          >
            + Create or join new group
          </Link>
        </div>

        {/* COLUMN 2: RECENT ACTIVITY (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-5 shadow-[0_2px_12px_rgba(0,0,0,0.03)] border border-gray-100 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3.5 border-b border-gray-100">
              <h2 className="font-bold text-base text-slate-800 flex items-center gap-2">
                <Clock size={18} className="text-[#5C54E5]" />
                Recent Activity
              </h2>
              <Link to="/expenses" className="text-xs font-bold text-[#5C54E5] hover:underline">
                View All →
              </Link>
            </div>

            {/* Timeline matching live database */}
            <div className="space-y-4 pt-3 relative">
              {loading ? (
                // Skeletons
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="flex items-center gap-3 animate-pulse">
                      <div className="w-9 h-9 rounded-full bg-slate-200" />
                      <div className="flex-1 space-y-1">
                        <div className="w-32 h-3 bg-slate-200 rounded" />
                        <div className="w-20 h-2 bg-slate-100 rounded" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : recentActivities.length > 0 ? (
                <>
                  {/* Connecting line */}
                  <div className="absolute left-[17px] top-6 bottom-4 w-0.5 bg-gray-100 pointer-events-none" />

                  {recentActivities.map((act) => {
                    const isSettlement = act.type === "settlement" || act.title.toLowerCase().includes("settled");

                    return (
                      <div key={act.id} className="flex items-start gap-3 relative z-10">
                        <div
                          className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 border-2 border-white shadow-xs ${
                            isSettlement
                              ? "bg-[#EAFBF3] text-[#10B981]"
                              : "bg-[#EEF0FE] text-[#5352ED]"
                          }`}
                        >
                          {isSettlement ? (
                            <Check size={16} strokeWidth={3} />
                          ) : (
                            <Plus size={16} strokeWidth={2.5} />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <h4 className="font-bold text-xs text-slate-800 truncate">
                              {act.title}
                            </h4>
                            <span className="text-[11px] text-slate-400 shrink-0 ml-2">
                              {getRelativeTime(act.date)}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                            {act.subtitle}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </>
              ) : (
                // Real Empty State
                <div className="py-8 text-center space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">
                    <Clock size={24} />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-700">No recent activity</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Add a bill or record settlements to see ledger activity.
                    </p>
                  </div>
                  <button
                    onClick={openNewBill}
                    className="inline-block text-xs font-bold text-indigo-600 hover:text-indigo-800"
                  >
                    + Add Bill Now
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-gray-50 flex items-center justify-between text-[11px] text-slate-400">
            <span>Deterministic real-time ledger</span>
            <span className="font-semibold text-emerald-600">● 100% Settle Accuracy</span>
          </div>
        </div>

        {/* COLUMN 3: QUICK ACTIONS & TIP (3 cols) */}
        <div className="lg:col-span-3 space-y-4 flex flex-col justify-between">
          {/* Quick Actions Container */}
          <div className="bg-white rounded-3xl p-5 shadow-[0_2px_12px_rgba(0,0,0,0.03)] border border-gray-100 space-y-3">
            <h2 className="font-bold text-sm text-slate-800 flex items-center gap-1.5 pb-1">
              <Zap size={16} className="text-[#5C54E5]" />
              Quick Actions
            </h2>

            {/* Action 1: Create New Bill (Primary purple button) */}
            <button
              onClick={openNewBill}
              className="w-full bg-[#5352ED] hover:bg-[#4342DC] text-white font-bold py-2.5 px-4 rounded-2xl shadow-sm transition-transform hover:scale-101 active:scale-99 text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus size={16} /> Create New Bill
            </button>

            {/* Action 2: Create Group */}
            <Link
              to="/groups"
              className="w-full bg-white hover:bg-slate-50 border border-gray-200/90 text-slate-700 font-semibold py-2.5 px-4 rounded-2xl transition-colors text-xs flex items-center justify-center gap-2 shadow-2xs"
            >
              <Users size={14} className="text-slate-500" /> Create Group
            </Link>

            {/* Action 3: View Reports */}
            <Link
              to="/trips"
              className="w-full bg-white hover:bg-slate-50 border border-gray-200/90 text-slate-700 font-semibold py-2.5 px-4 rounded-2xl transition-colors text-xs flex items-center justify-center gap-2 shadow-2xs"
            >
              <Compass size={14} className="text-emerald-500" /> View Reports
            </Link>

            {/* Action 4: Settings */}
            <Link
              to="/profile"
              className="w-full bg-white hover:bg-slate-50 border border-gray-200/90 text-slate-700 font-semibold py-2.5 px-4 rounded-2xl transition-colors text-xs flex items-center justify-center gap-2 shadow-2xs"
            >
              <Settings size={14} className="text-slate-500" /> Settings
            </Link>
          </div>

          {/* Bottom Tip Card matching image */}
          <div className="relative rounded-3xl bg-gradient-to-r from-[#FEF9E7] to-[#FDF4FE] p-4 border border-amber-100 shadow-2xs overflow-hidden">
            <div className="flex items-start gap-2.5 relative z-10">
              <div className="text-xl shrink-0">💡</div>
              <div>
                <p className="font-extrabold text-[11px] text-amber-900 tracking-wide uppercase">
                  Tip
                </p>
                <p className="text-[11px] text-slate-700 leading-snug mt-0.5">
                  Always split bills fairly for better friendships! 😊
                </p>
              </div>
            </div>

            {/* Sparkle accents on right */}
            <div className="absolute right-3 top-3 text-indigo-400 opacity-60 text-xs font-bold select-none pointer-events-none">
              \ | /
            </div>
          </div>
        </div>
      </div>

      {/* INTERACTIVE CHARTS SECTION (Monthly Trend & Category Breakdown) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Monthly Expenses Trend Chart */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-5 shadow-[0_2px_12px_rgba(0,0,0,0.03)] border border-gray-100 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3.5 border-b border-gray-100">
              <h2 className="font-bold text-base text-slate-800 flex items-center gap-2">
                <TrendingUp size={18} className="text-[#5C54E5]" />
                Monthly Spending Trend
              </h2>
              <span className="text-[11px] font-medium text-slate-400 bg-slate-100 px-2.5 py-1 rounded-full">
                Past 12 Months
              </span>
            </div>

            <div className="pt-4 h-[240px] w-full">
              {loading ? (
                <div className="h-full w-full flex items-center justify-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
                </div>
              ) : monthlySeries.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={monthlySeries} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorShare" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#4F46E5" stopOpacity={0.0} />
                      </linearGradient>
                      <linearGradient id="colorGroup" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10B981" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                    <XAxis
                      dataKey="month"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: "#94A3B8", fontSize: 11 }}
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: "#94A3B8", fontSize: 11 }}
                      tickFormatter={(v) => `₹${v}`}
                    />
                    <Tooltip
                      formatter={(val) => formatCurrency(val)}
                      contentStyle={{
                        backgroundColor: "#1E293B",
                        borderRadius: "12px",
                        color: "#FFFFFF",
                        border: "none",
                        fontSize: "12px",
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="your_share"
                      name="Your Share"
                      stroke="#4F46E5"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#colorShare)"
                    />
                    <Area
                      type="monotone"
                      dataKey="group_total"
                      name="Group Total"
                      stroke="#10B981"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#colorGroup)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full w-full flex flex-col items-center justify-center text-slate-400 text-xs">
                  <TrendingUp size={28} className="text-slate-300 mb-2" />
                  <p>No monthly expense history recorded yet</p>
                  <button
                    onClick={openNewBill}
                    className="mt-2 text-indigo-600 font-semibold hover:underline"
                  >
                    + Add your first bill
                  </button>
                </div>
              )}
            </div>
          </div>
          <div className="pt-3 border-t border-gray-50 flex items-center justify-between text-[11px] text-slate-500">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#4F46E5]" /> Your Share
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]" /> Group Total
              </span>
            </div>
            <span>Calculated from live database</span>
          </div>
        </div>

        {/* Category Spending Breakdown Chart */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-5 shadow-[0_2px_12px_rgba(0,0,0,0.03)] border border-gray-100 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3.5 border-b border-gray-100">
              <h2 className="font-bold text-base text-slate-800 flex items-center gap-2">
                <PieChartIcon size={18} className="text-[#10B981]" />
                Spending by Category
              </h2>
              <span className="text-[11px] font-medium text-slate-400 bg-slate-100 px-2.5 py-1 rounded-full">
                All Time
              </span>
            </div>

            <div className="pt-2 h-[240px] w-full flex items-center justify-center">
              {loading ? (
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500" />
              ) : categoryData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryData}
                      dataKey="amount"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={3}
                    >
                      {categoryData.map((entry, index) => (
                        <Cell
                           key={`cell-${index}`}
                          fill={CHART_COLORS[index % CHART_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val) => formatCurrency(val)}
                      contentStyle={{
                        backgroundColor: "#1E293B",
                        borderRadius: "12px",
                        color: "#FFFFFF",
                        border: "none",
                        fontSize: "12px",
                      }}
                    />
                    <Legend
                      verticalAlign="bottom"
                      height={36}
                      iconType="circle"
                      wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full w-full flex flex-col items-center justify-center text-slate-400 text-xs">
                  <PieChartIcon size={28} className="text-slate-300 mb-2" />
                  <p>No category expenses recorded yet</p>
                </div>
              )}
            </div>
          </div>
          <div className="pt-3 border-t border-gray-50 flex items-center justify-between text-[11px] text-slate-500">
            <span>{categoryData.length} categories tracked</span>
            <Link to="/expenses" className="text-indigo-600 font-semibold hover:underline">
              View breakdown →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
