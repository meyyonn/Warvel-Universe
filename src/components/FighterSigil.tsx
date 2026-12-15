import type { SigilType } from '../types/warvel';

interface FighterSigilProps {
  sigil: SigilType;
  color: string;
  size?: number;
}

export function FighterSigil({ sigil, color, size = 24 }: FighterSigilProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {sigil === 'chess' && (
        <>
          <path d="M5 20h14" />
          <path d="M6 17h12l-1-6 2-5-3 2-4-4-4 4-3-2 2 5-1 6Z" />
        </>
      )}
      {sigil === 'solar' && (
        <>
          <circle cx="12" cy="12" r="4.5" />
          <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.2 2.2M16.9 16.9l2.2 2.2M19.1 4.9l-2.2 2.2M7.1 16.9l-2.2 2.2" />
        </>
      )}
      {sigil === 'paradox' && (
        <>
          <path d="M4 8c2-4 7-4 8 0s6 4 8 0" />
          <path d="M4 16c2-4 7-4 8 0s6 4 8 0" />
          <path d="M12 4v16" />
        </>
      )}
      {sigil === 'pistols' && (
        <>
          <path d="M3 10h11l3-3v5l-2 2h-4l-1 5H6l2-5H3v-4Z" />
          <circle cx="19" cy="6" r="1.5" />
        </>
      )}
      {sigil === 'eye' && (
        <>
          <path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6Z" />
          <circle cx="12" cy="12" r="2.8" />
        </>
      )}
      {sigil === 'roulette' && (
        <>
          <circle cx="12" cy="12" r="8.5" />
          <circle cx="12" cy="12" r="2.5" />
          <path d="M12 3.5v6M12 14.5v6M3.5 12h6M14.5 12h6" />
        </>
      )}
      {sigil === 'hazard' && (
        <>
          <circle cx="12" cy="12" r="2.2" />
          <path d="M12 3a6 6 0 0 1 5.2 3M19.8 16.5A6 6 0 0 1 12 21M4.2 16.5A6 6 0 0 1 6.8 6" />
          <path d="M12 9.5V5M14.2 13.3l3.9 2.2M9.8 13.3l-3.9 2.2" />
        </>
      )}
      {sigil === 'hellstar' && (
        <>
          <path d="M12 2l2.6 5.8L21 9l-4.5 4.4L17.6 20 12 16.8 6.4 20l1.1-6.6L3 9l6.4-1.2L12 2Z" />
        </>
      )}
      {sigil === 'holo' && (
        <>
          <polygon points="12 3 20 8 20 16 12 21 4 16 4 8 12 3" />
          <path d="M12 3v18M4 8l16 8M20 8L4 16" />
        </>
      )}
      {sigil === 'sonic' && (
        <>
          <path d="M13 2L5 14h6l-1 8 9-12h-6l0-8Z" />
        </>
      )}
      {sigil === 'helix' && (
        <>
          <path d="M7 3c0 5 10 4 10 9s-10 4-10 9" />
          <path d="M17 3c0 5-10 4-10 9s10 4 10 9" />
          <path d="M8 7h8M8 17h8" />
        </>
      )}
      {sigil === 'blade' && (
        <>
          <path d="M19 3L7 15l-2 4 4-2L21 5l-2-2Z" />
          <path d="M6 12l6 6" />
        </>
      )}
      {sigil === 'guardian' && (
        <>
          <path d="M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3Z" />
          <path d="M12 7v10M8.5 11h7" />
        </>
      )}
      {sigil === 'morph' && (
        <>
          <path d="M12 3c4 0 7 3.2 7 7.5 0 4.8-3.5 8.8-7 10.5-3.5-1.7-7-5.7-7-10.5C5 6.2 8 3 12 3Z" />
          <path d="M12 3v18" />
          <path d="M8.5 9.5h2M13.5 11.5h2" />
        </>
      )}
      {sigil === 'flame' && (
        <>
          <path d="M12 2c1.5 3.6 5.5 5.4 5.5 10.2A5.5 5.5 0 0 1 6.5 12.2c0-2.6 1.4-4.8 3.2-6.4.1 1.7 1.1 2.7 2.3 3.2-.5-2.3-.4-4.6 0-7Z" />
          <path d="M12 18a2.5 2.5 0 0 0 2.5-2.5c0-1.5-1.2-2.4-2.5-3.5-1.3 1.1-2.5 2-2.5 3.5A2.5 2.5 0 0 0 12 18Z" />
        </>
      )}
      {sigil === 'dummy' && (
        <>
          <circle cx="12" cy="10" r="6" />
          <circle cx="12" cy="10" r="2.2" />
          <path d="M12 16v5M8 21h8M12 2v2M4 10h2M18 10h2" />
        </>
      )}
    </svg>
  );
}
