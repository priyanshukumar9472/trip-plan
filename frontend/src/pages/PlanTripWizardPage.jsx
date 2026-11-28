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
  Clock,
  ShieldCheck,
  Check,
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
    start_location: "Delhi",
    destination_city: "",
    total_budget: "20000",
    num_travelers: "2",
    start_date: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    end_date: new Date(Date.now() + 18 * 86400000).toISOString().slice(0, 10),
    travel_preference: "Mountains",
    travel_mode: "Train",
    accommodation_preference: "Standard",
    food_preference: "Any",
  });

  // Step 2: Recommendations state
  const [recommendations, setRecommendations] = useState([]);
  const [selectedOption, setSelectedOption] = useState(null);

  // Validate Step 1 and fetch recommendations
  const handleProceedToStep2 = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.start_location.trim()) {
      setError("Please provide a starting location.");
      return;
    }
    if (new Date(form.end_date) < new Date(form.start_date)) {
      setError("Trip end date cannot be earlier than start date.");
      return;
    }

    setLoading(true);
    try {
      const days = Math.max(
        Math.round((new Date(form.end_date) - new Date(form.start_date)) / 86400000) + 1,
        1
      );
      const res = await api.post("/trips/recommendations", {
        start_location: form.start_location,
        total_budget: parseFloat(form.total_budget || 20000),
        num_travelers: parseInt(form.num_travelers || 2),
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
        start_location: form.start_location,
        destination_city: dest.name,
        destination_state_country: dest.state_country,
        budget_total: selectedOption.budget_details.total_estimated_cost,
        num_travelers: parseInt(form.num_travelers || 1),
        start_date: form.start_date,
        end_date: form.end_date,
        num_days: days,
        travel_preference: form.travel_preference,
        travel_mode: form.travel_mode,
        accommodation_preference: form.accommodation_preference,
        food_preference: form.food_preference,
        description: `Organized via SmartSplit AI. Destination: ${dest.name} (${dest.category}).`,
      });

      const createdTrip = res.data?.data?.trip;
      navigate(`/trips/${createdTrip.id}`);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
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
              ? "Trip Preferences & Budget"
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
          <button onClick={() => setError("")} className="font-bold underline ml-2">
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Trip Name / Goal (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g., Manali Winter Adventure, Goa Chill"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full border border-gray-300 rounded-xl px-3.5 py-2.5 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Starting Location (City) *
              </label>
              <input
                type="text"
                required
                placeholder="e.g., Delhi, Mumbai, Bengaluru"
                value={form.start_location}
                onChange={(e) => setForm({ ...form, start_location: e.target.value })}
                className="w-full border border-gray-300 rounded-xl px-3.5 py-2.5 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Total Available Budget (₹) *
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-2 text-slate-400 text-sm">₹</span>
                <input
                  type="number"
                  required
                  min="2000"
                  step="500"
                  value={form.total_budget}
                  onChange={(e) => setForm({ ...form, total_budget: e.target.value })}
                  className="w-full pl-8 border border-gray-300 rounded-xl px-3.5 py-2 text-xs outline-none focus:ring-2 focus:ring-indigo-500 font-bold text-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Number of Travelers *
              </label>
              <input
                type="number"
                required
                min="1"
                max="30"
                value={form.num_travelers}
                onChange={(e) => setForm({ ...form, num_travelers: e.target.value })}
                className="w-full border border-gray-300 rounded-xl px-3.5 py-2 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Specific Destination (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Manali, Goa, Kedarnath, Jaipur"
                value={form.destination_city}
                onChange={(e) => setForm({ ...form, destination_city: e.target.value })}
                className="w-full border border-gray-300 rounded-xl px-3.5 py-2 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <p className="text-[10px] text-slate-400 mt-1">
                Leave blank to discover destinations based on budget.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Start Date *
              </label>
              <input
                type="date"
                required
                value={form.start_date}
                onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                className="w-full border border-gray-300 rounded-xl px-3.5 py-2 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                End Date *
              </label>
              <input
                type="date"
                required
                value={form.end_date}
                onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                className="w-full border border-gray-300 rounded-xl px-3.5 py-2 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
              />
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
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-2xl shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50 text-xs cursor-pointer"
          >
            {loading ? (
              <span>Calculating Geodesic Benchmarks...</span>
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
          <div className="bg-indigo-50/80 border border-indigo-100 rounded-2xl p-4 flex items-start gap-3">
            <Sparkles className="text-indigo-600 shrink-0 mt-0.5" size={20} />
            <div className="text-xs text-indigo-950 leading-relaxed">
              <span className="font-bold">Transparent Cost Benchmarks:</span> Calculations use real geodesic
              distances, transparent per-km transport rates, and regional hotel averages. No hallucinated
              prices.
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recommendations.map((item, idx) => {
              const d = item.destination;
              const b = item.budget_details;
              const isSelected = selectedOption?.destination?.id === d.id;
              const isWithin = b.is_within_budget;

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
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full">
                          {d.category}
                        </span>
                        <h3 className="font-bold text-base text-slate-900 mt-1">{d.name}</h3>
                        <p className="text-[11px] text-slate-400">{d.state_country}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-[10px] text-slate-400 block">Match Score</span>
                        <span className="font-black text-lg text-indigo-600">
                          {Math.round(item.recommendation_score)}%
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed">
                      {item.recommendation_reason}
                    </p>

                    {/* Budget Warning or Remaining Budget Badge */}
                    <div
                      className={`p-2.5 rounded-2xl text-xs flex items-center justify-between ${
                        isWithin
                          ? "bg-emerald-50 text-emerald-800 border border-emerald-100"
                          : "bg-amber-50 text-amber-900 border border-amber-200"
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        {isWithin ? (
                          <CheckCircle2 size={15} className="text-emerald-600" />
                        ) : (
                          <AlertTriangle size={15} className="text-amber-600" />
                        )}
                        <span className="font-semibold text-[11px]">
                          {isWithin ? "Within Budget" : "Exceeds Target Budget"}
                        </span>
                      </div>
                      <span className="font-bold text-[11px]">
                        {isWithin
                          ? `₹${b.remaining_budget.toLocaleString()} remaining`
                          : `+₹${Math.abs(b.remaining_budget).toLocaleString()} over`}
                      </span>
                    </div>

                    {/* Breakdown Chips */}
                    <div className="grid grid-cols-3 gap-2 text-center text-xs bg-slate-50 p-2.5 rounded-2xl border border-gray-100">
                      <div>
                        <span className="text-[10px] text-slate-400 block">Total Cost</span>
                        <span className="font-bold text-slate-800">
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
                        <span className="font-bold text-slate-700">{b.distance_km} km</span>
                      </div>
                    </div>
                  </div>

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
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-gray-100 gap-2">
            <div>
              <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider">
                Confirmed Destination
              </span>
              <h2 className="text-2xl font-black text-slate-900 mt-0.5">
                {selectedOption.destination.name}, {selectedOption.destination.state_country}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                {form.start_location} → {selectedOption.destination.name} · {form.num_travelers} Travelers ·{" "}
                {form.travel_mode} · {form.accommodation_preference} Stay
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
          {!selectedOption.budget_details.is_within_budget ? (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-3">
              <AlertTriangle size={20} className="text-amber-600 shrink-0 mt-0.5" />
              <div className="text-xs space-y-1">
                <p className="font-bold">Over Target Budget Notice</p>
                <p className="text-slate-700">
                  Estimated cost of {formatCurrency(selectedOption.budget_details.total_estimated_cost)} exceeds
                  your target budget of {formatCurrency(selectedOption.budget_details.total_budget)} by{" "}
                  <span className="font-bold text-amber-900">
                    {formatCurrency(Math.abs(selectedOption.budget_details.remaining_budget))}
                  </span>
                  . You can still confirm and launch this trip, or switch to Budget tier lodging / fewer days.
                </p>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-start gap-3">
              <CheckCircle2 size={20} className="text-emerald-600 shrink-0 mt-0.5" />
              <div className="text-xs space-y-1">
                <p className="font-bold">Within Planned Budget</p>
                <p className="text-slate-700">
                  Total estimate utilizes {selectedOption.budget_details.budget_utilization_pct}% of your available
                  budget, leaving{" "}
                  <span className="font-bold text-emerald-900">
                    {formatCurrency(selectedOption.budget_details.remaining_budget)}
                  </span>{" "}
                  as comfortable headroom.
                </p>
              </div>
            </div>
          )}

          {/* Itemized Categories Allocation */}
          <div>
            <h3 className="font-bold text-xs text-slate-700 uppercase tracking-wider mb-3">
              Itemized Budget Allocation
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {selectedOption.budget_details.categories.map((c) => (
                <div key={c.category} className="p-3 bg-slate-50 border border-gray-100 rounded-2xl">
                  <span className="text-[11px] text-slate-500 block truncate">{c.name}</span>
                  <span className="font-black text-sm text-slate-800 mt-1 block">
                    {formatCurrency(c.allocated)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* SmartSplit Group Bridge Notice */}
          <div className="p-4 bg-indigo-50/70 border border-indigo-100 rounded-2xl flex items-start gap-3">
            <ShieldCheck size={22} className="text-indigo-600 shrink-0 mt-0.5" />
            <div className="text-xs text-indigo-950 leading-relaxed">
              <span className="font-bold">Synchronized SmartSplit Group:</span> Creating this trip will
              automatically provision a connected SmartSplit group. As you add receipts and shared expenses
              during the trip, they will automatically sync with this planned budget and track member contributions.
            </div>
          </div>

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
