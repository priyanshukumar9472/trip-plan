import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { extractErrorMessage } from "../api/client";
import { formatCurrency, formatDate } from "../utils/format";
import {
  Compass,
  Plus,
  ArrowRight,
  Calendar,
  Users,
  PiggyBank,
  Sparkles,
  TrendingUp,
  MapPin,
  Split,
} from "lucide-react";
import TravelAIAssistantModal from "../components/TravelAIAssistantModal";

export default function TripsDashboardPage() {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [aiModalOpen, setAiModalOpen] = useState(false);

  const fetchTrips = () => {
    setLoading(true);
    api
      .get("/trips")
      .then((r) => setTrips(r.data?.data?.trips || []))
      .catch((e) => setError(extractErrorMessage(e)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchTrips();
  }, []);

  const totalTripBudget = trips.reduce((sum, t) => sum + (t.budget_total_num || 0), 0);
  const activeTripsCount = trips.filter((t) => t.status !== "completed" && t.status !== "cancelled").length;

  return (
    <div className="space-y-6">
      {/* Top Banner / Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F172A] flex items-center gap-2">
            <Compass className="text-emerald-500" size={28} />
            Smart Trip Planner
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Discover destinations, simulate group budgets, and split travel expenses transparently.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setAiModalOpen(true)}
            className="flex items-center gap-1.5 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white text-sm font-medium px-3.5 py-2 rounded-lg shadow-sm transition-all"
          >
            <Sparkles size={16} /> Travel AI
          </button>
          <Link
            to="/trips/compare"
            className="flex items-center gap-1.5 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 text-sm font-medium px-3.5 py-2 rounded-lg transition-colors"
          >
            <Split size={16} className="text-blue-500" /> Compare
          </Link>
          <Link
            to="/trips/plan"
            className="flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-medium px-4 py-2 rounded-lg shadow-sm transition-colors"
          >
            <Plus size={16} /> Plan New Trip
          </Link>
        </div>
      </div>

      {error && <div className="bg-red-50 text-red-600 text-sm rounded-lg p-3">{error}</div>}

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider font-semibold text-gray-400">Active Trips</p>
            <p className="text-2xl font-bold text-[#0F172A] mt-1">{activeTripsCount}</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Calendar size={22} />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider font-semibold text-gray-400">Total Planned Budgets</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1">{formatCurrency(totalTripBudget)}</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
            <PiggyBank size={22} />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider font-semibold text-gray-400">Travel Community</p>
            <p className="text-2xl font-bold text-blue-600 mt-1">{trips.length} Itineraries</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Users size={22} />
          </div>
        </div>
      </div>

      {/* Trips Grid */}
      {loading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-emerald-500"></div>
        </div>
      ) : trips.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-12 text-center max-w-xl mx-auto space-y-4">
          <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 mx-auto flex items-center justify-center">
            <Compass size={32} />
          </div>
          <h3 className="font-display font-semibold text-xl text-gray-800">No Trips Planned Yet</h3>
          <p className="text-sm text-gray-500 leading-relaxed">
            Ready for your next weekend escape or road trip? Use our intelligent planner to calculate per-person costs,
            generate day-wise schedules, and collect group savings seamlessly.
          </p>
          <div className="pt-2">
            <Link
              to="/trips/plan"
              className="inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white font-medium text-sm px-5 py-2.5 rounded-xl transition-colors shadow-sm"
            >
              <Plus size={18} /> Start Trip Planning Wizard
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {trips.map((t) => (
            <Link
              key={t.id}
              to={`/trips/${t.id}`}
              className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all overflow-hidden flex flex-col group"
            >
              {/* Cover Image */}
              <div className="relative h-44 bg-slate-100 overflow-hidden">
                <img
                  src={
                    t.cover_image ||
                    "https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=800&q=80"
                  }
                  alt={t.destination_city}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                <span className="absolute top-3 right-3 text-xs font-semibold px-2.5 py-1 rounded-full bg-white/90 backdrop-blur-sm text-emerald-700 shadow-sm capitalize">
                  {t.status}
                </span>
                <div className="absolute bottom-3 left-3 right-3 text-white">
                  <p className="text-xs text-white/80 flex items-center gap-1 font-medium">
                    <MapPin size={12} className="text-emerald-400" />
                    {t.start_location} → {t.destination_city}
                  </p>
                  <h3 className="font-semibold text-lg leading-tight truncate mt-0.5">{t.title}</h3>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
                <div className="grid grid-cols-2 gap-2 text-xs text-gray-500">
                  <div className="flex items-center gap-1.5">
                    <Calendar size={14} className="text-gray-400" />
                    <span>{formatDate(t.start_date)}</span>
                  </div>
                  <div className="flex items-center gap-1.5 justify-end">
                    <Users size={14} className="text-gray-400" />
                    <span>{t.num_travelers} Travelers ({t.num_days}d)</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-gray-100 flex items-center justify-between">
                  <div>
                    <span className="text-[11px] text-gray-400 block uppercase font-medium">Per Person</span>
                    <span className="font-bold text-base text-gray-800">
                      {formatCurrency(t.budget_per_person_num)}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] text-gray-400 block uppercase font-medium">Group Budget</span>
                    <span className="font-bold text-base text-emerald-600">
                      {formatCurrency(t.budget_total_num)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs font-medium text-emerald-600 pt-1 group-hover:translate-x-1 transition-transform">
                  <span>View Itinerary, Map & Ledger</span>
                  <ArrowRight size={14} />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* AI Assistant Modal */}
      <TravelAIAssistantModal isOpen={aiModalOpen} onClose={() => setAiModalOpen(false)} />
    </div>
  );
}
