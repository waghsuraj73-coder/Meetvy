export function LogoMark() {
  return (
    <svg
      viewBox="0 0 40 40"
      width="40"
      height="40"
      fill="none"
      aria-hidden="true"
      className="w-8 h-8 sm:w-9 sm:h-9 shrink-0 -mt-1 drop-shadow-[0_4px_12px_rgba(168,85,247,0.22)]"
    >
      <defs>
        <linearGradient
          id="sgTileGrad"
          x1="2"
          y1="2"
          x2="38"
          y2="38"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#fdba74" />
          <stop offset="32%" stopColor="#fb923c" />
          <stop offset="68%" stopColor="#c084fc" />
          <stop offset="100%" stopColor="#a855f7" />
        </linearGradient>
        <radialGradient
          id="sgSoftGlow"
          cx="22%"
          cy="18%"
          r="65%"
          gradientUnits="objectBoundingBox"
        >
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.48" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect x="2" y="2" width="36" height="36" rx="11.5" fill="url(#sgTileGrad)" />
      <rect x="2" y="2" width="36" height="36" rx="11.5" fill="url(#sgSoftGlow)" />

      <path
        d="M11.5 18V15C11.5 13.067 13.067 11.5 15 11.5H18"
        stroke="#ffffff"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M28.5 22V25C28.5 26.933 26.933 28.5 25 28.5H22"
        stroke="#ffffff"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      <circle cx="20" cy="20" r="3.6" fill="#ffffff" />
      <circle cx="27.2" cy="12.8" r="1.7" fill="#ffffff" fillOpacity="0.9" />
    </svg>
  );
}
