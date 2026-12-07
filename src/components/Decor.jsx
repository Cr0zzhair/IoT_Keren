// Ornamen daun sederhana (SVG), pengganti foto dekorasi.
export function LeafArt({ className }) {
  return (
    <svg className={className} viewBox="0 0 120 120" fill="none" aria-hidden="true">
      <path d="M60 112 C60 80 58 50 40 22" stroke="currentColor" strokeWidth="2" />
      <path d="M40 22 C10 30 8 70 52 78 C60 50 56 34 40 22Z" fill="currentColor" opacity=".35" />
      <path d="M60 70 C80 40 112 44 112 44 C108 76 84 88 60 84Z" fill="currentColor" opacity=".25" />
      <path d="M58 96 C40 86 20 92 14 104 C30 112 48 108 58 96Z" fill="currentColor" opacity=".3" />
    </svg>
  );
}

export function HerbArt({ className }) {
  return (
    <svg className={className} viewBox="0 0 200 140" aria-hidden="true">
      <defs>
        <radialGradient id="tur" cx="40%" cy="35%">
          <stop offset="0" stopColor="#fcd34d" />
          <stop offset="1" stopColor="#d97706" />
        </radialGradient>
      </defs>
      <path d="M150 10 C120 20 118 60 150 70 C162 44 160 26 150 10Z" fill="#4d8b3a" opacity=".85" />
      <path d="M178 30 C150 34 140 70 168 84 C184 60 186 44 178 30Z" fill="#6aa84f" opacity=".8" />
      <ellipse cx="120" cy="112" rx="56" ry="20" fill="#a16207" opacity=".25" />
      <ellipse cx="118" cy="100" rx="48" ry="22" fill="url(#tur)" />
      <rect x="40" y="96" width="64" height="18" rx="9" fill="#c2873d" transform="rotate(-14 72 105)" />
      <rect x="54" y="108" width="50" height="14" rx="7" fill="#d4a056" transform="rotate(8 79 115)" />
    </svg>
  );
}
