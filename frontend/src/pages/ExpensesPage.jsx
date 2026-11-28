import { useEffect, useState } from "react";
import { useOutletContext, useSearchParams } from "react-router-dom";
import api, { extractErrorMessage } from "../api/client";
import { formatCurrency, formatDate, EXPENSE_CATEGORIES } from "../utils/format";
import { Receipt, Search, Plus, Filter } from "lucide-react";

export default function ExpensesPage() {
  const outletCtx = useOutletContext() || {};
  const openNewBill = outletCtx.openNewBill || (() => {});
  const [searchParams, setSearchParams] = useSearchParams();

  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({});

  const [searchTerm, setSearchTerm] = useState(searchParams.get("search") || "");
  const [selectedCategory, setSelectedCategory] = useState("");

  const fetchExpenses = () => {
    setLoading(true);
    let url = `/expenses?page=${page}&per_page=20`;
    if (searchTerm.trim()) {
      url += `&search=${encodeURIComponent(searchTerm.trim())}`;
    }
    if (selectedCategory) {
      url += `&category=${encodeURIComponent(selectedCategory)}`;
    }

    api
      .get(url)
      .then((r) => {
        setExpenses(r.data?.data?.expenses || []);
        setMeta(r.data?.meta || {});
      })
      .catch((e) => setError(extractErrorMessage(e)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchExpenses();
  }, [page, selectedCategory]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchExpenses();
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-gray-200/60">
        <div>
          <h1 className="font-display text-2xl font-black text-slate-900 tracking-tight">
            All Expenses & Bills
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            View, track and verify all shared expenses recorded across your groups
          </p>
        </div>
        <button
          onClick={openNewBill}
          className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-md transition-all self-start sm:self-auto cursor-pointer"
        >
          <Plus size={16} />
          <span>New Bill</span>
        </button>
      </div>

      {error && (
        <div className="bg-red-50 text-red-600 text-xs rounded-xl p-3 border border-red-200">
          {error}
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center gap-3">
        <form onSubmit={handleSearchSubmit} className="relative flex-1 w-full">
          <Search size={15} className="absolute left-3.5 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search bills by title or note..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-white border border-gray-200 rounded-xl pl-9 pr-4 py-2 text-xs font-medium placeholder:text-slate-400 outline-none focus:border-indigo-500 shadow-2xs"
          />
        </form>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter size={15} className="text-slate-400 hidden sm:inline" />
          <select
            value={selectedCategory}
            onChange={(e) => {
              setSelectedCategory(e.target.value);
              setPage(1);
            }}
            className="w-full sm:w-48 bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs font-medium outline-none focus:border-indigo-500 shadow-2xs"
          >
            <option value="">All Categories</option>
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table / List */}
      {loading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-indigo-600"></div>
        </div>
      ) : expenses.length === 0 ? (
        <div className="bg-white rounded-3xl border border-gray-100 shadow-2xs text-center py-16 text-slate-400 space-y-2">
          <Receipt size={44} className="mx-auto text-slate-300" />
          <p className="text-xs font-bold text-slate-700">No expenses found</p>
          <p className="text-[11px] text-slate-400">
            {searchTerm || selectedCategory
              ? "Try adjusting your search filters."
              : "Click New Bill to create your first shared expense!"}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-gray-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-gray-100 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-5 py-3.5">Bill Title</th>
                  <th className="px-4 py-3.5">Group</th>
                  <th className="px-4 py-3.5">Paid By</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {expenses.map((e) => (
                  <tr key={e.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-3.5 font-bold text-slate-800">
                      <div className="flex items-center gap-2">
                        <span>{e.title}</span>
                        {e.is_multiple_payers && (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                            Multi-Payer
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 font-medium">{e.group_name}</td>
                    <td className="px-4 py-3.5 text-slate-600">{e.paid_by_name}</td>
                    <td className="px-4 py-3.5">
                      <span className="bg-slate-100 text-slate-600 rounded-full px-2.5 py-0.5 text-[10px] font-medium">
                        {e.category}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-slate-400">{formatDate(e.expense_date)}</td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full capitalize ${
                          e.settlement_status === "settled"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {e.settlement_status || "Unsettled"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right font-black text-slate-900 text-sm">
                      {formatCurrency(e.amount_num)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {meta.pages > 1 && (
            <div className="flex items-center justify-between px-5 py-3.5 border-t border-gray-100 text-xs">
              <span className="text-slate-500">
                Page {meta.page} of {meta.pages} ({meta.total} bills total)
              </span>
              <div className="flex gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                  className="px-3 py-1.5 border border-gray-200 rounded-xl hover:bg-slate-50 disabled:opacity-40 font-semibold cursor-pointer"
                >
                  Prev
                </button>
                <button
                  disabled={page >= meta.pages}
                  onClick={() => setPage(page + 1)}
                  className="px-3 py-1.5 border border-gray-200 rounded-xl hover:bg-slate-50 disabled:opacity-40 font-semibold cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
