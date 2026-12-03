export function SketchbookIdeaPlate() {
  return (
    <svg
      viewBox="0 0 280 120"
      className="w-full max-w-[240px] h-auto"
      aria-hidden="true"
      fill="none"
    >
      {/* Open studio sketchbook */}
      <path
        d="M28 92 L106 86 L106 32 L28 38 Z"
        stroke="#1F2329"
        strokeWidth="1.5"
        fill="#FAF7F2"
      />
      <path
        d="M106 86 L184 92 L184 38 L106 32 Z"
        stroke="#1F2329"
        strokeWidth="1.5"
        fill="#F4EFE6"
      />
      <line x1="44" y1="52" x2="90" y2="49" stroke="#5C6470" strokeWidth="1.2" />
      <line x1="44" y1="64" x2="84" y2="61" stroke="#5C6470" strokeWidth="1.2" />
      <line x1="122" y1="50" x2="168" y2="53" stroke="#5C6470" strokeWidth="1.2" />
      <rect x="122" y="61" width="42" height="16" stroke="#E05A47" strokeWidth="1.3" />
      {/* Idea filament bulb rising from draft */}
      <circle cx="228" cy="48" r="21" stroke="#1F2329" strokeWidth="1.5" fill="#FAF7F2" />
      <path
        d="M220 70 H236 M222 76 H234 M228 36 V50 M222 44 L228 50 L234 44"
        stroke="#E05A47"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M228 16 V21 M256 48 H261 M248 28 L252 24 M208 28 L204 24"
        stroke="#E05A47"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function LumioDiagramPlate() {
  return (
    <svg
      viewBox="0 0 260 112"
      className="w-full max-w-[225px] h-auto"
      aria-hidden="true"
      fill="none"
    >
      {/* iPhone minimal editorial frame */}
      <rect
        x="18"
        y="10"
        width="68"
        height="92"
        rx="10"
        stroke="#1F2329"
        strokeWidth="1.6"
        fill="#1A2234"
      />
      <rect x="24" y="18" width="56" height="76" rx="5" fill="#FAF7F2" />
      <rect x="31" y="28" width="42" height="24" rx="3" stroke="#E05A47" strokeWidth="1.3" />
      <line x1="36" y1="38" x2="66" y2="38" stroke="#1F2329" strokeWidth="1.4" />
      <line x1="36" y1="45" x2="58" y2="45" stroke="#5C6470" strokeWidth="1.2" />
      <line x1="31" y1="63" x2="72" y2="63" stroke="#DCD5C9" strokeWidth="1.2" />
      <line x1="31" y1="73" x2="62" y2="73" stroke="#DCD5C9" strokeWidth="1.2" />

      {/* Sync arc connecting phone to Apple Watch */}
      <path
        d="M96 56 C112 38, 134 38, 150 56"
        stroke="#E05A47"
        strokeWidth="1.4"
        strokeDasharray="3 3"
      />
      <circle cx="123" cy="43" r="3" fill="#E05A47" />

      {/* Apple Watch diagram */}
      <path d="M174 18 H196 V30 H174 Z" fill="#DCD5C9" stroke="#1F2329" strokeWidth="1.2" />
      <path d="M174 82 H196 V94 H174 Z" fill="#DCD5C9" stroke="#1F2329" strokeWidth="1.2" />
      <rect
        x="162"
        y="28"
        width="46"
        height="56"
        rx="11"
        fill="#1A2234"
        stroke="#1F2329"
        strokeWidth="1.6"
      />
      <rect x="209" y="42" width="4" height="12" rx="2" fill="#1F2329" />
      <rect x="168" y="34" width="34" height="44" rx="7" fill="#FAF7F2" />
      <text
        x="185"
        y="49"
        textAnchor="middle"
        fill="#5C6470"
        fontSize="8"
        fontFamily="Pretendard, sans-serif"
      >
        09:41
      </text>
      <rect x="173" y="54" width="24" height="16" rx="2.5" stroke="#E05A47" strokeWidth="1.2" />
      <line x1="178" y1="62" x2="192" y2="62" stroke="#1F2329" strokeWidth="1.2" />
    </svg>
  );
}

export function PosePikDiagramPlate() {
  return (
    <svg
      viewBox="0 0 260 112"
      className="w-full max-w-[225px] h-auto"
      aria-hidden="true"
      fill="none"
    >
      {/* Camera viewfinder frame */}
      <rect
        x="24"
        y="14"
        width="212"
        height="84"
        rx="6"
        fill="#F4EFE6"
        stroke="#1F2329"
        strokeWidth="1.4"
      />
      {/* Corner focus brackets */}
      <path d="M38 34 V24 H48" stroke="#E05A47" strokeWidth="1.8" />
      <path d="M222 34 V24 H212" stroke="#E05A47" strokeWidth="1.8" />
      <path d="M38 78 V88 H48" stroke="#E05A47" strokeWidth="1.8" />
      <path d="M222 78 V88 H212" stroke="#E05A47" strokeWidth="1.8" />

      {/* Minimalist solo & couple silhouette guides */}
      <circle cx="110" cy="43" r="8" stroke="#1F2329" strokeWidth="1.5" />
      <path
        d="M97 78 C98 61, 102 55, 110 55 C118 55, 122 61, 123 78"
        stroke="#1F2329"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="148" cy="46" r="7.5" stroke="#5C6470" strokeWidth="1.4" strokeDasharray="3 2" />
      <path
        d="M136 78 C137 63, 141 57, 148 57 C155 57, 159 63, 160 78"
        stroke="#5C6470"
        strokeWidth="1.4"
        strokeDasharray="3 2"
        strokeLinecap="round"
      />

      {/* Rule-of-thirds crosshair */}
      <line x1="130" y1="22" x2="130" y2="90" stroke="#DCD5C9" strokeWidth="1" />
      <circle cx="130" cy="56" r="3" stroke="#E05A47" strokeWidth="1.3" />
    </svg>
  );
}

export function ArcadeCartridgePlate() {
  return (
    <svg
      viewBox="0 0 240 100"
      className="w-full max-w-[210px] h-auto"
      aria-hidden="true"
      fill="none"
    >
      <rect
        x="16"
        y="14"
        width="208"
        height="72"
        rx="8"
        fill="#F4EFE6"
        stroke="#1F2329"
        strokeWidth="1.5"
      />
      {/* Directional pad */}
      <path
        d="M52 38 V62 M40 50 H64"
        stroke="#1F2329"
        strokeWidth="5"
        strokeLinecap="round"
      />
      {/* Center mini CRT viewport */}
      <rect x="86" y="28" width="68" height="44" rx="4" fill="#1A2234" />
      <polygon points="104,54 114,42 124,54" fill="#F2D29B" />
      <circle cx="136" cy="44" r="4" fill="#E05A47" />
      <circle cx="142" cy="58" r="2.5" fill="#FAF7F2" />
      {/* Action buttons */}
      <circle cx="182" cy="54" r="6" fill="#E05A47" />
      <circle cx="198" cy="44" r="6" stroke="#1F2329" strokeWidth="1.6" fill="#FAF7F2" />
    </svg>
  );
}
