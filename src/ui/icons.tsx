import type { ReactNode } from 'react';

export type IconName =
  | 'today'
  | 'library'
  | 'settings'
  | 'decks'
  | 'notes'
  | 'flash'
  | 'type'
  | 'cloze'
  | 'plus'
  | 'close'
  | 'arrow'
  | 'search'
  | 'trash'
  | 'stats'
  | 'chevron'
  | 'more';

const paths: Record<IconName, ReactNode> = {
  today: (
    <>
      <circle cx="12" cy="10" r="5" />
      <path d="M3.5 20h17" />
    </>
  ),
  library: (
    <>
      <path d="M4 4h5v16H4zM9 4h5v16H9z" />
      <path d="m14.5 5.3 4.4-.9 2.6 15.2-4.4.8z" />
    </>
  ),
  settings: (
    <>
      <path d="M4 7h16M4 17h16" />
      <circle cx="9" cy="7" r="2.2" />
      <circle cx="15" cy="17" r="2.2" />
    </>
  ),
  decks: (
    <>
      <rect x="4" y="4" width="13" height="9" rx="1.5" />
      <path d="M7 17h13a1 1 0 0 0 1-1v-7" />
      <path d="M4 13v5a1 1 0 0 0 1 1h9" />
    </>
  ),
  notes: (
    <>
      <path d="M6 3.5h8l4 4V20a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1Z" />
      <path d="M14 3.5V8h4" />
      <path d="M8 12h8M8 16h6" />
    </>
  ),
  flash: (
    <>
      <rect x="3.5" y="6" width="17" height="12" rx="2" />
      <path d="M3.5 10h17" />
      <path d="M8 14.5h4" />
    </>
  ),
  type: (
    <>
      <rect x="3" y="6" width="18" height="12" rx="2" />
      <path d="M7 10h.01M10 10h.01M13 10h.01M16 10h.01M7 14h.01M10 14h.01M13 14h.01M16 14h.01" />
    </>
  ),
  cloze: (
    <>
      <path d="M9 5H5v14h4M15 5h4v14h-4" />
      <path d="M10 12h4" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  arrow: <path d="M4 12h16m-6-6 6 6-6 6" />,
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4 4" />
    </>
  ),
  trash: (
    <>
      <path d="M4.5 7h15" />
      <path d="M9 7V5.5h6V7" />
      <path d="m7 7 .8 12h8.4L17 7" />
      <path d="M10 11v5M14 11v5" />
    </>
  ),
  stats: (
    <>
      <path d="M4 20V11M10 20V4M16 20v-6M22 20H2" />
    </>
  ),
  chevron: <path d="m6 9 6 6 6-6" />,
  more: <path d="M5 12h.01M12 12h.01M19 12h.01" />,
};

export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {paths[name]}
    </svg>
  );
}
