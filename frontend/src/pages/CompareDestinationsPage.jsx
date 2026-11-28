import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { extractErrorMessage } from "../api/client";
import { formatCurrency } from "../utils/format";
import { Split, ArrowLeft, Check, Sparkles, Building, MapPin, Compass } from "lucide-react";

export default function CompareDestinationsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    start_location: "Delhi",
    destination_ids: ["manali", "goa", "rishikesh", "jaipur"],
    num_travelers: 3,
    num_days: 4,
    travel_mode: "Train",
    accommodation_preference: "Standard",
  });

  const runComparison = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.post("/trips/compare", form);
      setData(res.data?.data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runComparison();
  }, []);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-gray-200">
        <Link to="/trips" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800">
          <ArrowLeft size={16} /> Back to Trips
        </Link>
        <h1 className="font-display text-xl font-bold text-gray-900 flex items-center gap-2">
          <Split size={20} className="text-emerald-500" />
          Destination Comparison Matrix
        </h1>
      </div>

      {error && <div className="p-3.5 bg-red-50 text-red-600 rounded-xl text-sm">{error}</div>}

      {/* Control Bar */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div>
          <label className="block text-gray-400 font-semibold uppercase mb-1">Origin City</label>
          <input
            type="text"
            value={form.start_location}
            onChange={(e) => setForm({ ...form, start_location: e.target.value })}
            className="w-full border border-gray-300 rounded-lg px-2.5 py-1.5 outline-none focus:ring-1 focus:ring-emerald-500 font-medium"
          />
        </div>
        <div>
          <label className="block text-gray-400 font-semibold uppercase mb-1">Travelers & Days</label>
          <div className="flex gap-2">
            <input
              type="number"
              min="1"
              value={form.num_travelers}
              onChange={(e) => setForm({ ...form, num_travelers: parseInt(e.target.value || 1) })}
              className="w-1/2 border border-gray-300 rounded-lg px-2.5 py-1.5 font-medium"
            />
            <input
              type="number"
              min="1"
              value={form.num_days}
              onChange={(e) => setForm({ ...form, num_days: parseInt(e.target.value || 1) })}
              className="w-1/2 border border-gray-300 rounded-lg px-2.5 py-1.5 font-medium"
            />
          </div>
        </div>
        <div>
          <label className="block text-gray-400 font-semibold uppercase mb-1">Mode & Stay</label>
          <div className="flex gap-2">
            <select
              value={form.travel_mode}
              onChange={(e) => setForm({ ...form, travel_mode: e.target.value })}
              className="w-1/2 border border-gray-300 rounded-lg px-1 py-1.5 font-medium"
            >
              <option value="Train">Train</option>
              <option value="Bus">Bus</option>
              <option value="Car">Car</option>
              <option value="Flight">Flight</option>
            </select>
            <select
              value={form.accommodation_preference}
              onChange={(e) => setForm({ ...form, accommodation_preference: e.target.value })}
              className="w-1/2 border border-gray-300 rounded-lg px-1 py-1.5 font-medium"
            >
              <option value="Budget">Budget</option>
              <option value="Standard">Standard</option>
              <option value="Premium">Premium</option>
            </select>
          </div>
        </div>
        <div className="flex items-end">
          <button
            onClick={runComparison}
            disabled={loading}
            className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-semibold py-1.5 rounded-lg transition-colors text-xs"
          >
            {loading ? "Calculating..." : "Re-compare"}
          </button>
        </div>
      </div>

      {/* Analytical Verdict Callout */}
      {data?.analysis_verdict && (
        <div className="bg-emerald-50/80 border border-emerald-100 rounded-2xl p-4 flex items-start gap-3">
          <Sparkles className="text-emerald-600 shrink-0 mt-0.5" size={20} />
          <div className="text-xs text-emerald-950 leading-relaxed">
            <span className="font-bold">Algorithmic Verdict:</span> {data.analysis_verdict}
          </div>
        </div>
      )}

      {/* Side-by-Side Comparison Grid */}
      {data?.destinations && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {data.destinations.map((d) => {
            const isEconomical = d.name === data.most_economical;
            const isClosest = d.name === data.closest;

            return (
              <div
                key={d.destination_id}
                className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-32 bg-slate-100 overflow-hidden">
                    <img src={d.image_url} alt={d.name} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                    <div className="absolute bottom-2.5 left-3 right-3 text-white">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                        {d.category}
                      </span>
                      <h3 className="font-bold text-base leading-tight">{d.name}</h3>
                      <p className="text-[11px] text-white/80">{d.state_country}</p>
                    </div>
                  </div>

                  <div className="p-4 space-y-3.5 text-xs">
                    {/* Badge row */}
                    <div className="flex flex-wrap gap-1">
                      {isEconomical && (
                        <span className="bg-emerald-100 text-emerald-700 font-bold px-2 py-0.5 rounded text-[10px]">
                          Most Economical
                        </span>
                      )}
                      {isClosest && (
                        <span className="bg-blue-100 text-blue-700 font-bold px-2 py-0.5 rounded text-[10px]">
                          Shortest Transit
                        </span>
                      )}
                    </div>

                    <div className="space-y-1.5 pb-2 border-b border-gray-100">
                      <div className="flex justify-between">
                        <span className="text-gray-400">Total Group Cost:</span>
                        <span className="font-bold text-gray-900">{formatCurrency(d.total_estimated_cost)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Per Person:</span>
                        <span className="font-bold text-emerald-600">{formatCurrency(d.per_person_cost)}</span>
                      </div>
                    </div>

                    <div className="space-y-1.5 pb-2 border-b border-gray-100">
                      <div className="flex justify-between">
                        <span className="text-gray-400">Distance:</span>
                        <span className="font-medium text-gray-700">{d.distance_km} km</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Travel Time:</span>
                        <span className="font-medium text-gray-700">{d.travel_time_hours} hrs</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Transport:</span>
                        <span className="font-medium text-gray-700">{formatCurrency(d.transport_cost)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Lodging:</span>
                        <span className="font-medium text-gray-700">{formatCurrency(d.accommodation_cost)}</span>
                      </div>
                    </div>

                    <div>
                      <span className="font-semibold text-gray-700 block mb-1">Key Attractions:</span>
                      <ul className="text-gray-500 space-y-0.5 list-disc list-inside">
                        {d.popular_attractions?.map((att, i) => (
                          <li key={i} className="truncate">
                            {att}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>

                <div className="p-4 pt-0">
                  <Link
                    to={`/trips/plan?destination=${encodeURIComponent(d.name)}`}
                    className="block text-center w-full bg-slate-50 hover:bg-emerald-50 hover:text-emerald-700 text-gray-700 font-semibold py-2 rounded-xl transition-colors text-xs border border-gray-200"
                  >
                    Select & Plan Itinerary
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
