import { X, Sparkles, Heart, Shield, Zap } from "lucide-react";

export default function AboutModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 space-y-4 border border-gray-100 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between pb-3 border-b border-gray-100">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
              BS
            </div>
            <div>
              <h3 className="font-bold text-lg text-gray-900">About Bill Splitter</h3>
              <p className="text-xs text-gray-400">Smart Split. Happy Friends!</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-full text-gray-400 hover:text-gray-600">
            <X size={20} />
          </button>
        </div>

        <p className="text-xs text-gray-600 leading-relaxed">
          <b>Bill Splitter (SmartSplit AI)</b> is a zero-friction personal finance & group travel expense platform. It
          combines intelligent debt simplification, natural language voice entry, receipt OCR, and smart trip planning
          so friends can settle shared bills with zero lost paise and zero awkwardness.
        </p>

        <div className="space-y-2 pt-2">
          <div className="p-3 bg-slate-50 rounded-xl flex items-center gap-3 text-xs">
            <Zap size={16} className="text-indigo-600 shrink-0" />
            <span><b>Minimum Cash-Flow Algorithm:</b> Reduces N debts to at most N-1 transfers.</span>
          </div>
          <div className="p-3 bg-slate-50 rounded-xl flex items-center gap-3 text-xs">
            <Shield size={16} className="text-emerald-600 shrink-0" />
            <span><b>Hamilton Apportionment:</b> Zero penny loss on percentage splits.</span>
          </div>
          <div className="p-3 bg-slate-50 rounded-xl flex items-center gap-3 text-xs">
            <Sparkles size={16} className="text-amber-500 shrink-0" />
            <span><b>AI Trip Intelligence:</b> Destination recommendations & day-wise planning.</span>
          </div>
        </div>

        <div className="pt-2 text-center text-xs text-gray-400 border-t border-gray-100">
          Made with <Heart size={12} className="inline text-red-500 mx-0.5" /> for smooth college & travel friendships!
        </div>
      </div>
    </div>
  );
}
