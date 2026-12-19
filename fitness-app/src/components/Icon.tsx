const symbols = {
  home: <path d="M3 10a2 2 0 0 1 .75-1.56l7-5.6a2 2 0 0 1 2.5 0l7 5.6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2h-4v-7H9v7H5a2 2 0 0 1-2-2z" />,
  training: (
    <g transform="rotate(-45 12 12)">
      <rect x="4" y="5" width="4" height="14" rx="1.3" />
      <rect x="16" y="5" width="4" height="14" rx="1.3" />
      <path d="M1 10v4m0-2h3m4 0h8m4 0h3m0-2v4" />
    </g>
  ),
  coach: (
    <>
      <path d="M21.5 11.5c0 5.1-4.2 9-9.5 9a11 11 0 0 1-4.1-.8L2.5 21l1.4-4.8a8.5 8.5 0 0 1-1.4-4.7c0-5 4.3-9 9.5-9s9.5 4 9.5 9Z" />
      <path fill="currentColor" strokeWidth="1" d="M12 6.6c.8 3.4 1.5 4.1 4.8 4.9-3.3.8-4 1.5-4.8 4.9-.8-3.4-1.5-4.1-4.8-4.9 3.3-.8 4-1.5 4.8-4.9Z" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M7.5 2.5v5m9-5v5M3 10.5h18M8 15h.1m3.9 0h.1m3.9 0h.1" />
    </>
  ),
  progress: <path d="M4 20v-6m7 6V9m7 11V4" strokeWidth="3.25" />,
  profile: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 21a7.5 6 0 0 1 15 0" />
    </>
  ),
  flag: <path d="M5 21V4c5-4 9 3 15 0v10c-6 3-10-4-15 0" />,
  clock: <><circle cx="12" cy="12" r="9.5" /><path d="M12 6.5V12l3.5 2" /></>,
  layers: <path d="m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5" />,
  arrow: <path d="M3 12h17m-7-7 7 7-7 7" />,
  next: <path d="m9 5 7 7-7 7" />,
  previous: <path d="m15 5-7 7 7 7" />,
  list: <path d="M8 6h13M8 12h13M8 18h13M3 6h.2M3 12h.2M3 18h.2" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
}

export type IconName = keyof typeof symbols

export function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {symbols[name]}
    </svg>
  )
}
