import { AtelierSilhouette } from '../types/astrani';

interface AtelierPlateProps {
  silhouette: AtelierSilhouette;
  colorHex: string;
  sku: string;
  label: string;
  className?: string;
}

export function AtelierPlate({ silhouette, colorHex, sku, label, className = '' }: AtelierPlateProps) {
  return (
    <div
      className={`relative w-full h-full bg-[#F1EFEA] flex flex-col items-center justify-center overflow-hidden select-none ${className}`}
    >
      <div className="absolute top-3.5 left-4 right-4 flex items-center justify-between text-[11px] font-mono text-[#76726B] tracking-wide">
        <span>{sku}</span>
        <span>{label}</span>
      </div>

      <svg
        viewBox="0 0 360 220"
        className="w-4/5 max-w-[290px] h-auto transition-transform duration-300 group-hover:scale-[1.03]"
        fill="none"
        aria-hidden="true"
      >
        {/* Hairline gallery horizon */}
        <line x1="28" y1="168" x2="332" y2="168" stroke="#D5D1C8" strokeWidth="1" />
        <line x1="180" y1="42" x2="180" y2="180" stroke="#E4E0D8" strokeWidth="1" strokeDasharray="3 4" />

        {silhouette === 'sandale_homme' && (
          <g>
            {/* Sole */}
            <path
              d="M52 152 C70 158 145 162 292 158 C312 157 318 146 310 140 L52 140 C44 140 44 149 52 152 Z"
              fill={colorHex}
              fillOpacity="0.16"
              stroke={colorHex}
              strokeWidth="1.5"
            />
            <path d="M52 148 L308 148" stroke={colorHex} strokeWidth="0.9" strokeOpacity="0.55" />
            {/* Crossed architectural straps */}
            <path
              d="M112 140 C122 104 150 92 184 96 L214 140"
              fill={colorHex}
              fillOpacity="0.12"
              stroke={colorHex}
              strokeWidth="1.5"
            />
            <path
              d="M168 140 C180 100 218 90 250 108 L268 140"
              fill={colorHex}
              fillOpacity="0.22"
              stroke={colorHex}
              strokeWidth="1.5"
            />
            <path
              d="M84 140 C86 116 98 102 126 106"
              stroke={colorHex}
              strokeWidth="1.4"
              strokeDasharray="2 3"
            />
            {/* Minimal buckle */}
            <rect x="134" y="96" width="14" height="10" rx="1" stroke="#7E6345" strokeWidth="1.2" />
          </g>
        )}

        {silhouette === 'mocassin_femme' && (
          <g>
            {/* Low stacked heel + sole */}
            <path
              d="M56 138 L108 138 L108 164 L60 164 C56 164 56 158 56 152 Z"
              fill={colorHex}
              fillOpacity="0.22"
              stroke={colorHex}
              strokeWidth="1.5"
            />
            <path
              d="M108 152 C164 156 238 158 308 152 C314 151 314 144 306 142 L108 142"
              fill={colorHex}
              fillOpacity="0.12"
              stroke={colorHex}
              strokeWidth="1.5"
            />
            {/* Glove-soft vamp */}
            <path
              d="M56 138 L60 88 C74 102 96 106 124 94 C150 82 172 78 196 86 C236 100 278 122 308 138 C312 140 310 144 304 144 L56 144 Z"
              fill={colorHex}
              fillOpacity="0.14"
              stroke={colorHex}
              strokeWidth="1.5"
            />
            {/* Apron hand seam */}
            <path
              d="M172 92 C214 96 254 114 278 132"
              stroke={colorHex}
              strokeWidth="1.1"
              strokeDasharray="3 3"
            />
            {/* Minimalist metal bit */}
            <path d="M178 96 L216 96" stroke="#7E6345" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="176" cy="96" r="4" stroke="#7E6345" strokeWidth="1.2" />
            <circle cx="218" cy="96" r="4" stroke="#7E6345" strokeWidth="1.2" />
          </g>
        )}

        {silhouette === 'sandale_femme' && (
          <g>
            {/* Architectural 45mm block heel */}
            <path
              d="M68 118 L104 126 L98 164 L72 164 Z"
              fill={colorHex}
              fillOpacity="0.22"
              stroke={colorHex}
              strokeWidth="1.5"
            />
            {/* Slender curved footbed */}
            <path
              d="M68 118 C118 124 152 152 216 156 L300 156 C308 156 308 148 300 148 L216 148 C158 144 126 116 70 110 Z"
              fill={colorHex}
              fillOpacity="0.14"
              stroke={colorHex}
              strokeWidth="1.5"
            />
            {/* Fine tubular ankle & instep straps */}
            <path d="M84 112 L84 62 C84 56 114 56 118 62 L118 116" stroke={colorHex} strokeWidth="1.5" />
            <ellipse cx="101" cy="64" rx="19" ry="5" stroke={colorHex} strokeWidth="1.4" />
            <path d="M222 150 C228 126 244 126 254 150" stroke={colorHex} strokeWidth="1.6" />
            <path d="M256 150 C264 128 280 128 286 150" stroke={colorHex} strokeWidth="1.6" />
            <rect x="78" y="60" width="8" height="7" stroke="#7E6345" strokeWidth="1.2" />
          </g>
        )}

        {silhouette === 'porte_cartes' && (
          <g>
            <rect x="88" y="62" width="184" height="104" rx="2" fill={colorHex} fillOpacity="0.14" stroke={colorHex} strokeWidth="1.5" />
            <line x1="88" y1="92" x2="272" y2="92" stroke={colorHex} strokeWidth="1.2" />
            <line x1="88" y1="124" x2="272" y2="124" stroke={colorHex} strokeWidth="1.2" />
            <rect x="166" y="54" width="28" height="46" rx="1" fill="#F1EFEA" stroke={colorHex} strokeWidth="1.4" />
            <circle cx="180" cy="88" r="5" stroke="#7E6345" strokeWidth="1.4" />
          </g>
        )}
      </svg>

      <div className="absolute bottom-3.5 left-4 right-4 flex items-center justify-between text-[11px] text-[#6B6760]">
        <span className="flex items-center gap-2">
          <span
            className="w-2.5 h-2.5 inline-block border border-black/15"
            style={{ backgroundColor: colorHex }}
          />
          <span className="tracking-wide">Planche d’atelier · Cotation 1:1</span>
        </span>
        <span className="font-mono">ABJ / PAR</span>
      </div>
    </div>
  );
}
