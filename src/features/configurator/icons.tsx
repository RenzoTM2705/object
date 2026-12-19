const base = {
  viewBox: '0 0 20 20',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.6,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  className: 'size-5',
}

export const IconUndo = () => (
  <svg {...base}>
    <path d="M7.5 5 4 8.5 7.5 12" />
    <path d="M4.5 8.5H12a4 4 0 0 1 0 8h-2" />
  </svg>
)

export const IconRedo = () => (
  <svg {...base}>
    <path d="M12.5 5 16 8.5 12.5 12" />
    <path d="M15.5 8.5H8a4 4 0 0 0 0 8h2" />
  </svg>
)

export const IconReset = () => (
  <svg {...base}>
    <path d="M4 10a6 6 0 1 0 1.8-4.3" />
    <path d="M4 3.5v3.2h3.2" />
  </svg>
)

export const IconClose = () => (
  <svg {...base}>
    <path d="m5.5 5.5 9 9M14.5 5.5l-9 9" />
  </svg>
)

export const IconCompare = () => (
  <svg {...base}>
    <rect x="3.5" y="4.5" width="13" height="11" rx="1" />
    <path d="M10 3v14" />
    <path d="M10 4.5h5.5a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H10z" fill="currentColor" stroke="none" />
  </svg>
)

export const IconPin = () => (
  <svg {...base}>
    <path d="M7 3.5h6M8 3.5v5l-2.5 3h9L12 8.5v-5M10 11.5v5" />
  </svg>
)

export const IconShare = () => (
  <svg {...base}>
    <path d="M10 12.5V3.5M6.5 7 10 3.5 13.5 7" />
    <path d="M5 10H4v6.5h12V10h-1" />
  </svg>
)

export const IconDesigns = () => (
  <svg {...base}>
    <rect x="3.5" y="3.5" width="5.5" height="5.5" rx="0.5" />
    <rect x="11" y="3.5" width="5.5" height="5.5" rx="0.5" />
    <rect x="3.5" y="11" width="5.5" height="5.5" rx="0.5" />
    <path d="M13.75 11v5.5M11 13.75h5.5" />
  </svg>
)

export const IconAccount = () => (
  <svg {...base}>
    <circle cx="10" cy="7" r="3.2" />
    <path d="M3.8 16.5a6.2 6.2 0 0 1 12.4 0" />
  </svg>
)
