import { useEffect, useState } from "react";
import api, { extractErrorMessage } from "../api/client";
import { formatCurrency } from "../utils/format";
import { ArrowLeftRight } from "lucide-react";

export default function SettlementsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/settlements")
      .then((r) => setData(r.data?.data))
      .catch((e) => setError(extractErrorMessage(e)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-t-2 border-emerald-500"></div></div>;

  const summary = data?.summary;
  const settlements = data?.settlements || [];

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-[#0F172A]">Settlements</h1>
      {error && <div className="bg-red-50 text-red-600 text-sm rounded-lg p-3">{error}</div>}

      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <p className="text-sm text-gray-500 mb-1">Net Balance</p>
            <p className={`text-xl font-bold ${summary.total_balance_num >= 0 ? "text-emerald-600" : "text-red-500"}`}>{formatCurrency(summary.total_balance_num)}</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <p className="text-sm text-gray-500 mb-1">You Are Owed</p>
            <p className="text-xl font-bold text-emerald-600">{formatCurrency(summary.you_are_owed_num)}</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <p className="text-sm text-gray-500 mb-1">You Owe</p>
            <p className="text-xl font-bold text-red-500">{formatCurrency(summary.you_owe_num)}</p>
          </div>
        </div>
      )}

      {/* Group pending settlements */}
      {summary?.groups?.some((g) => g.pending_settlements.length > 0) && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <h2 className="font-semibold text-lg mb-4">Pending Settlements by Group</h2>
          {summary.groups.filter((g) => g.pending_settlements.length > 0).map((g) => (
            <div key={g.group_id} className="mb-4 last:mb-0">
              <h3 className="text-sm font-medium text-gray-600 mb-2">{g.group_name} ({g.group_type})</h3>
              {g.pending_settlements.map((tx, i) => (
                <div key={i} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0 ml-4">
                  <span className="text-sm">{tx.payer_name} → {tx.receiver_name}</span>
                  <span className="font-semibold text-sm">{formatCurrency(tx.amount_num)}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      {/* Settlement history */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
        <h2 className="font-semibold text-lg mb-4">Settlement History</h2>
        {settlements.length > 0 ? (
          <div className="space-y-3">
            {settlements.map((s) => (
              <div key={s.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                <div>
                  <p className="text-sm"><span className="font-medium">{s.payer_name}</span> → <span className="font-medium">{s.receiver_name}</span></p>
                  <p className="text-xs text-gray-400">{s.group_name} · {s.payment_method} {s.reference ? `· ${s.reference}` : ""}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-sm">{formatCurrency(s.amount_num)}</p>
                  <p className="text-xs text-gray-400">{s.status}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-400">
            <ArrowLeftRight size={36} className="mx-auto mb-3 opacity-50" />
            <p>No settlements recorded yet.</p>
          </div>
        )}
      </div>
    </div>
  );
}
