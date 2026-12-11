import { IconKind } from '../engine/constants';

interface GameIconProps {
  kind: IconKind;
}

export function GameIcon({ kind }: GameIconProps) {
  switch (kind) {
    case 'snake':
      return (
        <svg viewBox="0 0 36 28" className="w-8 h-6" aria-hidden="true">
          <circle cx="28" cy="19" r="5" fill="#2ea858" />
          <circle cx="18" cy="14" r="5" fill="#2ea858" />
          <circle cx="9" cy="9" r="5.5" fill="#78f0a0" />
        </svg>
      );
    case 'type':
      return (
        <svg viewBox="0 0 36 28" className="w-8 h-6" aria-hidden="true">
          <text
            x="18"
            y="21"
            textAnchor="middle"
            fill="#a0aab8"
            fontSize="20"
            fontWeight="700"
            fontFamily="ui-sans-serif, system-ui, sans-serif"
          >
            Aa
          </text>
        </svg>
      );
    case 'tictactoe':
      return (
        <svg viewBox="0 0 32 28" className="w-8 h-6" aria-hidden="true">
          <path
            d="M4 6 L13 15 M13 6 L4 15"
            stroke="#58c6ff"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <circle
            cx="23"
            cy="18.5"
            r="5.5"
            fill="none"
            stroke="#f88462"
            strokeWidth="3.2"
          />
          <line x1="16" y1="4" x2="16" y2="24" stroke="#4c5466" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'flap':
      return (
        <svg viewBox="0 0 36 24" className="w-8 h-6" aria-hidden="true">
          <rect x="7" y="5" width="22" height="14" rx="7" fill="#f6ca5c" />
          <circle cx="22" cy="10" r="2.2" fill="#17191f" />
        </svg>
      );
    case 'memory':
      return (
        <svg viewBox="0 0 28 28" className="w-7 h-7" aria-hidden="true">
          <rect x="2" y="2" width="10" height="10" rx="2.5" fill="#5a606c" />
          <rect x="15" y="2" width="10" height="10" rx="2.5" fill="#353a46" />
          <rect x="2" y="15" width="10" height="10" rx="2.5" fill="#353a46" />
          <rect x="15" y="15" width="10" height="10" rx="2.5" fill="#5a606c" />
        </svg>
      );
    case 'react':
      return (
        <svg viewBox="0 0 28 28" className="w-7 h-7" aria-hidden="true">
          <circle cx="14" cy="14" r="10.5" fill="#f6ca5c" />
          <circle cx="14" cy="14" r="3.8" fill="#eceff6" />
        </svg>
      );
    case 'break':
      return (
        <svg viewBox="0 0 36 26" className="w-8 h-6" aria-hidden="true">
          <rect x="5" y="4" width="26" height="4.5" rx="2" fill="#f8b46e" />
          <rect x="5" y="17.5" width="26" height="4.5" rx="2" fill="#f68e62" />
          <rect x="14" y="9.5" width="8" height="7" rx="2" fill="#ea5248" />
        </svg>
      );
    case 'stats':
      return (
        <svg viewBox="0 0 32 24" className="w-7 h-6" aria-hidden="true">
          <rect x="3" y="11" width="6.5" height="10" rx="2" fill="#58c6ff" />
          <rect x="12.5" y="4" width="6.5" height="17" rx="2" fill="#48de78" />
          <rect x="22" y="8" width="6.5" height="13" rx="2" fill="#58c6ff" />
        </svg>
      );
    case 'quit':
      return (
        <svg viewBox="0 0 28 24" className="w-7 h-6" aria-hidden="true">
          <rect x="3" y="2" width="22" height="20" rx="4" fill="#262a34" />
          <path
            d="M10 8 L18 16 M18 8 L10 16"
            stroke="#f25c5c"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </svg>
      );
  }
}
