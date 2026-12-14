import type { CombatantCategory } from '../types/warvel';

export const ARENA_BANNER_IMAGE = '/src/assets/images/arena_proving_grounds_1797243546854.jpg';

export const FACTION_ARTWORK: Record<
  CombatantCategory,
  { src: string; alt: string; label: string }
> = {
  cosmic: {
    src: '/src/assets/images/faction_cosmic_1797243547733.jpg',
    alt: 'Brass astrolabe beneath a starry night sky framed by dark mountain ridges',
    label: 'Cosmic & Anomaly',
  },
  powerhouse: {
    src: '/src/assets/images/faction_powerhouse_1797243547580.jpg',
    alt: 'Volcanic basalt cliffs with sunlit embers rising over a rugged twilight canyon',
    label: 'Energy & Strength',
  },
  tactical: {
    src: '/src/assets/images/faction_tactical_1797243549236.jpg',
    alt: 'Hand-forged steel daggers, antique brass compass, and tactical maps on a dark oak desk',
    label: 'Tactical & Blade',
  },
  guardian: {
    src: '/src/assets/images/faction_guardian_1797243547535.jpg',
    alt: 'Mossy stone bastion fortress beside alpine cliffs under crisp morning light',
    label: 'Guardian & Mech',
  },
};
