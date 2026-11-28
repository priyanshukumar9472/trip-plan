import { useState } from "react";
import api, { extractErrorMessage } from "../api/client";
import { X, Plus, Receipt } from "lucide-react";
import { EXPENSE_CATEGORIES } from "../utils/format";

export default function NewBillModal({ isOpen, onClose, groups = [], onSuccess }) {
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [groupId, setGroupId] = useState("");
  const [category, setCategory] = useState("Food & Dining");
  const [expenseDate, setExpenseDate] = useState(new Date().toISOString().slice(0, 10));
  const [splitType, setSplitType] = useState("equal");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!groupId) {
      setError("Please select a group for this bill.");
      return;
    }
    setLoading(true);
    setError("");

    try {
      await api.post("/expenses", {
        group_id: parseInt(groupId),
        title,
        amount: parseFloat(amount),
        category,
        expense_date: expenseDate,
        split_type: splitType,
      });
      setTitle("");
      setAmount("");
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 space-y-5 border border-gray-100 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between pb-3 border-b border-gray-100">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Receipt size={20} />
            </div>
            <div>
              <h3 className="font-bold text-lg text-gray-900">Create New Bill</h3>
              <p className="text-xs text-gray-400">Add an expense and split it with your group</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100">
            <X size={20} />
          </button>
        </div>

        {error && <div className="p-3 bg-red-50 text-red-600 rounded-xl text-xs">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs font-medium">
          <div>
            <label className="block text-gray-600 uppercase tracking-wider text-[10px] font-bold mb-1">
              Select Group *
            </label>
            <select
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              required
              className="w-full border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
            >
              <option value="">-- Choose a group --</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name} ({g.group_type})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-gray-600 uppercase tracking-wider text-[10px] font-bold mb-1">
              Bill / Expense Title *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Dinner at Domino's, Weekend Groceries"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-gray-600 uppercase tracking-wider text-[10px] font-bold mb-1">
                Amount (₹) *
              </label>
              <input
                type="number"
                step="0.01"
                min="1"
                required
                placeholder="750.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500 font-bold"
              />
            </div>
            <div>
              <label className="block text-gray-600 uppercase tracking-wider text-[10px] font-bold mb-1">
                Date *
              </label>
              <input
                type="date"
                required
                value={expenseDate}
                onChange={(e) => setExpenseDate(e.target.value)}
                className="w-full border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-gray-600 uppercase tracking-wider text-[10px] font-bold mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
              >
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-gray-600 uppercase tracking-wider text-[10px] font-bold mb-1">
                Split Method
              </label>
              <select
                value={splitType}
                onChange={(e) => setSplitType(e.target.value)}
                className="w-full border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
              >
                <option value="equal">Equal Split (1/N)</option>
                <option value="unequal">Custom Unequal</option>
                <option value="percentage">Percentage (%)</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#4F46E5] hover:bg-[#4338CA] text-white font-bold py-3 rounded-xl shadow-md transition-all text-sm flex items-center justify-center gap-2 mt-4 disabled:opacity-50"
          >
            {loading ? "Adding..." : "+ Add & Split Bill"}
          </button>
        </form>
      </div>
    </div>
  );
}
