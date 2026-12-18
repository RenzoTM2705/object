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
