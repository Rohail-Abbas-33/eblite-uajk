import { Zap, Activity } from 'lucide-react';

export function DualWave() {
  return (
    <div className="w-full flex flex-col items-center">
      <svg viewBox="0 0 340 76" className="w-full max-w-sm" fill="none">
        <defs>
          <linearGradient id="dw-ee" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#FBBF24" />
            <stop offset="1" stopColor="#22D3EE" />
          </linearGradient>
          <linearGradient id="dw-bio" x1="1" y1="0" x2="0" y2="0">
            <stop offset="0" stopColor="#34D399" />
            <stop offset="1" stopColor="#38BDF8" />
          </linearGradient>
          <radialGradient id="dw-core" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#67E8F9" stopOpacity="0.95" />
            <stop offset="0.55" stopColor="#22D3EE" stopOpacity="0.35" />
            <stop offset="1" stopColor="#22D3EE" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="dw-ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#FBBF24" />
            <stop offset="0.5" stopColor="#67E8F9" />
            <stop offset="1" stopColor="#34D399" />
          </linearGradient>
        </defs>

        {/* LEFT 50% — Electrical Engineering: AC sine + PCB traces + spark */}
        <path
          d="M6 38 Q 21 14, 36 38 T 66 38 T 96 38 T 126 38 T 142 38"
          stroke="url(#dw-ee)"
          strokeWidth="2.6"
          strokeLinecap="round"
          className="wave-animate"
        />
        {/* PCB circuit traces + nodes */}
        <path d="M20 38 v-15 h13 M50 38 v13 h12 M80 38 v-17 h14 M110 38 v11 h10"
          stroke="#22D3EE" strokeWidth="1.2" opacity="0.55" />
        <circle cx="33" cy="23" r="2.4" fill="#FBBF24" />
        <circle cx="62" cy="51" r="2.4" fill="#22D3EE" />
        <circle cx="94" cy="21" r="2.4" fill="#FBBF24" />
        <circle cx="120" cy="49" r="2.4" fill="#22D3EE" />
        <circle cx="6" cy="38" r="3" fill="#FBBF24" />
        {/* electric spark travelling toward center */}
        <circle r="3.4" fill="#FEF3C7" stroke="#FBBF24" strokeWidth="1.4">
          <animateMotion
            dur="2.6s"
            repeatCount="indefinite"
            path="M6 38 Q 21 14, 36 38 T 66 38 T 96 38 T 126 38 T 142 38"
          />
        </circle>

        {/* CENTER — EBLITE Core Fusion Ring */}
        <path d="M148 38 h10 M182 38 h10" stroke="rgba(103,232,249,0.55)" strokeWidth="1.6" strokeDasharray="3 4" />
        <circle cx="170" cy="38" r="15" fill="url(#dw-core)" className="fusion-node" />
        <circle cx="170" cy="38" r="10" fill="none" stroke="url(#dw-ring)" strokeWidth="2" strokeDasharray="7 9"
          strokeLinecap="round" opacity="0.9">
          <animateTransform attributeName="transform" type="rotate" from="0 170 38" to="360 170 38" dur="7s" repeatCount="indefinite" />
        </circle>
        <circle cx="170" cy="38" r="4.4" fill="#E0F2FE" className="fusion-node" />

        {/* RIGHT 50% — Biomedical: ECG heartbeat + double helix */}
        <path
          d="M198 38 h13 l5 -14 8 27 6 -20 4 6 h14"
          stroke="url(#dw-bio)"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="wave-animate"
        />
        {/* double helix crossing strands */}
        <path d="M244 16 C 262 26, 228 50, 246 60" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" opacity="0.9" />
        <path d="M246 16 C 228 26, 262 50, 244 60" stroke="#34D399" strokeWidth="2" strokeLinecap="round" opacity="0.9" />
        <path d="M241 25 h8 M238 33 h14 M238 43 h14 M241 51 h8" stroke="rgba(103,232,249,0.55)" strokeWidth="1.2" />
        <circle cx="244" cy="16" r="2.2" fill="#38BDF8" />
        <circle cx="246" cy="60" r="2.2" fill="#34D399" />
        {/* carrier line out to the edge */}
        <path d="M258 38 q10 -8 20 0 t20 0 t20 0 t16 0" stroke="url(#dw-bio)" strokeWidth="2.2" strokeLinecap="round" opacity="0.85" />
        <circle cx="334" cy="38" r="3" fill="#34D399" />
        {/* bio spark travelling toward center */}
        <circle r="3.4" fill="#D1FAE5" stroke="#34D399" strokeWidth="1.4">
          <animateMotion
            dur="2.6s"
            repeatCount="indefinite"
            path="M334 38 q-10 -8 -20 0 t-20 0 t-20 0 t-16 0"
            keyPoints="1;0"
            keyTimes="0;1"
            calcMode="linear"
          />
        </circle>
      </svg>

      <div className="mt-3 flex w-full max-w-sm flex-col items-stretch gap-2 sm:flex-row">
        <span className="inline-flex items-center justify-center gap-1.5 rounded-full border border-electric-400/30 bg-electric-400/10 px-3 py-1.5 text-[10px] font-semibold text-electric-400">
          <Zap size={11} strokeWidth={2.5} className="shrink-0" />
          Electrical Engineering
        </span>
        <span className="inline-flex items-center justify-center gap-1.5 rounded-full border border-gold-400/30 bg-gold-400/10 px-3 py-1.5 text-center text-[10px] font-semibold text-gold-400">
          <Activity size={11} strokeWidth={2.5} className="shrink-0" />
          Biomedical Engineering Technology
        </span>
      </div>
    </div>
  );
}
