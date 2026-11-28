import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import api, { extractErrorMessage } from "../api/client";
import { formatCurrency, formatDate, EXPENSE_CATEGORIES, PAYMENT_METHODS } from "../utils/format";
import {
  Plus,
  ArrowLeft,
  UserPlus,
  X,
  Trash2,
  CheckCircle,
  Clock,
  ChevronDown,
  ChevronUp,
  Receipt,
  Users,
  CreditCard,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function GroupDetailPage() {
  const { groupId } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showAddExpense, setShowAddExpense] = useState(false);
  const [showAddMember, setShowAddMember] = useState(false);
  const [showSettleModal, setShowSettleModal] = useState(false);
  const [selectedSettlement, setSelectedSettlement] = useState(null);
  const [expandedExpenseId, setExpandedExpenseId] = useState(null);

  const [memberEmail, setMemberEmail] = useState("");
  const [expenseForm, setExpenseForm] = useState({
    title: "",
    amount: "",
    category: "Food & Dining",
    split_type: "equal",
    expense_date: new Date().toISOString().slice(0, 10),
  });

  const [settleForm, setSettleForm] = useState({
    payer_id: "",
    receiver_id: "",
    amount: "",
    payment_method: "UPI",
    reference: "",
  });

  const [submitting, setSubmitting] = useState(false);

  const fetchData = () => {
    setLoading(true);
    setError("");
    api
      .get(`/groups/${groupId}`)
      .then((r) => setData(r.data?.data))
      .catch((e) => setError(extractErrorMessage(e)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchData();
  }, [groupId]);

  const handleAddExpense = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      await api.post("/expenses", {
        ...expenseForm,
        group_id: parseInt(groupId),
        paid_by: user.id,
      });
      setShowAddExpense(false);
      setExpenseForm({
        title: "",
        amount: "",
        category: "Food & Dining",
        split_type: "equal",
        expense_date: new Date().toISOString().slice(0, 10),
      });
      fetchData();
      window.dispatchEvent(new Event("billCreated"));
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteExpense = async (expenseId, title) => {
    if (!window.confirm(`Are you sure you want to delete '${title}'? This will recalculate all group balances.`)) {
      return;
    }
    try {
      await api.delete(`/expenses/${expenseId}`);
      fetchData();
      window.dispatchEvent(new Event("billCreated"));
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      await api.post(`/groups/${groupId}/members`, { email: memberEmail });
      setShowAddMember(false);
      setMemberEmail("");
      fetchData();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const openSettleModal = (sugg) => {
    setSelectedSettlement(sugg);
    setSettleForm({
      payer_id: sugg.payer_id,
      receiver_id: sugg.receiver_id,
      amount: sugg.amount_num,
      payment_method: "UPI",
      reference: "",
    });
    setShowSettleModal(true);
  };

  const handleRecordSettlement = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      await api.post("/settlements", {
        group_id: parseInt(groupId),
        payer_id: settleForm.payer_id,
        receiver_id: settleForm.receiver_id,
        amount: parseFloat(settleForm.amount),
        payment_method: settleForm.payment_method,
        reference: settleForm.reference,
        confirmed: true,
      });
      setShowSettleModal(false);
      fetchData();
      window.dispatchEvent(new Event("settlementCreated"));
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <div className="animate-spin rounded-full h-9 w-9 border-t-2 border-indigo-600"></div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="bg-red-50 text-red-600 rounded-2xl p-5 border border-red-200">
        <p className="font-semibold text-sm">{error}</p>
        <Link to="/groups" className="text-xs text-indigo-600 font-bold mt-2 inline-block">
          ← Back to Groups
        </Link>
      </div>
    );
  }

  if (!data) return null;

  const { group, balances, suggested_settlements, expenses, settlements } = data;
  const isAdmin = group.my_role === "admin";

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-gray-200/60">
        <div className="flex items-center gap-3.5">
          <Link
            to="/groups"
            className="w-9 h-9 rounded-xl bg-white border border-gray-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors shadow-2xs"
          >
            <ArrowLeft size={18} />
          </Link>
          <div>
            <h1 className="font-display text-2xl font-black text-slate-900 tracking-tight">
              {group.name}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              {group.group_type} · {group.members?.length || 0} members · Total Spending:{" "}
              <span className="font-semibold text-slate-800">{formatCurrency(group.total_spending_num)}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {isAdmin && (
            <button
              onClick={() => setShowAddMember(true)}
              className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-gray-200 text-xs font-bold px-3.5 py-2.5 rounded-xl shadow-2xs transition-colors cursor-pointer"
            >
              <UserPlus size={15} />
              <span>Add Member</span>
            </button>
          )}
          <button
            onClick={() => setShowAddExpense(true)}
            className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-md transition-all cursor-pointer"
          >
            <Plus size={16} />
            <span>Add Expense</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 text-red-600 text-xs rounded-xl p-3 border border-red-200 flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError("")} className="text-red-400 hover:text-red-700">
            <X size={14} />
          </button>
        </div>
      )}

      {/* 3 COLUMN DASHBOARD LAYOUT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT COLUMN: MEMBER BALANCES (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-3xl border border-gray-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] p-5">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h2 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Users size={16} className="text-indigo-600" />
                Member Balances
              </h2>
              <span className="text-[11px] font-medium text-slate-400">
                {balances?.length || 0} active
              </span>
            </div>

            <div className="divide-y divide-gray-50 pt-2">
              {balances?.map((b) => {
                const netNum = b.net_balance_num || 0;
                const isZero = Math.abs(netNum) < 0.01;
                const isPositive = netNum > 0;

                return (
                  <div key={b.user_id} className="py-3 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-slate-800">{b.name}</p>
                      <p className="text-[11px] text-slate-400">
                        {b.role} · Paid {formatCurrency(parseFloat(b.total_paid))}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-extrabold px-2.5 py-1 rounded-xl ${
                        isZero
                          ? "bg-emerald-50 text-emerald-700"
                          : isPositive
                          ? "bg-indigo-50 text-indigo-700"
                          : "bg-rose-50 text-rose-700"
                      }`}
                    >
                      {isZero ? "Settled" : formatCurrency(netNum)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Suggested Settlements Card */}
          <div className="bg-white rounded-3xl border border-gray-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] p-5">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h2 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <CreditCard size={16} className="text-emerald-600" />
                Suggested Settlements
              </h2>
              <span className="text-[10px] uppercase font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                Optimized
              </span>
            </div>

            {suggested_settlements?.length > 0 ? (
              <div className="space-y-3 pt-3">
                {suggested_settlements.map((s, i) => (
                  <div
                    key={i}
                    className="p-3 rounded-2xl bg-slate-50 border border-slate-100/80 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-800">
                        <span className="font-bold">{s.payer_name}</span> →{" "}
                        <span className="font-bold">{s.receiver_name}</span>
                      </p>
                      <p className="text-xs font-black text-emerald-700 mt-0.5">
                        {formatCurrency(s.amount_num)}
                      </p>
                    </div>
                    <button
                      onClick={() => openSettleModal(s)}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer shadow-xs"
                    >
                      Settle
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-6 text-center text-slate-400 space-y-1">
                <CheckCircle size={28} className="mx-auto text-emerald-500 mb-1" />
                <p className="text-xs font-bold text-slate-700">All Settled Up!</p>
                <p className="text-[11px] text-slate-400">No outstanding debts in this group.</p>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: EXPENSES & HISTORY (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white rounded-3xl border border-gray-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] p-5">
            <div className="flex items-center justify-between pb-3.5 border-b border-gray-100">
              <h2 className="font-bold text-base text-slate-900 flex items-center gap-2">
                <Receipt size={18} className="text-indigo-600" />
                Group Expenses ({expenses?.length || 0})
              </h2>
              <span className="text-[11px] font-semibold text-slate-500">Live Ledger</span>
            </div>

            {expenses?.length > 0 ? (
              <div className="divide-y divide-gray-100">
                {expenses.map((e) => {
                  const isExpanded = expandedExpenseId === e.id;
                  const canDelete = e.paid_by === user.id || isAdmin;

                  return (
                    <div key={e.id} className="py-3.5 transition-colors">
                      <div className="flex items-center justify-between gap-3">
                        <div
                          className="flex-1 min-w-0 cursor-pointer"
                          onClick={() => setExpandedExpenseId(isExpanded ? null : e.id)}
                        >
                          <div className="flex items-center gap-2">
                            <h3 className="font-bold text-xs sm:text-sm text-slate-900 truncate">
                              {e.title}
                            </h3>
                            <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                              {e.category}
                            </span>
                            {e.is_multiple_payers && (
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">
                                Multi-Payer
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            Paid by <span className="font-medium text-slate-600">{e.paid_by_name}</span> ·{" "}
                            {formatDate(e.expense_date)} · {e.split_type} split
                          </p>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="font-black text-sm text-slate-900">
                            {formatCurrency(e.amount_num)}
                          </span>

                          <button
                            onClick={() => setExpandedExpenseId(isExpanded ? null : e.id)}
                            className="p-1 text-slate-400 hover:text-slate-600"
                            title="Toggle split breakdown"
                          >
                            {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                          </button>

                          {canDelete && (
                            <button
                              onClick={() => handleDeleteExpense(e.id, e.title)}
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                              title="Delete bill"
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Expandable Split Participants Breakdown */}
                      {isExpanded && (
                        <div className="mt-3 pt-3 border-t border-gray-100 bg-slate-50/70 rounded-2xl p-3.5 space-y-2">
                          <p className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                            Split Distribution
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                            {e.splits?.map((sp) => (
                              <div
                                key={sp.id}
                                className="flex items-center justify-between p-2 rounded-xl bg-white border border-gray-100"
                              >
                                <span className="text-slate-700 font-medium">{sp.user_name}</span>
                                <span className="font-bold text-slate-900">
                                  {formatCurrency(sp.amount_num)}
                                  {sp.percentage ? ` (${sp.percentage}%)` : ""}
                                </span>
                              </div>
                            ))}
                          </div>

                          {e.payers && e.payers.length > 1 && (
                            <div className="mt-2 pt-2 border-t border-gray-200/60">
                              <p className="text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                                Payers
                              </p>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                                {e.payers.map((p) => (
                                  <div
                                    key={p.id}
                                    className="flex items-center justify-between p-2 rounded-xl bg-white border border-gray-100"
                                  >
                                    <span className="text-slate-700 font-medium">{p.user_name}</span>
                                    <span className="font-bold text-indigo-600">
                                      {formatCurrency(p.amount_num)}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-12 text-center text-slate-400 space-y-2">
                <Receipt size={36} className="mx-auto text-slate-300" />
                <p className="text-xs font-bold text-slate-700">No expenses recorded yet</p>
                <p className="text-[11px] text-slate-400">Click Add Expense to record the first bill.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Add Expense Modal */}
      {showAddExpense && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleAddExpense}
            className="bg-white rounded-3xl shadow-2xl p-6 w-full max-w-md space-y-4 border border-gray-100"
          >
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h2 className="text-base font-bold text-slate-900">Add Group Expense</h2>
              <button
                type="button"
                onClick={() => setShowAddExpense(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X size={18} />
              </button>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Title *</label>
              <input
                value={expenseForm.title}
                onChange={(e) => setExpenseForm({ ...expenseForm, title: e.target.value })}
                required
                minLength={2}
                placeholder="e.g. Dinner at Domino's"
                className="w-full border border-gray-300 rounded-xl px-3.5 py-2 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Amount (₹) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={expenseForm.amount}
                  onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })}
                  required
                  placeholder="500.00"
                  className="w-full border border-gray-300 rounded-xl px-3.5 py-2 text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Date *</label>
                <input
                  type="date"
                  value={expenseForm.expense_date}
                  onChange={(e) => setExpenseForm({ ...expenseForm, expense_date: e.target.value })}
                  className="w-full border border-gray-300 rounded-xl px-3.5 py-2 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Category</label>
                <select
                  value={expenseForm.category}
                  onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value })}
                  className="w-full border border-gray-300 rounded-xl px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Split Type</label>
                <select
                  value={expenseForm.split_type}
                  onChange={(e) => setExpenseForm({ ...expenseForm, split_type: e.target.value })}
                  className="w-full border border-gray-300 rounded-xl px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                >
                  <option value="equal">Equal</option>
                  <option value="unequal">Unequal</option>
                  <option value="percentage">Percentage</option>
                </select>
              </div>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl py-2.5 text-xs transition-colors disabled:opacity-50 mt-2"
            >
              {submitting ? "Adding..." : "+ Add Expense"}
            </button>
          </form>
        </div>
      )}

      {/* Add Member Modal */}
      {showAddMember && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleAddMember}
            className="bg-white rounded-3xl shadow-2xl p-6 w-full max-w-sm space-y-4 border border-gray-100"
          >
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h2 className="text-base font-bold text-slate-900">Add Group Member</h2>
              <button
                type="button"
                onClick={() => setShowAddMember(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X size={18} />
              </button>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Member Email</label>
              <input
                type="email"
                value={memberEmail}
                onChange={(e) => setMemberEmail(e.target.value)}
                required
                placeholder="user@example.com"
                className="w-full border border-gray-300 rounded-xl px-3.5 py-2 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl py-2.5 text-xs transition-colors disabled:opacity-50"
            >
              {submitting ? "Adding..." : "Add Member"}
            </button>
          </form>
        </div>
      )}

      {/* Settle Debt Modal */}
      {showSettleModal && selectedSettlement && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleRecordSettlement}
            className="bg-white rounded-3xl shadow-2xl p-6 w-full max-w-md space-y-4 border border-gray-100 animate-in fade-in zoom-in-95 duration-150"
          >
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <CheckCircle size={18} className="text-emerald-600" />
                <h2 className="text-base font-bold text-slate-900">Record Settlement</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowSettleModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X size={18} />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Record payment from <span className="font-bold">{selectedSettlement.payer_name}</span> to{" "}
              <span className="font-bold">{selectedSettlement.receiver_name}</span>.
            </p>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Payment Amount (₹) *</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                max={selectedSettlement.amount_num}
                value={settleForm.amount}
                onChange={(e) => setSettleForm({ ...settleForm, amount: e.target.value })}
                required
                className="w-full border border-gray-300 rounded-xl px-3.5 py-2 text-sm font-bold outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <span className="text-[10px] text-slate-400">
                Max debt: {formatCurrency(selectedSettlement.amount_num)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Method</label>
                <select
                  value={settleForm.payment_method}
                  onChange={(e) => setSettleForm({ ...settleForm, payment_method: e.target.value })}
                  className="w-full border border-gray-300 rounded-xl px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Reference / Note</label>
                <input
                  type="text"
                  placeholder="UPI Ref ID, Cash note"
                  value={settleForm.reference}
                  onChange={(e) => setSettleForm({ ...settleForm, reference: e.target.value })}
                  className="w-full border border-gray-300 rounded-xl px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl py-2.5 text-xs transition-colors disabled:opacity-50 mt-2 cursor-pointer shadow-sm"
            >
              {submitting ? "Confirming..." : "Confirm & Settle Payment"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
