export default function FriendsIllustration() {
  return (
    <div className="relative w-full max-w-[460px] h-[210px] flex items-end justify-center select-none pointer-events-none">
      {/* Speech bubble */}
      <div className="absolute top-3 left-10 z-20 bg-white text-slate-900 font-display font-bold text-xs sm:text-sm px-4 py-2 rounded-2xl shadow-xl border border-white/80 flex items-center gap-1.5">
        <span className="text-slate-800">₹750 ÷ 4 =</span>
        <span className="text-slate-900 font-black">₹187.50</span>
        {/* Tail */}
        <div className="absolute -bottom-1.5 left-7 w-3 h-3 bg-white rotate-45 border-r border-b border-white/80" />
      </div>

      {/* 3 Accent / Sunburst Rays to the right of bubble */}
      <div className="absolute top-2 left-52 z-10 flex items-center gap-1 text-white/90 select-none">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <line x1="2" y1="12" x2="6" y2="10" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="6" y1="4" x2="10" y2="8" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="14" y1="2" x2="14" y2="7" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      </div>

      {/* Vector Illustration of 4 Friends sitting together at table */}
      <svg
        viewBox="0 0 520 280"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full object-contain filter drop-shadow-md"
      >
        <defs>
          <linearGradient id="tableGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1E1E38" />
            <stop offset="100%" stopColor="#121226" />
          </linearGradient>
          <linearGradient id="blueHoodie" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3B82F6" />
            <stop offset="100%" stopColor="#1D4ED8" />
          </linearGradient>
          <linearGradient id="yellowShirt" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FBBF24" />
            <stop offset="100%" stopColor="#D97706" />
          </linearGradient>
          <linearGradient id="greenHoodie" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10B981" />
            <stop offset="100%" stopColor="#047857" />
          </linearGradient>
          <linearGradient id="pinkTop" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F472B6" />
            <stop offset="100%" stopColor="#BE185D" />
          </linearGradient>
        </defs>

        {/* Backdrop soft glow */}
        <ellipse cx="260" cy="180" rx="220" ry="80" fill="white" fillOpacity="0.1" />

        {/* PERSON 1 (Boy Left in Blue Hoodie) */}
        <g id="person1">
          {/* Body / Hoodie */}
          <path d="M40 240 C50 170 80 150 120 150 C160 150 190 170 200 240 Z" fill="url(#blueHoodie)" />
          {/* Neck */}
          <rect x="110" y="125" width="20" height="25" fill="#FDE68A" />
          {/* Head & Face */}
          <ellipse cx="120" cy="105" rx="28" ry="32" fill="#FCD34D" />
          {/* Hair */}
          <path d="M92 95 C90 70 120 60 148 75 C152 90 145 105 145 105 C135 75 110 80 92 95 Z" fill="#1E293B" />
          {/* Eyes & Smile */}
          <circle cx="112" cy="104" r="3.5" fill="#0F172A" />
          <circle cx="128" cy="104" r="3.5" fill="#0F172A" />
          <path d="M114 116 Q120 124 126 116" stroke="#0F172A" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          {/* Arm resting on table */}
          <path d="M150 180 Q190 205 220 220" stroke="url(#blueHoodie)" strokeWidth="18" strokeLinecap="round" fill="none" />
        </g>

        {/* PERSON 2 (Girl in Yellow T-shirt) */}
        <g id="person2">
          {/* Hair back */}
          <path d="M165 100 C155 130 160 180 160 210 C180 215 220 215 240 210 C240 180 245 130 235 100 Z" fill="#0F172A" />
          {/* Body */}
          <path d="M160 240 C170 180 185 160 200 160 C215 160 230 180 240 240 Z" fill="url(#yellowShirt)" />
          {/* Head */}
          <ellipse cx="200" cy="115" rx="24" ry="28" fill="#FDE68A" />
          {/* Hair front */}
          <path d="M176 105 C185 85 220 85 224 105 C215 95 185 95 176 105 Z" fill="#0F172A" />
          {/* Eyes & Smile */}
          <circle cx="194" cy="115" r="3" fill="#0F172A" />
          <circle cx="208" cy="115" r="3" fill="#0F172A" />
          <path d="M197 125 Q201 131 205 125" stroke="#0F172A" strokeWidth="2" strokeLinecap="round" fill="none" />
          {/* Blush */}
          <circle cx="190" cy="122" r="3" fill="#F472B6" fillOpacity="0.5" />
          <circle cx="212" cy="122" r="3" fill="#F472B6" fillOpacity="0.5" />
        </g>

        {/* PERSON 3 (Boy in Green Hoodie holding Phone) */}
        <g id="person3">
          {/* Body */}
          <path d="M250 240 C260 165 290 145 330 145 C370 145 400 165 410 240 Z" fill="url(#greenHoodie)" />
          {/* Head */}
          <ellipse cx="330" cy="98" rx="26" ry="30" fill="#FCD34D" />
          {/* Hair - Spiky Dark */}
          <path d="M304 90 C300 65 335 55 356 70 C360 85 354 100 354 100 C345 70 320 75 304 90 Z" fill="#0F172A" />
          {/* Eyes & Smile */}
          <circle cx="322" cy="98" r="3" fill="#0F172A" />
          <circle cx="338" cy="98" r="3" fill="#0F172A" />
          <path d="M324 109 Q330 117 336 109" stroke="#0F172A" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          {/* Holding Smartphone */}
          <rect x="296" y="172" width="28" height="46" rx="5" fill="#0F172A" stroke="#E2E8F0" strokeWidth="2" />
          <rect x="300" y="178" width="20" height="32" rx="2" fill="#38BDF8" />
          {/* Hands holding phone */}
          <ellipse cx="295" cy="195" rx="7" ry="9" fill="#FCD34D" />
          <ellipse cx="325" cy="195" rx="7" ry="9" fill="#FCD34D" />
        </g>

        {/* PERSON 4 (Girl Right in Pink Top) */}
        <g id="person4">
          {/* Long Hair back */}
          <path d="M390 100 C370 140 375 190 380 230 C410 235 440 235 460 230 C465 190 470 140 450 100 Z" fill="#1E1E38" />
          {/* Body */}
          <path d="M380 240 C390 175 410 155 430 155 C450 155 470 175 480 240 Z" fill="url(#pinkTop)" />
          {/* Head */}
          <ellipse cx="430" cy="112" rx="24" ry="28" fill="#FDE68A" />
          {/* Hair front bangs */}
          <path d="M406 105 C415 85 450 85 454 105 C445 92 415 92 406 105 Z" fill="#1E1E38" />
          {/* Eyes & Smile */}
          <circle cx="422" cy="112" r="3" fill="#0F172A" />
          <circle cx="436" cy="112" r="3" fill="#0F172A" />
          <path d="M424 122 Q429 128 434 122" stroke="#0F172A" strokeWidth="2" strokeLinecap="round" fill="none" />
          {/* Arms on table */}
          <path d="M400 190 Q370 210 335 210" stroke="url(#pinkTop)" strokeWidth="14" strokeLinecap="round" fill="none" />
        </g>

        {/* Table in foreground */}
        <path d="M0 240 L520 240 L520 280 L0 280 Z" fill="url(#tableGrad)" />
        <line x1="0" y1="240" x2="520" y2="240" stroke="#3730A3" strokeWidth="3" />
      </svg>
    </div>
  );
}
