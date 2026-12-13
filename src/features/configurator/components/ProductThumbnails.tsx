/** Small drawn thumbnails for the product selector (decorative; the label carries the meaning). */

export function BottleThumbnail() {
  return (
    <svg viewBox="0 0 48 64" aria-hidden className="h-14 w-auto drop-shadow-sm">
      <rect x="15" y="4" width="18" height="9" rx="2" fill="#2a2b30" />
      <path d="M17 13h14v4c5 2 7 5 7 9v28a5 5 0 0 1-5 5H15a5 5 0 0 1-5-5V26c0-4 2-7 7-9z" fill="#7a3d14" />
      <path d="M13 22c2-2 4-3 6-3" stroke="#c98a55" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity=".7" />
      <rect x="10" y="29" width="28" height="20" fill="#f3f2ee" />
      <rect x="14" y="33" width="12" height="2.2" rx="1" fill="#2b3640" />
      <rect x="14" y="37" width="8" height="1.6" rx=".8" fill="#2b3640" opacity=".6" />
      <rect x="14" y="43" width="16" height="1.4" rx=".7" fill="#2b3640" opacity=".45" />
    </svg>
  );
}

export function BoxThumbnail() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className="h-14 w-auto drop-shadow-sm">
      <path d="M8 18 32 9l24 9-24 9z" fill="#ffffff" />
      <path d="M8 18v32l24 9V27z" fill="#f2f3f6" />
      <path d="M56 18v32l-24 9V27z" fill="#e3e6ec" />
      <path d="M11 41l18 6.7v3.5L11 44.5z" fill="#1b365d" />
      <path d="M20 44.4l9 3.3v3.5l-9-3.3z" fill="#1e8e6e" />
      <rect x="12" y="25" width="10" height="2" rx="1" transform="rotate(20 12 25)" fill="#1b365d" />
      <rect x="12" y="30" width="14" height="1.6" rx=".8" transform="rotate(20 12 30)" fill="#25303b" opacity=".5" />
    </svg>
  );
}
