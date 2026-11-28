import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api, { extractErrorMessage } from "../api/client";
import { formatCurrency } from "../utils/format";
import {
  Compass,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  MapPin,
  Calendar,
  Users,
  Wallet,
  CheckCircle2,
  Train,
  Car,
  Bus,
  Plane,
  Building,
  AlertTriangle,
  AlertCircle,
  Clock,
  ShieldCheck,
  Check,
  Utensils,
  Ticket,
  Coins,
  TrendingDown,
  Info,
} from "lucide-react";

const TRAVEL_PREFERENCES = [
  "Mountains",
  "Beaches",
  "Adventure",
  "Historical places",
  "Religious places",
  "Nature",
  "Shopping",
];

const TRAVEL_MODES = [
  { mode: "Train", icon: Train, desc: "Sleeper / 3AC comfort" },
  { mode: "Bus", icon: Bus, desc: "AC Volvo / Express" },
  { mode: "Car", icon: Car, desc: "Road trip & shared fuel" },
  { mode: "Bike", icon: Compass, desc: "Solo or pair expedition" },
  { mode: "Flight", icon: Plane, desc: "Fastest travel" },
];

const ACCOMMODATION_TIERS = [
  { tier: "Budget", desc: "Clean hostels & dorms (~₹1,000-1,400/night)" },
  { tier: "Standard", desc: "3-star hotels & boutique homestays (~₹2,500-3,200/night)" },
  { tier: "Premium", desc: "Resorts & heritage villas (~₹6,000+/night)" },
];

export default function PlanTripWizardPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Step 1: Form state
  const [form, setForm] = useState({
    title: "",
    start_location: "Dehradun",
    destination_city: "",
    budget_type: "total", // "total" | "per_person"
    budget_amount: "15000",
    num_travelers: "2",
    start_date: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    end_date: new Date(Date.now() + 16 * 86400000).toISOString().slice(0, 10),
    travel_preference: "Mountains",
    travel_mode: "Train",
    accommodation_preference: "Standard",
    food_preference: "Any",
  });

  // Step 2: Recommendations state
  const [recommendations, setRecommendations] = useState([]);
  const [selectedOption, setSelectedOption] = useState(null);

  // Computed helper for budget amounts
  const travelersCount = Math.max(parseInt(form.num_travelers || 1, 10), 1);
  const enteredAmount = parseFloat(form.budget_amount || 0);
  const computedTotalBudget =
    form.budget_type === "per_person" ? enteredAmount * travelersCount : enteredAmount;
  const computedPerPersonBudget =
    form.budget_type === "per_person"
      ? enteredAmount
      : travelersCount > 0
      ? enteredAmount / travelersCount
      : 0;

  // Validate Step 1 and fetch recommendations
  const handleProceedToStep2 = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.start_location.trim()) {
      setError("Please provide a starting location.");
      return;
    }
    if (!form.destination_city.trim()) {
      setError("Please enter your preferred travel destination.");
      return;
    }
    if (new Date(form.end_date) < new Date(form.start_date)) {
      setError("Trip end date cannot be earlier than start date.");
      return;
    }
    if (enteredAmount <= 0) {
      setError("Please enter a valid positive budget amount.");
      return;
    }

    setLoading(true);
    try {
      const days = Math.max(
        Math.round((new Date(form.end_date) - new Date(form.start_date)) / 86400000) + 1,
        1
      );

      const res = await api.post("/trips/recommendations", {
        start_location: form.start_location.trim(),
        budget_type: form.budget_type,
        budget: enteredAmount,
        total_budget: computedTotalBudget,
        num_travelers: travelersCount,
        num_days: days,
        travel_preference: form.travel_preference,
        travel_mode: form.travel_mode,
        accommodation_preference: form.accommodation_preference,
        destination_query: form.destination_city.trim(),
      });

      const list = res.data?.data?.recommendations || [];
      if (list.length === 0) {
        setError("No suitable destinations found. Try adjusting your budget or preferences.");
        return;
      }
      setRecommendations(list);
      setSelectedOption(list[0]);
      setStep(2);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  // Finalize & Create Trip in Database
  const handleCreateTrip = async () => {
    if (!selectedOption) return;
    setLoading(true);
    setError("");

    try {
      const dest = selectedOption.destination;
      const tripTitle =
        form.title.trim() || `${form.travel_preference} Trip to ${dest.name}`;
      const days = Math.max(
        Math.round((new Date(form.end_date) - new Date(form.start_date)) / 86400000) + 1,
        1
      );

      const res = await api.post("/trips", {
        title: tripTitle,
        start_location: form.start_location.trim(),
        destination_city: dest.name,
        destination_state_country: dest.state_country,
        budget_type: form.budget_type,
        budget_total: computedTotalBudget,
        budget_per_person: computedPerPersonBudget,
        num_travelers: travelersCount,
        start_date: form.start_date,
        end_date: form.end_date,
        num_days: days,
        travel_preference: form.travel_preference,
        travel_mode: form.travel_mode,
        accommodation_preference: form.accommodation_preference,
        food_preference: form.food_preference,
        description: `Organized via SmartSplit AI. Destination: ${dest.name} (${dest.category}). Budget Limit: ${formatCurrency(
          computedTotalBudget
        )} (${formatCurrency(computedPerPersonBudget)}/person).`,
      });

      const createdTrip = res.data?.data?.trip;
      navigate(`/trips/${createdTrip.id}`);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  // Helper for budget status styling
  const getStatusBadge = (status, isWithin) => {
    if (status === "within_budget" || (isWithin && status !== "near_budget")) {
      return {
        badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
        pillClass: "bg-emerald-500",
        icon: CheckCircle2,
        label: "Within Budget",
        textColor: "text-emerald-700",
      };
    }
    if (status === "near_budget") {
      return {
        badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
        pillClass: "bg-amber-500",
        icon: AlertCircle,
        label: "Near Budget Limit (90%+)",
        textColor: "text-amber-700",
      };
    }
    return {
      badgeClass: "bg-rose-50 text-rose-800 border-rose-200",
      pillClass: "bg-rose-500",
      icon: AlertTriangle,
      label: "Over Target Budget",
      textColor: "text-rose-700",
    };
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Step Indicator Header */}
      <div className="flex items-center justify-between pb-4 border-b border-gray-200/80">
        <div>
          <h1 className="font-display text-2xl font-black text-slate-900 flex items-center gap-2">
            <Compass className="text-indigo-600" size={26} />
            Smart Trip Planning Wizard
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Step {step} of 3 —{" "}
            {step === 1
              ? "Trip Preferences & Budget Constraint"
              : step === 2
              ? "Destination Benchmarks & Cost Breakdown"
              : "Itinerary & Confirmation"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                step === s
                  ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/30"
                  : step > s
                  ? "bg-indigo-100 text-indigo-700"
                  : "bg-slate-100 text-slate-400"
              }`}
            >
              {step > s ? <Check size={14} /> : s}
            </div>
          ))}
        </div>
      </div>

      {error && (
        <div className="bg-red-50 text-red-700 text-xs rounded-2xl p-4 border border-red-200 flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError("")} className="font-bold underline ml-2 cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* STEP 1: Input Form */}
      {step === 1 && (
        <form
          onSubmit={handleProceedToStep2}
          className="bg-white rounded-3xl border border-gray-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] p-6 sm:p-8 space-y-6"
        >
          {/* Trip Name & Origin */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Trip Name / Goal (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g., Weekend Getaway, Manali Trek, Rishikesh Rafting"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full border border-gray-300 rounded-xl px-3.5 py-2.5 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Starting Location (City) *
              </label>
              <div className="relative">
                <MapPin className="absolute left-3.5 top-3 text-slate-400" size={16} />
                <input
                  type="text"
                  required
                  placeholder="e.g., Dehradun, Delhi, Mumbai"
                  value={form.start_location}
                  onChange={(e) => setForm({ ...form, start_location: e.target.value })}
                  className="w-full pl-9 border border-gray-300 rounded-xl px-3.5 py-2.5 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
          </div>

          {/* Budget Constraint & Travelers Configuration */}
          <div className="bg-slate-50/80 p-5 rounded-2xl border border-slate-200/80 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
                  Budget Constraint Mode
                </span>
                <span className="text-[11px] text-slate-500">
                  Select whether you are setting a total group budget or a budget per individual traveler.
                </span>
              </div>
              <div className="inline-flex p-1 bg-white border border-gray-200 rounded-xl shadow-2xs">
                <button
                  type="button"
                  onClick={() => setForm({ ...form, budget_type: "total" })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    form.budget_type === "total"
                      ? "bg-indigo-600 text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  👥 Total Group Budget
                </button>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, budget_type: "per_person" })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    form.budget_type === "per_person"
                      ? "bg-indigo-600 text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  👤 Per-Person Budget
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  {form.budget_type === "per_person" ? "Per-Person Budget (₹) *" : "Total Group Budget (₹) *"}
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-2.5 text-slate-400 text-sm font-bold">₹</span>
                  <input
                    type="number"
                    required
                    min="500"
                    step="100"
                    value={form.budget_amount}
                    onChange={(e) => setForm({ ...form, budget_amount: e.target.value })}
                    className="w-full pl-8 border border-gray-300 rounded-xl px-3.5 py-2.5 text-xs outline-none focus:ring-2 focus:ring-indigo-500 font-bold text-slate-900"
                  />
                </div>
                <div className="mt-1.5 text-[11px] text-indigo-700 font-semibold flex items-center gap-1">
                  <Info size={12} />
                  {form.budget_type === "per_person"
                    ? `Group Total: ${formatCurrency(computedTotalBudget)} (${travelersCount} travelers)`
                    : `Per Person: ${formatCurrency(computedPerPersonBudget)} (${travelersCount} travelers)`}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Number of Travelers *
                </label>
                <div className="relative">
                  <Users className="absolute left-3.5 top-2.5 text-slate-400" size={16} />
                  <input
                    type="number"
                    required
                    min="1"
                    max="50"
                    value={form.num_travelers}
                    onChange={(e) => setForm({ ...form, num_travelers: e.target.value })}
                    className="w-full pl-9 border border-gray-300 rounded-xl px-3.5 py-2.5 text-xs outline-none focus:ring-2 focus:ring-indigo-500 font-bold"
                  />
                </div>
                <p className="text-[10px] text-slate-400 mt-1">
                  Hotel rooms calculated as {Math.ceil(travelersCount / 2)} double-occupancy room(s).
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Specific Destination *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Rishikesh, Manali, Dehradun"
                  value={form.destination_city}
                  onChange={(e) => setForm({ ...form, destination_city: e.target.value })}
                  className="w-full border border-gray-300 rounded-xl px-3.5 py-2.5 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  Enter your preferred travel destination.
                </p>
              </div>
            </div>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Start Date *
              </label>
              <div className="relative">
                <Calendar className="absolute left-3.5 top-2.5 text-slate-400" size={16} />
                <input
                  type="date"
                  required
                  value={form.start_date}
                  onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                  className="w-full pl-9 border border-gray-300 rounded-xl px-3.5 py-2.5 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                End Date *
              </label>
              <div className="relative">
                <Calendar className="absolute left-3.5 top-2.5 text-slate-400" size={16} />
                <input
                  type="date"
                  required
                  value={form.end_date}
                  onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                  className="w-full pl-9 border border-gray-300 rounded-xl px-3.5 py-2.5 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
          </div>

          {/* Travel Preference Chips */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Travel Preference Vibe *
            </label>
            <div className="flex flex-wrap gap-2">
              {TRAVEL_PREFERENCES.map((pref) => (
                <button
                  type="button"
                  key={pref}
                  onClick={() => setForm({ ...form, travel_preference: pref })}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                    form.travel_preference === pref
                      ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                      : "bg-slate-50 text-slate-600 border-gray-200 hover:bg-slate-100"
                  }`}
                >
                  {pref}
                </button>
              ))}
            </div>
          </div>

          {/* Travel Mode Cards */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Primary Travel Mode *
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {TRAVEL_MODES.map((item) => (
                <button
                  type="button"
                  key={item.mode}
                  onClick={() => setForm({ ...form, travel_mode: item.mode })}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                    form.travel_mode === item.mode
                      ? "border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-500/20"
                      : "border-gray-200 bg-white hover:border-gray-300"
                  }`}
                >
                  <item.icon
                    size={20}
                    className={form.travel_mode === item.mode ? "text-indigo-600" : "text-slate-400"}
                  />
                  <p className="font-bold text-xs mt-1.5 text-slate-800">{item.mode}</p>
                  <p className="text-[10px] text-slate-400 line-clamp-1">{item.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Accommodation Preference */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Accommodation Preference *
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {ACCOMMODATION_TIERS.map((tier) => (
                <button
                  type="button"
                  key={tier.tier}
                  onClick={() => setForm({ ...form, accommodation_preference: tier.tier })}
                  className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                    form.accommodation_preference === tier.tier
                      ? "border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-500/20"
                      : "border-gray-200 bg-white hover:border-gray-300"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-slate-800">{tier.tier}</span>
                    <Building
                      size={16}
                      className={
                        form.accommodation_preference === tier.tier
                          ? "text-indigo-600"
                          : "text-slate-400"
                      }
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">{tier.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3.5 rounded-2xl shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50 text-xs cursor-pointer"
          >
            {loading ? (
              <span>Evaluating Geodesic Benchmarks & Budget Feasibility...</span>
            ) : (
              <>
                <Sparkles size={16} /> Get AI Destination Recommendations <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>
      )}

      {/* STEP 2: AI Destination Recommendations & Budget Comparison */}
      {step === 2 && (
        <div className="space-y-6">
          {/* Header Summary Pill */}
          <div className="bg-indigo-50/80 border border-indigo-100 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <Sparkles className="text-indigo-600 shrink-0 mt-0.5" size={20} />
              <div className="text-xs text-indigo-950 leading-relaxed">
                <span className="font-bold">Transparent Distance & Cost Engine:</span> Destinations are strictly
                evaluated against your budget limit of{" "}
                <span className="font-bold text-indigo-800">{formatCurrency(computedTotalBudget)}</span>{" "}
                ({formatCurrency(computedPerPersonBudget)}/person). Starting from{" "}
                <span className="font-bold text-slate-800">{form.start_location}</span>.
              </div>
            </div>
            <div className="text-xs font-bold text-indigo-700 shrink-0 self-end sm:self-center">
              {recommendations.length} Destination{recommendations.length > 1 ? "s" : ""} Benchmarked
            </div>
          </div>

          {/* Destination Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recommendations.map((item, idx) => {
              const d = item.destination;
              const b = item.budget_details;
              const isSelected = selectedOption?.destination?.id === d.id;
              const statusCfg = getStatusBadge(b.budget_status, b.is_within_budget);
              const StatusIcon = statusCfg.icon;

              return (
                <div
                  key={d.id || idx}
                  onClick={() => setSelectedOption(item)}
                  className={`bg-white rounded-3xl border transition-all cursor-pointer p-5 flex flex-col justify-between space-y-4 ${
                    isSelected
                      ? "border-indigo-600 ring-2 ring-indigo-500/20 shadow-md"
                      : "border-gray-200 hover:border-gray-300 shadow-2xs"
                  }`}
                >
                  <div className="space-y-3">
                    {/* Header */}
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full">
                          {d.category}
                        </span>
                        <h3 className="font-bold text-base text-slate-900 mt-1">{d.name}</h3>
                        <p className="text-[11px] text-slate-400">{d.state_country}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-[10px] text-slate-400 block">Suitability Score</span>
                        <span className="font-black text-lg text-indigo-600">
                          {Math.round(item.recommendation_score)}%
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed">
                      {item.recommendation_reason}
                    </p>

                    {/* Color-Coded Budget Feasibility Indicator Badge */}
                    <div
                      className={`p-2.5 rounded-2xl text-xs flex items-center justify-between border ${statusCfg.badgeClass}`}
                    >
                      <div className="flex items-center gap-1.5">
                        <StatusIcon size={16} />
                        <span className="font-bold text-[11px]">{statusCfg.label}</span>
                      </div>
                      <span className="font-bold text-[11px]">
                        {b.is_within_budget
                          ? `${formatCurrency(b.remaining_budget)} remaining`
                          : `+${formatCurrency(b.over_budget_amount || Math.abs(b.remaining_budget))} over limit`}
                      </span>
                    </div>

                    {/* Cost & Distance Metrics */}
                    <div className="grid grid-cols-3 gap-2 text-center text-xs bg-slate-50 p-2.5 rounded-2xl border border-gray-100">
                      <div>
                        <span className="text-[10px] text-slate-400 block">Total Cost</span>
                        <span className="font-black text-slate-800">
                          {formatCurrency(b.total_estimated_cost)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block">Per Person</span>
                        <span className="font-bold text-indigo-600">
                          {formatCurrency(b.per_person_cost)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block">Distance</span>
                        <span className="font-bold text-slate-700">
                          {b.distance_km === 0 ? "0 km (Same City)" : `${b.distance_km} km`}
                        </span>
                      </div>
                    </div>

                    {/* 5-Category Expense Breakdown */}
                    {b.category_breakdown && (
                      <div className="pt-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
                          Expense Breakdown
                        </span>
                        <div className="grid grid-cols-5 gap-1 text-[10px] text-center">
                          <div className="bg-slate-100/70 p-1.5 rounded-xl">
                            <span className="text-slate-500 block truncate">Transport</span>
                            <span className="font-bold text-slate-800">
                              {formatCurrency(b.category_breakdown.transportation)}
                            </span>
                          </div>
                          <div className="bg-slate-100/70 p-1.5 rounded-xl">
                            <span className="text-slate-500 block truncate">Hotel</span>
                            <span className="font-bold text-slate-800">
                              {formatCurrency(b.category_breakdown.accommodation)}
                            </span>
                          </div>
                          <div className="bg-slate-100/70 p-1.5 rounded-xl">
                            <span className="text-slate-500 block truncate">Food</span>
                            <span className="font-bold text-slate-800">
                              {formatCurrency(b.category_breakdown.food)}
                            </span>
                          </div>
                          <div className="bg-slate-100/70 p-1.5 rounded-xl">
                            <span className="text-slate-500 block truncate">Activities</span>
                            <span className="font-bold text-slate-800">
                              {formatCurrency(b.category_breakdown.activities)}
                            </span>
                          </div>
                          <div className="bg-slate-100/70 p-1.5 rounded-xl">
                            <span className="text-slate-500 block truncate">Misc</span>
                            <span className="font-bold text-slate-800">
                              {formatCurrency(b.category_breakdown.miscellaneous)}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Budget Optimization Insights if Over Budget */}
                    {!b.is_within_budget && b.optimization && (
                      <div className="bg-rose-50/70 border border-rose-200/80 rounded-2xl p-3 text-[11px] text-rose-950 space-y-2">
                        <div className="flex items-center gap-1.5 font-bold text-rose-800">
                          <TrendingDown size={14} />
                          <span>Budget Optimization Suggestions</span>
                        </div>
                        <p className="text-slate-700">
                          Minimum required budget for this destination:{" "}
                          <span className="font-bold text-rose-800">
                            {formatCurrency(b.optimization.min_budget_required)}
                          </span>
                        </p>
                        <div className="space-y-1 text-slate-600">
                          {b.optimization.transport_suggestion && (
                            <p>• {b.optimization.transport_suggestion}</p>
                          )}
                          {b.optimization.lodging_suggestion && (
                            <p>• {b.optimization.lodging_suggestion}</p>
                          )}
                          {b.optimization.activity_suggestion && (
                            <p>• {b.optimization.activity_suggestion}</p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Card Footer Selection */}
                  <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-slate-500">
                      {isSelected ? "✓ Selected Option" : "Click to select"}
                    </span>
                    <button
                      type="button"
                      className={`text-xs font-bold px-3 py-1.5 rounded-xl transition-colors cursor-pointer ${
                        isSelected
                          ? "bg-indigo-600 text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {isSelected ? "Selected" : "Select"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Navigation Buttons */}
          <div className="flex items-center justify-between pt-4">
            <button
              onClick={() => setStep(1)}
              className="flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              <ArrowLeft size={16} /> Back to Preferences
            </button>
            <button
              onClick={() => setStep(3)}
              disabled={!selectedOption}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-6 py-2.5 rounded-2xl shadow-md flex items-center gap-2 text-xs disabled:opacity-50 cursor-pointer"
            >
              Review Plan & Budget Breakdown <ArrowRight size={16} />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: Review, Budget Warning & Itinerary Preview */}
      {step === 3 && selectedOption && (
        <div className="bg-white rounded-3xl border border-gray-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] p-6 sm:p-8 space-y-6">
          {/* Header Summary */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-gray-100 gap-3">
            <div>
              <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider">
                Confirmed Destination
              </span>
              <h2 className="text-2xl font-black text-slate-900 mt-0.5">
                {selectedOption.destination.name}, {selectedOption.destination.state_country}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                {form.start_location} → {selectedOption.destination.name} · {travelersCount} Travelers ·{" "}
                {form.travel_mode} · {form.accommodation_preference} Lodging ·{" "}
                {selectedOption.budget_details.distance_km === 0
                  ? "0 km (Local Trip)"
                  : `${selectedOption.budget_details.distance_km} km`}
              </p>
            </div>
            <div className="text-left sm:text-right">
              <span className="text-xs text-slate-400 block">Total Estimated Cost</span>
              <span className="text-2xl font-black text-slate-900">
                {formatCurrency(selectedOption.budget_details.total_estimated_cost)}
              </span>
              <span className="text-xs text-slate-500 block">
                ({formatCurrency(selectedOption.budget_details.per_person_cost)} / person)
              </span>
            </div>
          </div>

          {/* Budget Feasibility Banner */}
          {(() => {
            const b = selectedOption.budget_details;
            const statusCfg = getStatusBadge(b.budget_status, b.is_within_budget);
            const StatusIcon = statusCfg.icon;

            return (
              <div className={`p-4 rounded-2xl border flex items-start gap-3 ${statusCfg.badgeClass}`}>
                <StatusIcon size={22} className="shrink-0 mt-0.5" />
                <div className="text-xs space-y-1">
                  <p className="font-bold text-sm">{statusCfg.label}</p>
                  <p className="text-slate-700">
                    Target Budget:{" "}
                    <span className="font-bold text-slate-900">{formatCurrency(b.total_budget)}</span>{" "}
                    ({formatCurrency(b.total_budget / travelersCount)}/person) · Estimated Cost:{" "}
                    <span className="font-bold text-slate-900">
                      {formatCurrency(b.total_estimated_cost)}
                    </span>{" "}
                    ·{" "}
                    {b.is_within_budget ? (
                      <span className="font-bold text-emerald-800">
                        Remaining Headroom: {formatCurrency(b.remaining_budget)}
                      </span>
                    ) : (
                      <span className="font-bold text-rose-800">
                        Exceeds Budget By: {formatCurrency(b.over_budget_amount || Math.abs(b.remaining_budget))}
                      </span>
                    )}
                  </p>
                  {!b.is_within_budget && b.optimization && (
                    <div className="pt-2 text-slate-700">
                      <p className="font-bold text-rose-900">Recommended Optimization:</p>
                      <p>
                        Minimum budget required:{" "}
                        <span className="font-bold">
                          {formatCurrency(b.optimization.min_budget_required)}
                        </span>
                        . {b.optimization.transport_suggestion || b.optimization.lodging_suggestion}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* Detailed 5-Expense Categories */}
          <div>
            <h3 className="font-bold text-xs text-slate-700 uppercase tracking-wider mb-3">
              Detailed Expense Breakdown (5 Categories)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
              {/* Transportation */}
              <div className="p-3.5 bg-slate-50 border border-gray-100 rounded-2xl">
                <div className="flex items-center gap-1.5 text-slate-500 mb-1">
                  <Train size={14} className="text-indigo-600" />
                  <span className="text-[11px] font-semibold">Transportation</span>
                </div>
                <span className="font-black text-base text-slate-900 block">
                  {formatCurrency(
                    selectedOption.budget_details.category_breakdown?.transportation ||
                      selectedOption.budget_details.transport_cost?.total_transport_cost ||
                      0
                  )}
                </span>
                <span className="text-[10px] text-slate-400">
                  {selectedOption.budget_details.distance_km === 0
                    ? "Local (₹0 transit)"
                    : `${form.travel_mode} roundtrip`}
                </span>
              </div>

              {/* Accommodation */}
              <div className="p-3.5 bg-slate-50 border border-gray-100 rounded-2xl">
                <div className="flex items-center gap-1.5 text-slate-500 mb-1">
                  <Building size={14} className="text-indigo-600" />
                  <span className="text-[11px] font-semibold">Accommodation</span>
                </div>
                <span className="font-black text-base text-slate-900 block">
                  {formatCurrency(
                    selectedOption.budget_details.category_breakdown?.accommodation || 0
                  )}
                </span>
                <span className="text-[10px] text-slate-400">
                  {selectedOption.budget_details.accommodation_details?.nights || 0} nights ·{" "}
                  {selectedOption.budget_details.accommodation_details?.rooms_needed || 1} room(s)
                </span>
              </div>

              {/* Food */}
              <div className="p-3.5 bg-slate-50 border border-gray-100 rounded-2xl">
                <div className="flex items-center gap-1.5 text-slate-500 mb-1">
                  <Utensils size={14} className="text-indigo-600" />
                  <span className="text-[11px] font-semibold">Food & Dining</span>
                </div>
                <span className="font-black text-base text-slate-900 block">
                  {formatCurrency(selectedOption.budget_details.category_breakdown?.food || 0)}
                </span>
                <span className="text-[10px] text-slate-400">
                  {travelersCount} travelers · daily meals
                </span>
              </div>

              {/* Activities */}
              <div className="p-3.5 bg-slate-50 border border-gray-100 rounded-2xl">
                <div className="flex items-center gap-1.5 text-slate-500 mb-1">
                  <Ticket size={14} className="text-indigo-600" />
                  <span className="text-[11px] font-semibold">Sightseeing</span>
                </div>
                <span className="font-black text-base text-slate-900 block">
                  {formatCurrency(selectedOption.budget_details.category_breakdown?.activities || 0)}
                </span>
                <span className="text-[10px] text-slate-400">Entry & local activities</span>
              </div>

              {/* Miscellaneous */}
              <div className="p-3.5 bg-slate-50 border border-gray-100 rounded-2xl">
                <div className="flex items-center gap-1.5 text-slate-500 mb-1">
                  <Coins size={14} className="text-indigo-600" />
                  <span className="text-[11px] font-semibold">Miscellaneous</span>
                </div>
                <span className="font-black text-base text-slate-900 block">
                  {formatCurrency(
                    selectedOption.budget_details.category_breakdown?.miscellaneous || 0
                  )}
                </span>
                <span className="text-[10px] text-slate-400">Local commute & buffer</span>
              </div>
            </div>
          </div>

          {/* Group Ledger Integration Notice */}
          <div className="p-4 bg-indigo-50/70 border border-indigo-100 rounded-2xl flex items-start gap-3">
            <ShieldCheck size={22} className="text-indigo-600 shrink-0 mt-0.5" />
            <div className="text-xs text-indigo-950 leading-relaxed">
              <span className="font-bold">Automated SmartSplit Group Provisioning:</span> Confirming this trip
              will initialize a collaborative SmartSplit ledger with your planned budget limit of{" "}
              <span className="font-bold">{formatCurrency(computedTotalBudget)}</span>. All member expenses and
              receipt scans during the trip will automatically track against this itemized budget.
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between pt-4 border-t border-gray-100">
            <button
              onClick={() => setStep(2)}
              className="flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              <ArrowLeft size={16} /> Choose Another Destination
            </button>
            <button
              onClick={handleCreateTrip}
              disabled={loading}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-7 py-3 rounded-2xl shadow-md transition-all text-xs flex items-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <span>Generating Itinerary & Setting Up Trip...</span>
              ) : (
                <>
                  <CheckCircle2 size={18} /> Confirm & Launch Trip Hub
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
