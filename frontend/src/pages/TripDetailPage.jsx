import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import api, { extractErrorMessage } from "../api/client";
import { formatCurrency, formatDate } from "../utils/format";
import TripMap from "../components/TripMap";
import {
  Compass,
  ArrowLeft,
  Calendar,
  Users,
  Wallet,
  PiggyBank,
  MapPin,
  Plus,
  Receipt,
  CheckCircle2,
  AlertCircle,
  Clock,
  Trash2,
  Share2,
  DollarSign,
  ChevronDown,
  ChevronUp,
  X,
} from "lucide-react";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from "recharts";

const COLORS = ["#10B981", "#3B82F6", "#F59E0B", "#8B5CF6", "#EC4899", "#14B8A6", "#6366F1", "#F43F5E"];

export default function TripDetailPage() {
  const { tripId } = useParams();
  const navigate = useNavigate();
  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("overview");

  // Modals state
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [showSavingsModal, setShowSavingsModal] = useState(false);
  const [showAddMember, setShowAddMember] = useState(false);

  // Forms
  const [expenseForm, setExpenseForm] = useState({
    title: "",
    amount: "",
    budget_category: "activities",
    expense_date: new Date().toISOString().slice(0, 10),
  });
  const [savingsAmount, setSavingsAmount] = useState("");
  const [memberEmail, setMemberEmail] = useState("");
  const [memberName, setMemberName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const fetchTripDetails = () => {
    setLoading(true);
    api
      .get(`/trips/${tripId}`)
      .then((r) => setTrip(r.data?.data?.trip))
      .catch((e) => setError(extractErrorMessage(e)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchTripDetails();
  }, [tripId]);

  const handleRecordExpense = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post(`/trips/${tripId}/expenses`, expenseForm);
      setShowAddExpense(false);
      setExpenseForm({
        title: "",
        amount: "",
        budget_category: "activities",
        expense_date: new Date().toISOString().slice(0, 10),
      });
      fetchTripDetails();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRecordSavings = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post(`/trips/${tripId}/savings/contributions`, {
        amount: parseFloat(savingsAmount),
        notes: "Member savings deposit",
      });
      setShowSavingsModal(false);
      setSavingsAmount("");
      fetchTripDetails();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post(`/trips/${tripId}/members`, {
        email: memberEmail,
        name: memberName,
      });
      setShowAddMember(false);
      setMemberEmail("");
      setMemberName("");
      fetchTripDetails();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-emerald-500"></div>
      </div>
    );
  }

  if (error && !trip) {
    return (
      <div className="max-w-xl mx-auto p-6 bg-red-50 text-red-600 rounded-xl">
        <p className="font-semibold">{error}</p>
        <Link to="/trips" className="mt-4 inline-block text-sm text-emerald-600 underline">
          Back to Trips
        </Link>
      </div>
    );
  }

  if (!trip) return null;

  const dest = trip.destinations?.[0] || {};
  const savings = trip.savings;
  const budgets = trip.budgets || [];
  const itineraries = trip.itineraries || [];
  const members = trip.members || [];
  const expenses = trip.expenses || [];

  const totalSpent = budgets.reduce((acc, b) => acc + (b.actual_spent_num || 0), 0);
  const remainingBudget = trip.budget_total_num - totalSpent;
  const overallUtilizationPct =
    trip.budget_total_num > 0 ? Math.round((totalSpent / trip.budget_total_num) * 100) : 0;

  // Chart data
  const pieData = budgets.map((b) => ({
    name: b.category.replace("_", " ").toUpperCase(),
    value: b.allocated_amount_num,
  }));

  // Map attractions
  const attractions = Array.isArray(dest.popular_attractions) ? dest.popular_attractions : [];

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-10">
      {/* Top Breadcrumb & Actions */}
      <div className="flex items-center justify-between">
        <Link to="/trips" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800">
          <ArrowLeft size={16} /> All Trips
        </Link>
        <div className="flex items-center gap-2">
          {trip.group_id && (
            <Link
              to={`/groups/${trip.group_id}`}
              className="text-xs bg-slate-100 hover:bg-slate-200 text-gray-700 px-3 py-1.5 rounded-lg font-medium transition-colors"
            >
              View SmartSplit Group
            </Link>
          )}
          <button
            onClick={() => setShowAddExpense(true)}
            className="flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold px-3 py-1.5 rounded-lg shadow-sm"
          >
            <Plus size={14} /> Add Expense
          </button>
        </div>
      </div>

      {error && <div className="bg-red-50 text-red-600 text-sm rounded-xl p-3 border border-red-100">{error}</div>}

      {/* Hero Header Card */}
      <div className="relative rounded-2xl overflow-hidden bg-slate-900 text-white shadow-lg">
        <img
          src={
            trip.cover_image ||
            "https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=1200&q=80"
          }
          alt={trip.destination_city}
          className="w-full h-56 sm:h-64 object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-6 flex flex-col justify-end">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/90 text-white capitalize">
              {trip.status}
            </span>
            <span className="text-xs text-white/80 font-medium bg-black/30 backdrop-blur-sm px-2.5 py-0.5 rounded-full">
              {trip.travel_preference}
            </span>
            <span className="text-xs text-white/80 font-medium bg-black/30 backdrop-blur-sm px-2.5 py-0.5 rounded-full">
              {trip.travel_mode}
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">{trip.title}</h1>
          <p className="text-sm text-white/80 mt-1 flex items-center gap-1.5">
            <MapPin size={14} className="text-emerald-400" />
            {trip.start_location} → {trip.destination_city} ({trip.destination_state_country}) ·{" "}
            <Calendar size={14} className="ml-2 text-emerald-400" />
            {formatDate(trip.start_date)} to {formatDate(trip.end_date)} ({trip.num_days} days) ·{" "}
            <Users size={14} className="ml-2 text-emerald-400" />
            {members.length} Travelers
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="border-b border-gray-200 flex gap-6 text-sm font-semibold overflow-x-auto no-scrollbar">
        {[
          { id: "overview", label: "Overview & Map" },
          { id: "itinerary", label: `Day-wise Itinerary (${itineraries.length}d)` },
          { id: "budget", label: "Smart Budget" },
          { id: "savings", label: "Savings Fund" },
          { id: "expenses", label: `Ledger & Expenses (${expenses.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`pb-3 whitespace-nowrap transition-colors relative ${
              activeTab === tab.id ? "text-emerald-600" : "text-gray-500 hover:text-gray-900"
            }`}
          >
            {tab.label}
            {activeTab === tab.id && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-emerald-500 rounded-full" />
            )}
          </button>
        ))}
      </div>

      {/* TAB 1: OVERVIEW & MAP */}
      {activeTab === "overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Interactive Map */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-base text-gray-800 flex items-center gap-2">
                  <Compass size={18} className="text-emerald-500" />
                  Interactive Route & Attractions Map
                </h3>
                <span className="text-xs text-gray-400">OpenStreetMap Free Tile Layer</span>
              </div>
              <TripMap
                origin={{ name: trip.start_location, lat: 28.6139, lng: 77.2090 }}
                destination={{ name: trip.destination_city, lat: dest.latitude || 32.2396, lng: dest.longitude || 77.1887 }}
                attractions={attractions}
                className="h-80 w-full rounded-xl overflow-hidden shadow-inner"
              />
            </div>

            {/* Destination Description & Highlights */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-3">
              <h3 className="font-semibold text-base text-gray-800">About {dest.name || trip.destination_city}</h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                {dest.description ||
                  "A popular travel destination with scenic attractions, local markets, and cultural landmarks."}
              </p>
              {dest.best_time_to_visit && (
                <div className="p-3 bg-amber-50/80 border border-amber-100 rounded-xl text-xs text-amber-900 flex items-center gap-2">
                  <Calendar size={16} className="text-amber-600 shrink-0" />
                  <span>
                    <b>Best Time to Visit:</b> {dest.best_time_to_visit}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Quick Summary Cards */}
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4">
              <h3 className="font-semibold text-sm text-gray-800 uppercase tracking-wider">Financial Snapshot</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-500">Planned Budget:</span>
                  <span className="font-bold text-gray-800">{formatCurrency(trip.budget_total_num)}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-500">Actual Spent:</span>
                  <span className="font-bold text-red-500">{formatCurrency(totalSpent)}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-500">Remaining Budget:</span>
                  <span className="font-bold text-emerald-600">{formatCurrency(remainingBudget)}</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden mt-1">
                  <div
                    className={`h-full rounded-full transition-all ${
                      overallUtilizationPct > 100 ? "bg-red-500" : "bg-emerald-500"
                    }`}
                    style={{ width: `${Math.min(overallUtilizationPct, 100)}%` }}
                  />
                </div>
                <p className="text-[11px] text-gray-400 text-right">{overallUtilizationPct}% utilized</p>
              </div>
            </div>

            {/* Group Members List */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-sm text-gray-800 uppercase tracking-wider">Trip Members</h3>
                <button
                  onClick={() => setShowAddMember(true)}
                  className="text-xs text-emerald-600 hover:underline font-medium"
                >
                  + Invite
                </button>
              </div>
              <div className="divide-y divide-gray-50">
                {members.map((m) => (
                  <div key={m.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-semibold text-gray-800">{m.name}</p>
                      <p className="text-gray-400 capitalize">{m.role}</p>
                    </div>
                    <span className="font-medium text-gray-600">{formatCurrency(m.target_contribution_num)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: DAY-WISE ITINERARY */}
      {activeTab === "itinerary" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-lg text-gray-800">
              Personalized {itineraries.length}-Day Travel Schedule
            </h3>
            <span className="text-xs text-gray-400">Paced for realistic travel without hurried transfers</span>
          </div>

          <div className="space-y-4">
            {itineraries.map((day) => (
              <div key={day.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                  <div className="flex items-center gap-2">
                    <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 font-bold flex items-center justify-center text-xs">
                      D{day.day_number}
                    </span>
                    <div>
                      <h4 className="font-bold text-base text-gray-900">{day.title}</h4>
                      <p className="text-xs text-gray-400">{formatDate(day.date)}</p>
                    </div>
                  </div>
                  {day.accommodation_notes && (
                    <span className="text-xs bg-slate-50 text-gray-500 px-2.5 py-1 rounded-md border border-gray-200">
                      {day.accommodation_notes}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {day.activities?.map((act) => {
                    const slotColor =
                      act.time_slot === "morning"
                        ? "text-amber-600 bg-amber-50 border-amber-100"
                        : act.time_slot === "afternoon"
                        ? "text-blue-600 bg-blue-50 border-blue-100"
                        : "text-purple-600 bg-purple-50 border-purple-100";

                    return (
                      <div
                        key={act.id}
                        className="p-3.5 rounded-xl border border-gray-100 bg-slate-50/60 flex flex-col justify-between space-y-2"
                      >
                        <div>
                          <span
                            className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${slotColor}`}
                          >
                            {act.time_slot}
                          </span>
                          <h5 className="font-semibold text-sm text-gray-900 mt-2">{act.title}</h5>
                          <p className="text-xs text-gray-500 line-clamp-2 mt-1">{act.description}</p>
                        </div>
                        <div className="pt-2 border-t border-gray-200/60 flex items-center justify-between text-xs">
                          <span className="text-gray-400 truncate">{act.location_name}</span>
                          <span className="font-bold text-gray-700">
                            {act.estimated_cost_num > 0 ? formatCurrency(act.estimated_cost_num) : "Free"}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: SMART BUDGET BREAKDOWN */}
      {activeTab === "budget" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <h3 className="font-semibold text-lg text-gray-800">Itemized Category Budgets</h3>
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm divide-y divide-gray-100 overflow-hidden">
              {budgets.map((b) => (
                <div key={b.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <span className="font-bold text-sm text-gray-900 capitalize">
                      {b.category.replace("_", " ")}
                    </span>
                    <p className="text-xs text-gray-400">{b.notes || "Estimated baseline allocation"}</p>
                    <div className="w-48 bg-gray-100 rounded-full h-1.5 overflow-hidden mt-1">
                      <div
                        className="bg-emerald-500 h-full rounded-full"
                        style={{ width: `${Math.min(b.utilization_pct || 0, 100)}%` }}
                      />
                    </div>
                  </div>
                  <div className="text-left sm:text-right">
                    <div className="text-sm font-bold text-gray-800">
                      {formatCurrency(b.actual_spent_num)} / {formatCurrency(b.allocated_amount_num)}
                    </div>
                    <span className="text-xs text-gray-400">
                      Remaining: {formatCurrency(b.remaining_num)} ({b.utilization_pct}%)
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4">
            <h3 className="font-semibold text-base text-gray-800">Budget Allocation Chart</h3>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} fill="#10B981">
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => formatCurrency(value)} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-1 text-xs">
              {budgets.slice(0, 5).map((b, i) => (
                <div key={b.id} className="flex items-center justify-between text-gray-600">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full inline-block"
                      style={{ backgroundColor: COLORS[i % COLORS.length] }}
                    />
                    <span className="capitalize">{b.category.replace("_", " ")}</span>
                  </div>
                  <span className="font-semibold">{formatCurrency(b.allocated_amount_num)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: SAVINGS PLANNER */}
      {activeTab === "savings" && savings && (
        <div className="space-y-6">
          <div className="bg-gradient-to-r from-emerald-600 to-teal-700 text-white rounded-2xl p-6 shadow-md flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-200">
                Future Trip Savings Target
              </span>
              <h2 className="text-3xl font-black">{formatCurrency(savings.target_amount_num)}</h2>
              <p className="text-xs text-white/80">
                Target Date: {formatDate(savings.target_date)} ({savings.days_remaining || 0} days remaining)
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowSavingsModal(true)}
                className="bg-white hover:bg-emerald-50 text-emerald-700 font-bold px-5 py-2.5 rounded-xl text-sm shadow transition-colors"
              >
                + Log Savings Deposit
              </button>
            </div>
          </div>

          {/* Savings Rate Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 text-center">
              <span className="text-xs text-gray-400 uppercase font-semibold">Monthly Member Target</span>
              <p className="text-xl font-bold text-gray-800 mt-1">{formatCurrency(savings.monthly_target_num)}</p>
            </div>
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 text-center">
              <span className="text-xs text-gray-400 uppercase font-semibold">Weekly Member Target</span>
              <p className="text-xl font-bold text-emerald-600 mt-1">{formatCurrency(savings.weekly_target_num)}</p>
            </div>
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 text-center">
              <span className="text-xs text-gray-400 uppercase font-semibold">Daily Savings Target</span>
              <p className="text-xl font-bold text-blue-600 mt-1">{formatCurrency(savings.daily_target_num)}</p>
            </div>
          </div>

          {/* Member Progress Bars */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4">
            <h3 className="font-semibold text-base text-gray-800">Member Savings Progress</h3>
            <div className="space-y-4">
              {members.map((m) => {
                const target = m.target_contribution_num || 1;
                const saved = m.actual_contribution_num || 0;
                const pct = Math.min(Math.round((saved / target) * 100), 100);

                return (
                  <div key={m.id} className="space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold">
                      <span>{m.name}</span>
                      <span>
                        {formatCurrency(saved)} / {formatCurrency(target)} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                      <div className="bg-emerald-500 h-full rounded-full transition-all" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Contributions Log */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-3">
            <h3 className="font-semibold text-base text-gray-800">Recent Savings Deposits</h3>
            {savings.contributions?.length > 0 ? (
              <div className="divide-y divide-gray-50">
                {savings.contributions.map((c) => (
                  <div key={c.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-semibold text-gray-800">{c.user_name}</p>
                      <p className="text-gray-400">
                        {formatDate(c.contribution_date)} · {c.notes || "Deposit"}
                      </p>
                    </div>
                    <span className="font-bold text-emerald-600">{formatCurrency(c.amount_num)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-gray-400">No savings deposits logged yet.</p>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: GROUP & EXPENSES (SmartSplit Bridge) */}
      {activeTab === "expenses" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-lg text-gray-800">Trip Expenses & Ledger</h3>
              <p className="text-xs text-gray-400">
                All expenses here are synchronized directly into your SmartSplit group ledger
              </p>
            </div>
            <button
              onClick={() => setShowAddExpense(true)}
              className="flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold px-3 py-2 rounded-lg"
            >
              <Plus size={14} /> Record Expense
            </button>
          </div>

          {expenses.length > 0 ? (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm divide-y divide-gray-100 overflow-hidden">
              {expenses.map((te) => {
                const exp = te.expense;
                if (!exp) return null;
                return (
                  <div key={te.id} className="p-4 flex items-center justify-between text-sm">
                    <div>
                      <p className="font-semibold text-gray-900">{exp.title}</p>
                      <p className="text-xs text-gray-400">
                        Paid by {exp.paid_by_name} · Category: {te.budget_category} · {formatDate(exp.expense_date)}
                      </p>
                    </div>
                    <span className="font-bold text-gray-800">{formatCurrency(exp.amount_num)}</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-8 text-center text-gray-400 bg-white rounded-2xl border border-dashed border-gray-200">
              <Receipt size={36} className="mx-auto mb-2 opacity-40" />
              <p className="text-xs">No expenses recorded for this trip yet.</p>
            </div>
          )}
        </div>
      )}

      {/* Add Expense Modal */}
      {showAddExpense && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleRecordExpense}
            className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 space-y-4 border border-gray-100"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-base text-gray-800">Add Trip Expense</h3>
              <button type="button" onClick={() => setShowAddExpense(false)}>
                <X size={18} className="text-gray-400" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Expense Title *</label>
              <input
                type="text"
                required
                placeholder="e.g., Riverside Homestay booking, Cafe bill"
                value={expenseForm.title}
                onChange={(e) => setExpenseForm({ ...expenseForm, title: e.target.value })}
                className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Amount (₹) *</label>
                <input
                  type="number"
                  required
                  step="0.01"
                  min="1"
                  value={expenseForm.amount}
                  onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })}
                  className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500 font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Date</label>
                <input
                  type="date"
                  value={expenseForm.expense_date}
                  onChange={(e) => setExpenseForm({ ...expenseForm, expense_date: e.target.value })}
                  className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Budget Category</label>
              <select
                value={expenseForm.budget_category}
                onChange={(e) => setExpenseForm({ ...expenseForm, budget_category: e.target.value })}
                className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="accommodation">Accommodation</option>
                <option value="transportation">Transportation</option>
                <option value="food">Food & Dining</option>
                <option value="local_transport">Local Transit</option>
                <option value="sightseeing">Sightseeing</option>
                <option value="activities">Activities & Sports</option>
                <option value="shopping">Shopping</option>
                <option value="emergency_reserve">Emergency / Other</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-semibold py-2.5 rounded-xl text-sm transition-colors disabled:opacity-50"
            >
              {submitting ? "Recording..." : "Split Equally & Sync Ledger"}
            </button>
          </form>
        </div>
      )}

      {/* Log Savings Modal */}
      {showSavingsModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleRecordSavings}
            className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 space-y-4 border border-gray-100"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-base text-gray-800">Log Savings Deposit</h3>
              <button type="button" onClick={() => setShowSavingsModal(false)}>
                <X size={18} className="text-gray-400" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Amount Saved (₹) *</label>
              <input
                type="number"
                required
                step="100"
                min="100"
                value={savingsAmount}
                onChange={(e) => setSavingsAmount(e.target.value)}
                placeholder="e.g., 2000"
                className="w-full border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-500 font-semibold"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-semibold py-2.5 rounded-xl text-sm transition-colors disabled:opacity-50"
            >
              {submitting ? "Logging..." : "Confirm Deposit"}
            </button>
          </form>
        </div>
      )}

      {/* Invite Member Modal */}
      {showAddMember && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleAddMember}
            className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 space-y-4 border border-gray-100"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-base text-gray-800">Invite Traveler</h3>
              <button type="button" onClick={() => setShowAddMember(false)}>
                <X size={18} className="text-gray-400" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Traveler Name</label>
              <input
                type="text"
                placeholder="e.g., Rohan Verma"
                value={memberName}
                onChange={(e) => setMemberName(e.target.value)}
                className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Email Address *</label>
              <input
                type="email"
                required
                placeholder="rohan@example.com"
                value={memberEmail}
                onChange={(e) => setMemberEmail(e.target.value)}
                className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-semibold py-2.5 rounded-xl text-sm transition-colors disabled:opacity-50"
            >
              {submitting ? "Inviting..." : "Add to Trip Roster"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
