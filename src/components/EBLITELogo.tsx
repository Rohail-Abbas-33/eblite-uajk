export function EBLITELogo({ size = 96, glow = true }: { size?: number; glow?: boolean }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      style={glow ? { filter: 'drop-shadow(0 8px 28px rgba(34,211,238,0.35))' } : undefined}
    >
      <defs>
        <linearGradient id="ebl-squircle" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0E2144" />
          <stop offset="0.55" stopColor="#09152E" />
          <stop offset="1" stopColor="#1E40AF" />
        </linearGradient>
        <linearGradient id="ebl-bolt" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FBBF24" />
          <stop offset="0.55" stopColor="#FCD34D" />
          <stop offset="1" stopColor="#22D3EE" />
        </linearGradient>
        <linearGradient id="ebl-ring" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#34D399" />
          <stop offset="1" stopColor="#22D3EE" />
        </linearGradient>
        <radialGradient id="ebl-core" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#67E8F9" stopOpacity="0.95" />
          <stop offset="1" stopColor="#22D3EE" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ebl-gloss" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.28" />
          <stop offset="0.4" stopColor="#FFFFFF" stopOpacity="0.04" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* glass squircle base */}
      <rect x="4" y="4" width="112" height="112" rx="34" fill="url(#ebl-squircle)" />
      <rect x="4" y="4" width="112" height="112" rx="34" fill="url(#ebl-gloss)" />
      <rect x="5.5" y="5.5" width="109" height="109" rx="33" stroke="rgba(255,255,255,0.18)" strokeWidth="1.5" />

      {/* LEFT 50% — circuit grid behind the bolt */}
      <path d="M18 40 h12 v-12 M18 62 h18 v-16 M18 84 h14 v-10 M42 24 v14 M36 96 v-14 h10"
        stroke="rgba(34,211,238,0.4)" strokeWidth="1.3" strokeLinecap="round" />
      <circle cx="30" cy="28" r="2.2" fill="#22D3EE" />
      <circle cx="36" cy="46" r="2.2" fill="#FBBF24" />
      <circle cx="32" cy="74" r="2.2" fill="#22D3EE" />
      <circle cx="46" cy="82" r="2.2" fill="#FBBF24" />

      {/* lightning bolt (golden → cyan) */}
      <path d="M64 22 L42 60 h14 l-6 38 L78 54 h-15 z" fill="url(#ebl-bolt)" stroke="rgba(255,255,255,0.4)" strokeWidth="1" />

      {/* RIGHT 50% — bio ring: double helix + ECG pulse */}
      <circle cx="60" cy="60" r="40" fill="none" stroke="url(#ebl-ring)" strokeWidth="2.4"
        strokeDasharray="10 12" strokeLinecap="round" opacity="0.8">
        <animateTransform attributeName="transform" type="rotate" from="0 60 60" to="360 60 60" dur="14s" repeatCount="indefinite" />
      </circle>
      {/* inner double helix arcs (right half) */}
      <path d="M78 30 C 98 44, 98 76, 78 90" stroke="#34D399" strokeWidth="2" strokeLinecap="round" opacity="0.85" fill="none" />
      <path d="M90 38 C 104 48, 104 72, 90 82" stroke="#38BDF8" strokeWidth="1.8" strokeLinecap="round" opacity="0.7" fill="none" />
      {/* ECG pulse across lower right */}
      <path d="M58 84 h10 l4 -8 6 15 4 -11 3 4 h12" stroke="#F87171" strokeWidth="2.4"
        strokeLinecap="round" strokeLinejoin="round" fill="none" opacity="0.95">
        <animate attributeName="stroke-dasharray" values="0 60;60 0" dur="2.4s" repeatCount="indefinite" />
      </path>

      {/* fusion core */}
      <circle cx="60" cy="60" r="10" fill="url(#ebl-core)">
        <animate attributeName="r" values="9;12;9" dur="2s" repeatCount="indefinite" />
      </circle>
      <circle cx="60" cy="60" r="3" fill="#E0F2FE">
        <animate attributeName="opacity" values="1;0.5;1" dur="2s" repeatCount="indefinite" />
      </circle>
    </svg>
  );
}
