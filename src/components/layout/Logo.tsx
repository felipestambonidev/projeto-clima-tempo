export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="8 6 48 46" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="logo-sun" cx="0.4" cy="0.38" r="0.75">
          <stop offset="0" stopColor="#fff6c2" />
          <stop offset="0.45" stopColor="#ffcf4a" />
          <stop offset="1" stopColor="#ff9420" />
        </radialGradient>
        <linearGradient id="logo-cloud" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#cfe0f6" />
        </linearGradient>
      </defs>
      <circle cx="40" cy="25" r="19" fill="#ffd45e" opacity="0.28" />
      <circle cx="40" cy="25" r="12.5" fill="url(#logo-sun)" />
      <g fill="url(#logo-cloud)">
        <circle cx="20" cy="41" r="8" />
        <circle cx="31" cy="35.5" r="11" />
        <circle cx="43.5" cy="41" r="7.5" />
        <rect x="19" y="41" width="30" height="8" rx="4" />
      </g>
    </svg>
  );
}
