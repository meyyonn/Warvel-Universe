import type {
  BattleMutators,
  BattlePhase,
  BattleSimulationResult,
  Combatant,
  CombatantStats,
  CombatStance,
  FightKeyframeEvent,
  KitAbility,
  LoreConnection,
  MatchMode,
  MatchupAnalysis,
  MatchupInteraction,
  MonteCarloSummary,
  SeriesFormat,
  SeriesSimulationResult,
} from '../types/warvel';
import { BALANCED_RULES, balanceCombatant, runBalancedCombat } from './balancedEngine';

export interface ArenaCondition {
  name: string;
  effect: string;
  applyProbShift: (a: Combatant, b: Combatant, baseProbA: number) => number;
}

export const DEFAULT_MUTATORS: BattleMutators = {
  balanced: false,
  equalized: false,
  highVolatility: false,
  suddenDeath: false,
  noHax: false,
};

export const STANCE_CONFIGS: Record<
  CombatStance,
  { label: string; summary: string; mods: Partial<CombatantStats> }
> = {
  balanced: {
    label: 'Balanced',
    summary: 'Canon baseline stats',
    mods: {},
  },
  aggressive: {
    label: 'Aggressive',
    summary: '+7 Offense, +4 Mobility, -5 Defense',
    mods: { offense: 7, mobility: 4, defense: -5 },
  },
  fortified: {
    label: 'Fortified',
    summary: '+8 Durability, +3 Tactics, -5 Mobility',
    mods: { defense: 8, tactics: 3, mobility: -5 },
  },
  tactical: {
    label: 'Tactical',
    summary: '+6 Tactics, +5 Special, -4 Offense',
    mods: { tactics: 6, hax: 5, offense: -4 },
  },
};

export function applyStanceToFighter(fighter: Combatant, stance: CombatStance): Combatant {
  if (stance === 'balanced') return fighter;
  const mods = STANCE_CONFIGS[stance].mods;
  const clamp = (n: number) => Math.max(40, Math.min(100, n));
  return {
    ...fighter,
    stats: {
      offense: clamp(fighter.stats.offense + (mods.offense || 0)),
      defense: clamp(fighter.stats.defense + (mods.defense || 0)),
      tactics: clamp(fighter.stats.tactics + (mods.tactics || 0)),
      hax: clamp(fighter.stats.hax + (mods.hax || 0)),
      mobility: clamp(fighter.stats.mobility + (mods.mobility || 0)),
    },
  };
}

export function applyStanceAndMutators(
  fighter: Combatant,
  stance: CombatStance,
  mutators: BattleMutators
): Combatant {
  if (mutators.balanced) {
    return applyStanceToFighter(balanceCombatant(fighter), stance);
  }
  let base = fighter;
  if (mutators.equalized) {
    base = {
      ...fighter,
      tier: 82,
      maxHp: 200,
      stats: {
        offense: 78,
        defense: 78,
        tactics: 78,
        hax: 78,
        mobility: 78,
      },
    };
  }
  const stanced = applyStanceToFighter(base, stance);
  if (mutators.noHax) {
    return {
      ...stanced,
      stats: {
        ...stanced.stats,
        hax: Math.min(60, stanced.stats.hax),
      },
    };
  }
  return stanced;
}

export function computeTeamSynergy(team: Combatant[]): {
  label: string;
  bonusProb: number;
  note: string;
} {
  if (team.length <= 1) {
    return { label: 'Solo Duelist', bonusProb: 0, note: 'Single fighter kit.' };
  }
  const categories = new Set(team.map((m) => m.category));
  const ids = new Set(team.map((m) => m.id));
  const roles = new Set(team.map((m) => m.role));
  let bonus = 0;
  const notes: string[] = [];

  if (roles.size >= Math.min(3, team.length)) {
    bonus += 3;
    notes.push('Balanced Role Synergy (+3%)');
  } else if (categories.size >= Math.min(3, team.length)) {
    bonus += 2;
    notes.push('Multi-Wing Formation (+2%)');
  }
  if (ids.has('alkefor') && ids.has('titran')) {
    bonus += 6;
    notes.push('Owner & Celestial Guardian (+6%)');
  }
  if (ids.has('allen') && ids.has('titran')) {
    bonus += 2;
    notes.push('9-Generation Lineage (+2%)');
  }
  if (ids.has('don_claire') && ids.has('slivetireste')) {
    bonus += 3;
    notes.push('Tactical Recon Duo (+3%)');
  }
  if (ids.has('morphing') && (ids.has('don_claire') || ids.has('slivetireste'))) {
    bonus += 2;
    notes.push('Infiltration & Intel (+2%)');
  }
  if (ids.has('gingson')) {
    bonus += 2;
    notes.push('Fortune Watch Aura (+2%)');
  }

  return {
    label: notes.length > 0 ? notes[0] : 'Standard Formation',
    bonusProb: Math.min(10, bonus),
    note: notes.length > 0 ? notes.join(' · ') : 'Balanced squad deployment.',
  };
}

export function aggregateTeamCombatant(
  team: Combatant[],
  label: string,
  mutators: BattleMutators = DEFAULT_MUTATORS,
  stance: CombatStance = 'balanced'
): Combatant {
  const transformed = team.map((m) => applyStanceAndMutators(m, stance, mutators));
  const count = Math.max(1, transformed.length);
  const avg = (key: keyof CombatantStats) =>
    Math.round(transformed.reduce((acc, m) => acc + m.stats[key], 0) / count);
  const avgTier = Math.round(transformed.reduce((acc, m) => acc + m.tier, 0) / count);
  const sumHp = transformed.reduce((acc, m) => acc + m.maxHp, 0);
  const lead = transformed[0];
  return {
    ...lead,
    id: transformed.map((m) => m.id).join('+'),
    name: count === 1 ? lead.name : `${label} (${transformed.map((m) => m.shortLabel).join(', ')})`,
    shortLabel: count === 1 ? lead.shortLabel : label,
    title: count === 1 ? lead.title : `${count}-Fighter Squad Formation`,
    tier: avgTier,
    maxHp: sumHp,
    stats: {
      offense: avg('offense'),
      defense: avg('defense'),
      tactics: avg('tactics'),
      hax: avg('hax'),
      mobility: avg('mobility'),
    },
  };
}

function teamHasId(c: Combatant, id: string): boolean {
  return c.id === id || c.id.split('+').includes(id);
}

export const ARENA_CONDITIONS: ArenaCondition[] = [
  {
    name: 'Ouval de Lokbo Kronis',
    effect:
      'Protected sanctuary amplifies Titran’s Protective Force Field, Territorial Authority, and Alkefor’s command.',
    applyProbShift: (a, b, prob) => {
      let shift = 0;
      if (teamHasId(a, 'titran')) shift += 4;
      if (teamHasId(b, 'titran')) shift -= 4;
      if (teamHasId(a, 'alkefor')) shift += 3;
      if (teamHasId(b, 'alkefor')) shift -= 3;
      return prob + shift;
    },
  },
  {
    name: 'Galgala Asteroid Belt',
    effect:
      'Zero-cover debris belt amplifies Conqueror’s Impact shockwaves, flight speed, and long-range energy beams.',
    applyProbShift: (a, b, prob) => {
      let shift = 0;
      if (teamHasId(a, 'gigamonit')) shift += 4;
      if (teamHasId(b, 'gigamonit')) shift -= 4;
      if (teamHasId(a, 'allen')) shift += 3;
      if (teamHasId(b, 'allen')) shift -= 3;
      return prob + shift + Math.round((a.stats.mobility - b.stats.mobility) * 0.14);
    },
  },
  {
    name: 'Smokefall Ruins',
    effect:
      'Dense industrial haze rewards Blend + Hide and Seek, Indestructible Smoke, physical impersonation, and Holo-Mapping.',
    applyProbShift: (a, b, prob) => {
      let shift = 0;
      if (teamHasId(a, 'takame_eudoki') || teamHasId(a, 'don_claire') || teamHasId(a, 'slivetireste'))
        shift += 5;
      if (teamHasId(b, 'takame_eudoki') || teamHasId(b, 'don_claire') || teamHasId(b, 'slivetireste'))
        shift -= 5;
      if (teamHasId(a, 'morphing')) shift += 4;
      if (teamHasId(b, 'morphing')) shift -= 4;
      return prob + shift;
    },
  },
  {
    name: 'Fractured Causality Rift',
    effect:
      'Unstable cosmic zone surges rule-breaking anomalies, reality/soul magic, and high-frequency wristwatch gambles.',
    applyProbShift: (a, b, prob) => {
      let shift = 0;
      if (a.category === 'cosmic') shift += 4;
      if (b.category === 'cosmic') shift -= 4;
      return prob + shift;
    },
  },
  {
    name: 'Chessboard Citadel of Mokba',
    effect:
      'Tactical citadel rewards undefeated chess intellect, deception traps, and strategic kit sequencing.',
    applyProbShift: (a, b, prob) => {
      let shift = 0;
      if (teamHasId(a, 'alkefor')) shift += 5;
      if (teamHasId(b, 'alkefor')) shift -= 5;
      if (teamHasId(a, 'morphing')) shift += 3;
      if (teamHasId(b, 'morphing')) shift -= 3;
      return prob + shift + Math.round((a.stats.tactics - b.stats.tactics) * 0.2);
    },
  },
  {
    name: 'Infernal Crucible',
    effect:
      'Hellfire currents fuel Satanstar’s Hell Summoning, Allen’s thermal Energy Absorption, and Syphron’s heat adaptation.',
    applyProbShift: (a, b, prob) => {
      let shift = 0;
      if (teamHasId(a, 'satanstar') || teamHasId(a, 'allen') || teamHasId(a, 'syphron')) shift += 4;
      if (teamHasId(b, 'satanstar') || teamHasId(b, 'allen') || teamHasId(b, 'syphron')) shift -= 4;
      return prob + shift;
    },
  },
  {
    name: 'Bunker 1940 Containment',
    effect:
      'Tight steel corridors boost 100,000 BPM reverberation, Hazarillo’s close-range poison, and Syphron’s survival brawl.',
    applyProbShift: (a, b, prob) => {
      let shift = 0;
      if (teamHasId(a, 'soundwaste') || teamHasId(a, 'hazarillo') || teamHasId(a, 'syphron')) shift += 5;
      if (teamHasId(b, 'soundwaste') || teamHasId(b, 'hazarillo') || teamHasId(b, 'syphron')) shift -= 5;
      return prob + shift + Math.round((a.stats.defense - b.stats.defense) * 0.16);
    },
  },
];

// Fast deterministic PRNG for stable preview odds
function createSeededRng(seedStr: string): () => number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface SimFighterState {
  side: 'A' | 'B';
  idx: number;
  fighter: Combatant;
  hp: number;
  maxHp: number;
  alive: boolean;
  basicCombo: number;
  ultCharge: number;
  storedEnergy: number;
  adaptedKinds: Set<string>;
  blendActive: boolean;
  smokeActive: boolean;
  disguised: boolean;
  exposed: boolean;
  shieldHp: number;
  untouchableTurns: number;
  deadlyWeaponReady: boolean;
  deadlyWeaponUsed: boolean;
  poisonStacks: number;
  holoTraps: number;
  gravityPinned: boolean;
  infiniteLooped: boolean;
  banished: boolean;
  powerUpBoost: number;
}

function runAbilityCombatSimulation(
  teamA: Combatant[],
  teamB: Combatant[],
  arena: ArenaCondition | null,
  mutators: BattleMutators,
  rng: () => number,
  collectLog: boolean
): CombatOutcomeRaw {
  if (mutators.balanced) {
    const damageScale = mutators.suddenDeath ? 1.55 : mutators.highVolatility ? 1.25 : 1;
    return runBalancedCombat(teamA, teamB, damageScale, rng, collectLog);
  }
  return runLoreCombatSimulation(teamA, teamB, arena, mutators, rng, collectLog);
}

interface CombatOutcomeRaw {
  winnerSide: 'A' | 'B';
  events: FightKeyframeEvent[];
  quarterRatios: number[]; // [50, q1, q2, q3, q4]
  royalOverride: boolean;
  banishedVictory: boolean;
  oneHitVictory: boolean;
}

function makeFighterState(side: 'A' | 'B', idx: number, fighter: Combatant): SimFighterState {
  return {
    side,
    idx,
    fighter,
    hp: fighter.maxHp,
    maxHp: fighter.maxHp,
    alive: true,
    basicCombo: 0,
    ultCharge: 0,
    storedEnergy: 0,
    adaptedKinds: new Set<string>(),
    blendActive: false,
    smokeActive: false,
    disguised: false,
    exposed: false,
    shieldHp: 0,
    untouchableTurns: 0,
    deadlyWeaponReady: false,
    deadlyWeaponUsed: false,
    poisonStacks: 0,
    holoTraps: 0,
    gravityPinned: false,
    infiniteLooped: false,
    banished: false,
    powerUpBoost: 1,
  };
}

function runLoreCombatSimulation(
  teamA: Combatant[],
  teamB: Combatant[],
  arena: ArenaCondition | null,
  mutators: BattleMutators,
  rng: () => number,
  collectLog: boolean
): CombatOutcomeRaw {
  const statesA = teamA.map((m, i) => makeFighterState('A', i, m));
  const statesB = teamB.map((m, i) => makeFighterState('B', i, m));
  const all = [...statesA, ...statesB];
  const recorded: FightKeyframeEvent[] = [];

  const allowCanonHax = !mutators.noHax && !mutators.equalized;
  const allowAbilities = !mutators.noHax;
  const isSingle = teamA.length === 1 && teamB.length === 1;

  // Royal Command Override: Titran accepts orders solely from Alkefor
  if (allowCanonHax) {
    const alkOnA = statesA.some((s) => s.fighter.id === 'alkefor');
    const alkOnB = statesB.some((s) => s.fighter.id === 'alkefor');
    const titranOnA = statesA.filter((s) => s.fighter.id === 'titran');
    const titranOnB = statesB.filter((s) => s.fighter.id === 'titran');

    if (isSingle && alkOnA && titranOnB.length > 0) {
      const atk = statesA[0];
      const def = titranOnB[0];
      def.hp = 0;
      def.alive = false;
      if (collectLog) {
        recorded.push({
          phaseIndex: 0,
          attackerSide: 'A',
          attackerIdx: 0,
          targetIdx: 0,
          sigil: atk.fighter.sigil,
          attackerName: atk.fighter.shortLabel,
          targetName: def.fighter.shortLabel,
          abilityId: 'alk_passive',
          moveLabel: atk.fighter.kit[0].name,
          abilitySlot: 'passive',
          effectKind: 'control',
          statusTag: 'LOYALTY',
          loreReaction: 'Titran recognizes its exclusive Owner',
          damagePct: 5,
          attackerHpAfterPct: 100,
          targetHpAfterPct: 95,
          attackerHpVal: atk.hp,
          attackerMaxHp: atk.maxHp,
          targetHpVal: def.maxHp - 20,
          targetMaxHp: def.maxHp,
          basicStackAfter: 0,
          chargedEvery: atk.fighter.chargedEvery,
          ultChargeAfter: 100,
          isCrit: false,
        });
        recorded.push({
          phaseIndex: 3,
          attackerSide: 'A',
          attackerIdx: 0,
          targetIdx: 0,
          sigil: atk.fighter.sigil,
          attackerName: atk.fighter.shortLabel,
          targetName: def.fighter.shortLabel,
          abilityId: 'alk_ult',
          moveLabel: atk.fighter.kit[3].name,
          abilitySlot: 'ultimate',
          effectKind: 'control',
          statusTag: 'COMMAND',
          loreReaction: 'Absolute Loyalty Override — Titran stands down',
          damagePct: 95,
          attackerHpAfterPct: 100,
          targetHpAfterPct: 0,
          attackerHpVal: atk.hp,
          attackerMaxHp: atk.maxHp,
          targetHpVal: 0,
          targetMaxHp: def.maxHp,
          basicStackAfter: 0,
          chargedEvery: atk.fighter.chargedEvery,
          ultChargeAfter: 0,
          isUltimate: true,
          ultCutsceneLine: atk.fighter.kit[3].cutsceneLine,
          isCrit: true,
        });
      }
      return {
        winnerSide: 'A',
        events: recorded,
        quarterRatios: [50, 72, 85, 94, 99],
        royalOverride: true,
        banishedVictory: false,
        oneHitVictory: false,
      };
    }

    if (isSingle && alkOnB && titranOnA.length > 0) {
      const atk = statesB[0];
      const def = titranOnA[0];
      def.hp = 0;
      def.alive = false;
      if (collectLog) {
        recorded.push({
          phaseIndex: 0,
          attackerSide: 'B',
          attackerIdx: 0,
          targetIdx: 0,
          sigil: atk.fighter.sigil,
          attackerName: atk.fighter.shortLabel,
          targetName: def.fighter.shortLabel,
          abilityId: 'alk_passive',
          moveLabel: atk.fighter.kit[0].name,
          abilitySlot: 'passive',
          effectKind: 'control',
          statusTag: 'LOYALTY',
          loreReaction: 'Titran recognizes its exclusive Owner',
          damagePct: 5,
          attackerHpAfterPct: 100,
          targetHpAfterPct: 95,
          attackerHpVal: atk.hp,
          attackerMaxHp: atk.maxHp,
          targetHpVal: def.maxHp - 20,
          targetMaxHp: def.maxHp,
          basicStackAfter: 0,
          chargedEvery: atk.fighter.chargedEvery,
          ultChargeAfter: 100,
          isCrit: false,
        });
        recorded.push({
          phaseIndex: 3,
          attackerSide: 'B',
          attackerIdx: 0,
          targetIdx: 0,
          sigil: atk.fighter.sigil,
          attackerName: atk.fighter.shortLabel,
          targetName: def.fighter.shortLabel,
          abilityId: 'alk_ult',
          moveLabel: atk.fighter.kit[3].name,
          abilitySlot: 'ultimate',
          effectKind: 'control',
          statusTag: 'COMMAND',
          loreReaction: 'Absolute Loyalty Override — Titran stands down',
          damagePct: 95,
          attackerHpAfterPct: 100,
          targetHpAfterPct: 0,
          attackerHpVal: atk.hp,
          attackerMaxHp: atk.maxHp,
          targetHpVal: 0,
          targetMaxHp: def.maxHp,
          basicStackAfter: 0,
          chargedEvery: atk.fighter.chargedEvery,
          ultChargeAfter: 0,
          isUltimate: true,
          ultCutsceneLine: atk.fighter.kit[3].cutsceneLine,
          isCrit: true,
        });
      }
      return {
        winnerSide: 'B',
        events: recorded,
        quarterRatios: [50, 28, 15, 6, 1],
        royalOverride: true,
        banishedVictory: false,
        oneHitVictory: false,
      };
    }

    // In 2v2 / 4v4, enemy Titran refuses to strike if Alkefor is on the opposing squad
    if (alkOnA) {
      titranOnB.forEach((t) => {
        t.powerUpBoost = 0.2;
      });
    }
    if (alkOnB) {
      titranOnA.forEach((t) => {
        t.powerUpBoost = 0.2;
      });
    }
  }

  // Passive pre-match perks (360 vision, costume, arena synergy)
  const has360OrXrayA = statesA.some(
    (s) => s.fighter.id === 'gigamonit' || s.fighter.id === 'slivetireste' || s.fighter.id === 'anti_zero'
  );
  const has360OrXrayB = statesB.some(
    (s) => s.fighter.id === 'gigamonit' || s.fighter.id === 'slivetireste' || s.fighter.id === 'anti_zero'
  );

  let banishedVictory = false;
  let oneHitVictory = false;
  const maxRounds = 11;
  const roundSnapshots: number[] = [];

  const arenaBonus = (s: SimFighterState): number => {
    if (!arena) return 1;
    const n = arena.name;
    if (n.includes('Ouval') && (s.fighter.id === 'titran' || s.fighter.id === 'alkefor')) return 1.12;
    if (n.includes('Galgala') && (s.fighter.id === 'gigamonit' || s.fighter.id === 'allen')) return 1.1;
    if (
      n.includes('Smokefall') &&
      ['takame_eudoki', 'don_claire', 'slivetireste', 'morphing'].includes(s.fighter.id)
    )
      return 1.12;
    if (n.includes('Rift') && s.fighter.category === 'cosmic') return 1.1;
    if (n.includes('Chessboard') && (s.fighter.id === 'alkefor' || s.fighter.id === 'morphing')) return 1.1;
    if (n.includes('Infernal') && ['satanstar', 'allen', 'syphron'].includes(s.fighter.id)) return 1.1;
    if (n.includes('Bunker') && ['soundwaste', 'hazarillo', 'syphron'].includes(s.fighter.id)) return 1.12;
    return 1;
  };

  for (let round = 0; round < maxRounds; round++) {
    const aliveA = statesA.filter((s) => s.alive);
    const aliveB = statesB.filter((s) => s.alive);
    if (aliveA.length === 0 || aliveB.length === 0) break;

    const turnOrder = all
      .filter((s) => s.alive)
      .sort((u, v) => {
        const uAnti = u.fighter.id === 'anti_zero' && allowCanonHax ? 40 : 0;
        const vAnti = v.fighter.id === 'anti_zero' && allowCanonHax ? 40 : 0;
        const uScore =
          u.fighter.stats.mobility * 1.1 +
          u.fighter.stats.tactics * 0.45 +
          uAnti -
          (u.gravityPinned ? 22 : 0) +
          rng() * 14;
        const vScore =
          v.fighter.stats.mobility * 1.1 +
          v.fighter.stats.tactics * 0.45 +
          vAnti -
          (v.gravityPinned ? 22 : 0) +
          rng() * 14;
        return vScore - uScore;
      });

    for (const actor of turnOrder) {
      if (!actor.alive) continue;
      const enemies = (actor.side === 'A' ? statesB : statesA).filter((s) => s.alive);
      if (enemies.length === 0) break;

      const phaseIdx = Math.min(3, Math.floor((round / maxRounds) * 4));
      const multDmg =
        (mutators.suddenDeath ? 1.55 : mutators.highVolatility ? 1.25 : 1) *
        arenaBonus(actor) *
        actor.powerUpBoost;

      // Infinite Loop check
      if (actor.infiniteLooped && allowCanonHax) {
        if (actor.fighter.id === 'anti_zero') {
          actor.infiniteLooped = false;
        } else if (actor.fighter.id === 'gingson' && rng() < 0.7) {
          actor.infiniteLooped = false; // Curse Removal from watch
        } else if (rng() < 0.6) {
          const sEnemy = enemies[0];
          const loopTick = Math.round(24 * (mutators.suddenDeath ? 1.35 : 1));
          actor.hp = Math.max(0, actor.hp - loopTick);
          if (actor.hp <= 0) actor.alive = false;
          if (collectLog) {
            recorded.push({
              phaseIndex: phaseIdx,
              attackerSide: sEnemy.side,
              attackerIdx: sEnemy.idx,
              targetIdx: actor.idx,
              sigil: sEnemy.fighter.sigil,
              attackerName: sEnemy.fighter.shortLabel,
              targetName: actor.fighter.shortLabel,
              abilityId: 'sat_ult',
              moveLabel: 'Infinite Loop Tick',
              abilitySlot: 'ultimate',
              effectKind: 'control',
              statusTag: 'LOOPED',
              loreReaction: `${actor.fighter.shortLabel} trapped in endless sequence`,
              damagePct: Math.max(4, Math.round((loopTick / actor.maxHp) * 100)),
              attackerHpAfterPct: Math.round((sEnemy.hp / sEnemy.maxHp) * 100),
              targetHpAfterPct: Math.round((actor.hp / actor.maxHp) * 100),
              attackerHpVal: sEnemy.hp,
              attackerMaxHp: sEnemy.maxHp,
              targetHpVal: actor.hp,
              targetMaxHp: actor.maxHp,
              basicStackAfter: sEnemy.basicCombo,
              chargedEvery: sEnemy.fighter.chargedEvery,
              ultChargeAfter: sEnemy.ultCharge,
              isCrit: true,
            });
          }
          continue;
        }
      }

      // Poison DoT from Hazarillo
      if (actor.poisonStacks > 0) {
        const resScale =
          actor.fighter.id === 'slivetireste' || actor.fighter.id === 'titran'
            ? 0
            : actor.fighter.id === 'syphron' && actor.adaptedKinds.has('poison')
              ? 0.2
              : Math.max(0.25, 1.15 - actor.fighter.stats.defense / 115);
        const dot = Math.round(actor.poisonStacks * 16 * resScale);
        if (dot > 0) {
          actor.hp = Math.max(1, actor.hp - dot);
        }
      }

      // Target lowest-% enemy or tactical focus
      const def =
        enemies.length === 1
          ? enemies[0]
          : enemies.reduce((best, cur) => (cur.hp / cur.maxHp < best.hp / best.maxHp ? cur : best), enemies[0]);

      const kit = actor.fighter.kit;
      const passiveAbility = kit[0];
      const attackAbility = kit[1];
      const chargedAbility = kit[2];
      const ultAbility = kit[3];

      // Determine slot cleanly based on Ult Charge (100) and consecutive Basic Attack counter!
      const isUltimateReady = actor.ultCharge >= actor.fighter.ultMaxCharge && allowAbilities;
      const isChargedReady = !isUltimateReady && actor.basicCombo >= actor.fighter.chargedEvery;
      const chosenAbility: KitAbility = isUltimateReady
        ? ultAbility
        : isChargedReady
          ? chargedAbility
          : attackAbility;

      let atkCategory: 'physical' | 'energy' | 'blade' | 'poison' | 'acoustic' | 'cosmic' | 'magic' | 'banish' | 'weapon' =
        'physical';
      let rawDmg = 0;
      let healAmount = 0;
      let statusTag: string | undefined;
      let loreReaction: string | undefined;
      let isCrit = false;
      let strikeIsOneHit = false;
      let strikeIsBanish = false;

      const fId = actor.fighter.id;
      const enemyHasSight = actor.side === 'A' ? has360OrXrayB : has360OrXrayA;

      // Update combo & charge meters
      if (isUltimateReady) {
        actor.ultCharge = 0;
        actor.basicCombo = 0;
      } else if (isChargedReady) {
        actor.basicCombo = 0;
        actor.ultCharge = Math.min(100, actor.ultCharge + chosenAbility.ultGain + passiveAbility.ultGain);
      } else {
        actor.basicCombo += 1;
        actor.ultCharge = Math.min(100, actor.ultCharge + chosenAbility.ultGain + passiveAbility.ultGain);
      }

      // Per-Character Ability & Lore Execution
      if (fId === 'anti_zero') {
        atkCategory = 'cosmic';
        if (!allowCanonHax) {
          rawDmg = 32 + actor.fighter.stats.offense * 0.42;
        } else if (chosenAbility.slot === 'attack') {
          rawDmg = def.fighter.id === 'satanstar' ? 86 : 360;
          statusTag = 'RULE BREAK';
          loreReaction = 'Violates physics, chemistry & biology';
          isCrit = true;
        } else if (chosenAbility.slot === 'charged') {
          rawDmg = def.fighter.id === 'satanstar' ? 114 : 620;
          statusTag = 'LOGIC VOID';
          loreReaction = 'Charged logic violation overrides defenses';
          isCrit = true;
        } else {
          rawDmg = def.fighter.id === 'satanstar' ? 148 : 999;
          statusTag = 'PLOT DEFIED';
          loreReaction = 'Surpasses spatial, multiversal & plot limits';
          isCrit = true;
        }
      } else if (fId === 'satanstar') {
        if (actor.hp < actor.maxHp * 0.72 && allowAbilities) {
          healAmount = Math.round(actor.maxHp * 0.12);
          actor.hp = Math.min(actor.maxHp, actor.hp + healAmount);
        }
        if (chosenAbility.slot === 'attack' || !allowCanonHax) {
          atkCategory = 'energy';
          rawDmg = 56 + actor.fighter.stats.offense * 0.48;
          statusTag = 'HELLFIRE';
        } else if (chosenAbility.slot === 'charged') {
          atkCategory = 'cosmic';
          rawDmg = 78 + actor.fighter.stats.hax * 0.58;
          statusTag = 'SOUL WARP';
          loreReaction = 'Reality, Soul & Dimensional manipulation strike';
          isCrit = true;
        } else {
          atkCategory = 'cosmic';
          rawDmg = 104 + actor.fighter.stats.hax * 0.68;
          if (def.fighter.id !== 'anti_zero' && rng() < 0.76) {
            def.infiniteLooped = true;
            statusTag = 'LOOPED';
            loreReaction = 'Infinite Loop + devil-surpassing troops';
          } else {
            statusTag = 'HELL TROOPS';
          }
          isCrit = true;
        }
        if (def.fighter.id === 'alkefor' && allowAbilities) {
          rawDmg *= 1.28;
          loreReaction = 'Magic Absorption counters Alkefor sorcery';
        }
      } else if (fId === 'titran') {
        if (chosenAbility.slot === 'attack') {
          actor.shieldHp += 85;
          rawDmg = 40 + actor.fighter.stats.offense * 0.32;
          statusTag = 'FORCE FIELD';
          loreReaction = 'Shields sanctuary while sparing small life';
        } else if (chosenAbility.slot === 'charged') {
          atkCategory = 'physical';
          rawDmg = 58 + actor.fighter.stats.offense * 0.42;
          statusTag = 'AUTHORITY';
          loreReaction = 'Territorial Authority presses intruder';
          isCrit = true;
        } else if (allowCanonHax) {
          atkCategory = 'banish';
          const banishChance =
            def.fighter.id === 'anti_zero'
              ? 0.05
              : def.fighter.id === 'satanstar'
                ? 0.34
                : def.fighter.id === 'gingson'
                  ? 0.45
                  : 0.94;
          if (rng() < banishChance) {
            def.hp = 0;
            def.alive = false;
            def.banished = true;
            banishedVictory = true;
            strikeIsBanish = true;
            rawDmg = def.maxHp;
            statusTag = 'BANISHED';
            loreReaction = 'Effortlessly expelled from protected territory';
            isCrit = true;
          } else {
            rawDmg = 72 + actor.fighter.stats.offense * 0.48;
            statusTag = 'AUTHORITY';
            loreReaction = `${def.fighter.shortLabel} resists full banishment`;
            isCrit = true;
          }
        } else {
          rawDmg = 62 + actor.fighter.stats.offense * 0.42;
        }
      } else if (fId === 'gingson') {
        if (allowCanonHax) {
          const watchRoll = rng();
          if (watchRoll < 0.28) {
            actor.untouchableTurns = 1;
            actor.shieldHp += 45;
            statusTag = 'UNTOUCHABLE';
          } else if (watchRoll < 0.62) {
            actor.powerUpBoost = Math.min(1.45, actor.powerUpBoost + 0.14);
            statusTag = 'POWER-UP';
          } else if (watchRoll < 0.85) {
            actor.ultCharge = Math.min(100, actor.ultCharge + 18);
          }
        }
        if (chosenAbility.slot === 'ultimate' && allowCanonHax) {
          atkCategory = 'weapon';
          actor.deadlyWeaponUsed = true;
          if (def.untouchableTurns > 0 || def.fighter.id === 'anti_zero' || def.fighter.id === 'titran') {
            rawDmg = def.fighter.id === 'titran' ? 12 : 26;
            statusTag = 'WHIFFED';
            loreReaction =
              def.fighter.id === 'titran'
                ? 'One-Use Weapon cannot pierce Titran absolute indestructibility'
                : 'One-Use Weapon cannot kill untouchable/rule-breaking target';
          } else {
            rawDmg = def.maxHp + 200;
            oneHitVictory = true;
            strikeIsOneHit = true;
            statusTag = 'ONE-HIT KILL';
            loreReaction = 'One-Use Deadly Weapon ends target in a single hit!';
            isCrit = true;
          }
        } else if (chosenAbility.slot === 'charged') {
          healAmount = Math.round(actor.maxHp * 0.24);
          actor.hp = Math.min(actor.maxHp, actor.hp + healAmount);
          actor.poisonStacks = 0;
          actor.infiniteLooped = false;
          atkCategory = 'physical';
          rawDmg = 38 + actor.fighter.stats.offense * 0.36;
          statusTag = 'PALM HEAL';
          loreReaction = 'Heals living self & purges curses/poison';
          isCrit = true;
        } else {
          atkCategory = rng() < 0.5 ? 'energy' : 'physical';
          const coinMult = 0.78 + rng() * 0.82;
          rawDmg = (44 + actor.fighter.stats.offense * 0.4) * coinMult;
          if (!statusTag) statusTag = 'COIN FLIP';
          isCrit = coinMult > 1.32;
        }
      } else if (fId === 'allen') {
        atkCategory = 'energy';
        if (chosenAbility.slot === 'attack') {
          rawDmg = 46 + actor.fighter.stats.offense * 0.42;
        } else if (chosenAbility.slot === 'charged') {
          rawDmg = 56 + actor.fighter.stats.offense * 0.48 + actor.storedEnergy * 0.25;
          statusTag = 'HEAT VISION';
          isCrit = true;
        } else {
          rawDmg = 86 + actor.storedEnergy * 0.95 + actor.fighter.stats.offense * 0.5;
          actor.storedEnergy = 0;
          statusTag = 'DETONATION';
          loreReaction = 'Releases all stored energy in a solar detonation!';
          isCrit = true;
        }
      } else if (fId === 'gigamonit') {
        enemies.forEach((e) => {
          if (e.blendActive || e.smokeActive || e.disguised) {
            e.exposed = true;
            e.blendActive = false;
            e.disguised = false;
          }
        });
        atkCategory = 'physical';
        if (chosenAbility.slot === 'attack') {
          rawDmg = 48 + actor.fighter.stats.offense * 0.44;
        } else if (chosenAbility.slot === 'charged') {
          def.gravityPinned = true;
          rawDmg = 64 + actor.fighter.stats.offense * 0.5;
          statusTag = 'GRAVITY PIN';
          loreReaction = "Dominator's Domain + 360° vision pins target";
          isCrit = true;
        } else {
          rawDmg = 94 + actor.fighter.stats.offense * 0.64;
          def.shieldHp = Math.max(0, def.shieldHp - 90);
          statusTag = 'SEISMIC';
          loreReaction = "Conqueror's Impact shatters barriers";
          isCrit = true;
        }
      } else if (fId === 'syphron') {
        if (chosenAbility.slot === 'attack') {
          atkCategory = 'blade';
          rawDmg = 42 + actor.fighter.stats.offense * 0.4;
        } else if (chosenAbility.slot === 'charged') {
          healAmount = Math.round(actor.maxHp * 0.2);
          actor.hp = Math.min(actor.maxHp, actor.hp + healAmount);
          atkCategory = 'physical';
          rawDmg = 48 + actor.fighter.stats.offense * 0.4;
          statusTag = 'REPAIR SUIT';
          loreReaction = `Mechanical Repair Suit restored +${healAmount} HP`;
          isCrit = true;
        } else {
          healAmount = Math.round(actor.maxHp * 0.28);
          actor.hp = Math.min(actor.maxHp, actor.hp + healAmount);
          atkCategory = 'physical';
          rawDmg = 62 + actor.fighter.stats.offense * 0.46;
          statusTag = 'REGEN + ADAPT';
          loreReaction = `Biological Regeneration restored +${healAmount} HP`;
          isCrit = true;
        }
      } else if (fId === 'alkefor') {
        atkCategory = 'magic';
        if (chosenAbility.slot === 'attack') {
          rawDmg = 46 + actor.fighter.stats.tactics * 0.38;
          statusTag = 'SORCERY';
        } else if (chosenAbility.slot === 'charged') {
          rawDmg = 66 + actor.fighter.stats.tactics * 0.48;
          statusTag = 'CHECKMATE';
          loreReaction = 'Undefeated chess foresight pierces defense';
          isCrit = true;
        } else {
          rawDmg = 88 + actor.fighter.stats.tactics * 0.58;
          statusTag = 'ROYAL SEAL';
          loreReaction = 'Invokes Royal Owner of Titran command wave';
          isCrit = true;
        }
      } else if (fId === 'takame_eudoki') {
        atkCategory = 'blade';
        if (chosenAbility.slot === 'attack') {
          if (!enemyHasSight) actor.smokeActive = true;
          rawDmg = 44 + actor.fighter.stats.offense * 0.38;
          statusTag = actor.smokeActive ? 'SMOKE VEIL' : 'ONE SWORD';
        } else if (chosenAbility.slot === 'charged') {
          rawDmg = 58 + actor.fighter.stats.offense * 0.44;
          statusTag = 'SMOKE SWORDS';
          isCrit = true;
        } else {
          rawDmg = 82 + actor.fighter.stats.offense * 0.56;
          statusTag = 'FINAL SLASH';
          loreReaction = 'Maitre des Montagnes single-blade finisher';
          isCrit = true;
        }
      } else if (fId === 'hazarillo') {
        if (chosenAbility.slot === 'attack') {
          atkCategory = 'physical';
          rawDmg = 42 + actor.fighter.stats.offense * 0.38;
        } else if (chosenAbility.slot === 'charged') {
          atkCategory = 'physical';
          rawDmg = 56 + actor.fighter.stats.offense * 0.46;
          statusTag = 'ARMORED ROLL';
          isCrit = true;
        } else {
          atkCategory = 'poison';
          def.poisonStacks += 1;
          const acidScale =
            def.fighter.id === 'slivetireste' || def.fighter.id === 'titran'
              ? 0.35
              : Math.max(0.45, 1.25 - def.fighter.stats.defense / 100);
          rawDmg = (68 + actor.fighter.stats.offense * 0.48) * acidScale;
          statusTag = def.fighter.id === 'slivetireste' ? 'SUIT BLOCKED ACID' : 'ACID POISON';
          isCrit = true;
        }
      } else if (fId === 'soundwaste') {
        atkCategory = 'acoustic';
        if (chosenAbility.slot === 'attack') {
          rawDmg = 40 + actor.fighter.stats.offense * 0.38;
        } else if (chosenAbility.slot === 'charged') {
          rawDmg = 54 + actor.fighter.stats.offense * 0.44;
          statusTag = 'FOOT THRUST';
          isCrit = true;
        } else {
          rawDmg = 78 + actor.fighter.stats.offense * 0.52;
          statusTag = '100K BPM';
          isCrit = true;
        }
        if (def.fighter.id === 'slivetireste') {
          rawDmg *= 1.22;
          loreReaction = '100,000 BPM shockwaves rattle inside indestructible suit';
        }
      } else if (fId === 'don_claire') {
        atkCategory = 'weapon';
        if (chosenAbility.slot === 'attack') {
          if (!enemyHasSight) actor.blendActive = true;
          rawDmg = 38 + actor.fighter.stats.offense * 0.36;
          statusTag = actor.blendActive ? 'BLEND' : 'SPOTTED';
          if (enemyHasSight) loreReaction = 'Blend spotted by enemy X-Ray / 360° sensors';
        } else if (chosenAbility.slot === 'charged') {
          rawDmg = 50 + actor.fighter.stats.offense * 0.42;
          statusTag = 'BAG LUBEG';
          isCrit = true;
        } else {
          rawDmg = 68 + actor.fighter.stats.offense * 0.5;
          if (def.fighter.id === 'satanstar') {
            rawDmg *= 1.35;
            loreReaction = 'Demonic rounds pierce & wound cosmic devil';
          }
          statusTag = 'MYSTICAL GUNS';
          isCrit = true;
        }
      } else if (fId === 'slivetireste') {
        if (chosenAbility.slot === 'attack') {
          if (def.blendActive || def.smokeActive || def.disguised) {
            def.blendActive = false;
            def.smokeActive = false;
            def.disguised = false;
            def.exposed = true;
            loreReaction = 'X-Ray & Microwaves expose concealment!';
          }
          actor.holoTraps += 1;
          atkCategory = 'energy';
          rawDmg = 34 + actor.fighter.stats.tactics * 0.3;
          statusTag = 'SCANNED';
        } else if (chosenAbility.slot === 'charged') {
          atkCategory = 'energy';
          rawDmg = 46 + actor.fighter.stats.tactics * 0.36;
          actor.holoTraps += 1;
          statusTag = def.fighter.id === 'soundwaste' ? 'SHOCK WHIP' : 'WHIPLASH';
          if (def.fighter.id === 'soundwaste') {
            rawDmg *= 1.25;
            loreReaction = 'Shock Whiplash disrupts mech speakers';
          }
          isCrit = true;
        } else {
          atkCategory = 'physical';
          rawDmg = 66 + actor.fighter.stats.tactics * 0.46;
          actor.holoTraps = 0;
          statusTag = 'HOLO TRAP';
          loreReaction = 'Pre-placed battlefield holo-bombs detonate!';
          isCrit = true;
        }
      } else if (fId === 'fifiare') {
        atkCategory = 'energy';
        if (chosenAbility.slot === 'attack') {
          rawDmg = 48 + actor.fighter.stats.offense * 0.42;
          statusTag = 'HEAT LASH';
          actor.ultCharge = Math.min(100, actor.ultCharge + 4);
        } else if (chosenAbility.slot === 'charged') {
          rawDmg = 60 + actor.fighter.stats.offense * 0.5;
          statusTag = 'FLARE BLAST';
          loreReaction = 'Concentrated fire and heat detonate in a wide blast';
          isCrit = true;
        } else {
          rawDmg = 96 + actor.fighter.stats.offense * 0.7;
          statusTag = 'BLEFIARE';
          loreReaction = 'Blue plasma supernova — enormous energy expended';
          actor.hp = Math.max(1, actor.hp - Math.round(actor.maxHp * 0.06));
          isCrit = true;
        }
      } else if (fId === 'omnix') {
        atkCategory = 'weapon';
        if (chosenAbility.slot === 'attack') {
          rawDmg = 40 + actor.fighter.stats.tactics * 0.36;
          statusTag = 'SYSTEM HACK';
        } else if (chosenAbility.slot === 'charged') {
          rawDmg = 56 + actor.fighter.stats.tactics * 0.4;
          statusTag = 'ROBOT BODIES';
          loreReaction = 'Several robotic bodies attack under one mind';
          isCrit = true;
        } else {
          atkCategory = 'energy';
          rawDmg = 88 + actor.fighter.stats.tactics * 0.5;
          statusTag = 'ASSIMILATION';
          loreReaction = 'Compatible systems are assimilated into one strike';
          isCrit = true;
        }
      } else if (fId === 'framezone') {
        atkCategory = 'physical';
        if (chosenAbility.slot === 'attack') {
          rawDmg = 40 + actor.fighter.stats.offense * 0.4;
          statusTag = 'FTL BARRAGE';
        } else if (chosenAbility.slot === 'charged') {
          atkCategory = 'cosmic';
          def.shieldHp = 0;
          rawDmg = 56 + actor.fighter.stats.offense * 0.46;
          statusTag = 'PHASE STRIKE';
          loreReaction = 'Molecular vibration phases through guards and barriers';
          isCrit = true;
        } else {
          atkCategory = 'cosmic';
          rawDmg = 84 + actor.fighter.stats.offense * 0.62;
          statusTag = 'SPEED FORCE';
          loreReaction = 'Self-generated Speed Force tears through time and space';
          isCrit = true;
        }
      } else {
        // Morphing (Infiltrator — physical & voice copy only)
        atkCategory = 'physical';
        if (chosenAbility.slot === 'attack') {
          rawDmg = 28 + actor.fighter.stats.offense * 0.32;
        } else if (chosenAbility.slot === 'charged') {
          if (!enemyHasSight) actor.disguised = true;
          rawDmg = 38 + actor.fighter.stats.offense * 0.36;
          statusTag = actor.disguised ? 'MIMIC' : 'EXPOSED';
          if (enemyHasSight) loreReaction = 'X-Ray / 360° tracking pierces physical disguise';
          isCrit = true;
        } else {
          rawDmg = 52 + actor.fighter.stats.offense * 0.42;
          statusTag = 'IMPERSONATE';
          loreReaction = 'Form copied without superpowers or durability';
          isCrit = true;
        }
      }

      // --- Defender Canon Mitigation / Reactions ---
      let finalDmg = rawDmg * multDmg;

      const atkSeesAll =
        fId === 'gigamonit' || fId === 'slivetireste' || fId === 'anti_zero' || fId === 'satanstar';
      if (!atkSeesAll && (def.blendActive || def.smokeActive) && rng() < 0.4) {
        finalDmg *= 0.25;
        loreReaction = def.blendActive
          ? `${def.fighter.shortLabel} evades via Blend + Hide and Seek`
          : `${def.fighter.shortLabel} slips inside Indestructible Smoke`;
      }

      if (strikeIsBanish || strikeIsOneHit) {
        // Instant banishment or One-Use Deadly Weapon bypasses standard defense mitigation
      } else if (def.untouchableTurns > 0 && fId !== 'anti_zero' && atkCategory !== 'banish') {
        finalDmg = 0;
        def.untouchableTurns -= 1;
        statusTag = 'UNTOUCHABLE';
        loreReaction = `${def.fighter.shortLabel} is Untouchable from Watch roll`;
      } else if (def.fighter.id === 'titran' && allowCanonHax && fId !== 'anti_zero') {
        def.ultCharge = Math.min(100, def.ultCharge + 14);
        if (atkCategory === 'energy' || atkCategory === 'acoustic' || atkCategory === 'magic') {
          finalDmg *= 0.08;
          statusTag = 'FORCE IMMUNE';
          loreReaction = 'Titran Force Immunity negates attack!';
        } else if (atkCategory === 'poison') {
          finalDmg = 0;
          statusTag = 'INDESTRUCTIBLE';
        } else {
          finalDmg *= 0.24;
          loreReaction = 'Impenetrable solid metal absorbs impact';
        }
      } else if (def.fighter.id === 'allen' && allowAbilities && (atkCategory === 'energy' || atkCategory === 'acoustic')) {
        const absorbed = Math.round(finalDmg * 0.6);
        def.storedEnergy = Math.min(130, def.storedEnergy + absorbed);
        def.ultCharge = Math.min(100, def.ultCharge + 22);
        finalDmg *= 0.4;
        statusTag = 'ABSORBED';
        loreReaction = `Allen absorbs energy (+${absorbed} stored, +22% Ult)`;
      } else if (def.fighter.id === 'syphron' && allowAbilities && fId !== 'anti_zero') {
        if (def.adaptedKinds.has(atkCategory)) {
          finalDmg *= 0.35;
          statusTag = 'ADAPTED';
          loreReaction = `Syphron already adapted to ${atkCategory}!`;
        } else if (finalDmg < def.hp) {
          def.adaptedKinds.add(atkCategory);
        }
      } else if (def.fighter.id === 'hazarillo' && (atkCategory === 'physical' || atkCategory === 'blade' || atkCategory === 'weapon')) {
        def.ultCharge = Math.min(100, def.ultCharge + 16);
        finalDmg *= 0.58;
        if (!loreReaction) loreReaction = 'Near-Impenetrable Skin dampens impact (+16% Ult)';
      } else if (def.fighter.id === 'fifiare' && allowAbilities && (fId === 'satanstar' || fId === 'allen') && atkCategory !== 'banish') {
        def.ultCharge = Math.min(100, def.ultCharge + 20);
        finalDmg *= 0.55;
        statusTag = 'FIRE ABSORBED';
        loreReaction = 'Fifiare takes control of foreign flames and heat';
      } else if (def.fighter.id === 'framezone' && allowAbilities && fId !== 'anti_zero' && fId !== 'gigamonit' && rng() < 0.3) {
        finalDmg *= 0.1;
        statusTag = 'PHASED';
        loreReaction = 'Framezone vibrates through the attack';
      } else if (def.fighter.id === 'satanstar' && atkCategory === 'magic' && allowAbilities) {
        def.ultCharge = Math.min(100, def.ultCharge + 18);
        finalDmg *= 0.35;
        statusTag = 'MAGIC ABSORBED';
      }

      if (!strikeIsBanish && !strikeIsOneHit && def.shieldHp > 0 && finalDmg > 0 && fId !== 'anti_zero') {
        const blocked = Math.min(def.shieldHp, finalDmg);
        def.shieldHp -= blocked;
        finalDmg -= blocked * 0.8;
      }

      if (!strikeIsBanish && !strikeIsOneHit && fId !== 'anti_zero' && atkCategory !== 'banish') {
        const defMit = Math.max(0.45, 1.15 - def.fighter.stats.defense / 185);
        finalDmg *= defMit;
      }

      const appliedDmg = Math.max(finalDmg === 0 ? 0 : 4, Math.round(finalDmg));
      def.hp = Math.max(0, def.hp - appliedDmg);
      if (def.hp <= 0) {
        def.alive = false;
      }

      if (collectLog) {
        recorded.push({
          phaseIndex: phaseIdx,
          attackerSide: actor.side,
          attackerIdx: actor.idx,
          targetIdx: def.idx,
          sigil: actor.fighter.sigil,
          attackerName: actor.fighter.shortLabel,
          targetName: def.fighter.shortLabel,
          abilityId: chosenAbility.id,
          moveLabel: chosenAbility.name,
          abilitySlot: chosenAbility.slot,
          effectKind: chosenAbility.effectKind,
          loreReaction,
          statusTag,
          damagePct: Math.max(0, Math.round((appliedDmg / def.maxHp) * 100)),
          healPct: healAmount > 0 ? Math.max(1, Math.round((healAmount / actor.maxHp) * 100)) : undefined,
          attackerHpAfterPct: Math.round((actor.hp / actor.maxHp) * 100),
          targetHpAfterPct: Math.round((def.hp / def.maxHp) * 100),
          attackerHpVal: actor.hp,
          attackerMaxHp: actor.maxHp,
          targetHpVal: def.hp,
          targetMaxHp: def.maxHp,
          basicStackAfter: actor.basicCombo,
          chargedEvery: actor.fighter.chargedEvery,
          ultChargeAfter: actor.ultCharge,
          targetUltChargeAfter: def.ultCharge,
          isUltimate: chosenAbility.slot === 'ultimate',
          ultCutsceneLine: chosenAbility.slot === 'ultimate' ? chosenAbility.cutsceneLine : undefined,
          isCrit,
        });
      }

      if (statesB.every((s) => !s.alive) || statesA.every((s) => !s.alive)) {
        break;
      }
    }

    const totHpA = statesA.reduce((acc, s) => acc + s.hp, 0);
    const maxTotA = statesA.reduce((acc, s) => acc + s.maxHp, 0);
    const totHpB = statesB.reduce((acc, s) => acc + s.hp, 0);
    const maxTotB = statesB.reduce((acc, s) => acc + s.maxHp, 0);
    const pctA = totHpA / Math.max(1, maxTotA);
    const pctB = totHpB / Math.max(1, maxTotB);
    const ratio = Math.max(8, Math.min(92, Math.round(50 + (pctA - pctB) * 45)));
    roundSnapshots.push(ratio);
  }

  const aliveCountA = statesA.filter((s) => s.alive).length;
  const aliveCountB = statesB.filter((s) => s.alive).length;
  const pctLeftA =
    statesA.reduce((acc, s) => acc + s.hp, 0) / Math.max(1, statesA.reduce((acc, s) => acc + s.maxHp, 0));
  const pctLeftB =
    statesB.reduce((acc, s) => acc + s.hp, 0) / Math.max(1, statesB.reduce((acc, s) => acc + s.maxHp, 0));

  let winnerSide: 'A' | 'B';
  if (aliveCountA > 0 && aliveCountB === 0) winnerSide = 'A';
  else if (aliveCountB > 0 && aliveCountA === 0) winnerSide = 'B';
  else if (Math.abs(pctLeftA - pctLeftB) > 0.02) winnerSide = pctLeftA > pctLeftB ? 'A' : 'B';
  else winnerSide = rng() < 0.5 ? 'A' : 'B';

  if (collectLog && recorded.length > 0) {
    const last = recorded[recorded.length - 1];
    last.phaseIndex = 3;
    if (last.attackerSide !== winnerSide) {
      const winTeam = winnerSide === 'A' ? statesA : statesB;
      const loseTeam = winnerSide === 'A' ? statesB : statesA;
      const atk = winTeam.find((s) => s.alive) || winTeam[0];
      const def = loseTeam[0];
      const ult = atk.fighter.kit[3] || atk.fighter.kit[2];
      recorded.push({
        phaseIndex: 3,
        attackerSide: winnerSide,
        attackerIdx: atk.idx,
        targetIdx: def.idx,
        sigil: atk.fighter.sigil,
        attackerName: atk.fighter.shortLabel,
        targetName: def.fighter.shortLabel,
        abilityId: ult.id,
        moveLabel: ult.name,
        abilitySlot: 'ultimate',
        effectKind: ult.effectKind,
        statusTag: 'FINISHER',
        damagePct: Math.max(18, Math.round((def.hp / def.maxHp) * 100) + 8),
        attackerHpAfterPct: Math.round((atk.hp / atk.maxHp) * 100),
        targetHpAfterPct: 0,
        attackerHpVal: atk.hp,
        attackerMaxHp: atk.maxHp,
        targetHpVal: 0,
        targetMaxHp: def.maxHp,
        basicStackAfter: 0,
        chargedEvery: atk.fighter.chargedEvery,
        ultChargeAfter: 0,
        isUltimate: true,
        ultCutsceneLine: ult.cutsceneLine,
        isCrit: true,
      });
    } else {
      last.targetHpAfterPct = 0;
      last.targetHpVal = 0;
      last.isCrit = true;
    }
  }

  // Keep up to 18 frames, preserving all Ultimate cutscenes & final blow
  let finalEvents = recorded;
  if (collectLog && recorded.length > 18) {
    const mustKeep = new Set<number>([0, recorded.length - 1]);
    recorded.forEach((ev, idx) => {
      if (ev.isUltimate || ev.abilitySlot === 'charged') mustKeep.add(idx);
    });
    const indices = Array.from(mustKeep).sort((a, b) => a - b);
    while (indices.length > 18) {
      // Drop non-ultimate intermediate frames first
      const dropPos = indices.findIndex((idx) => idx > 0 && idx < recorded.length - 1 && !recorded[idx].isUltimate);
      if (dropPos === -1) break;
      indices.splice(dropPos, 1);
    }
    finalEvents = indices.map((i) => recorded[i]);
  }
  if (collectLog) {
    finalEvents.forEach((ev, idx) => {
      ev.phaseIndex = Math.min(3, Math.floor((idx / Math.max(1, finalEvents.length)) * 4));
      if (idx === finalEvents.length - 1) ev.phaseIndex = 3;
    });
  }

  const q1 = roundSnapshots[0] ?? 50;
  const q2 = roundSnapshots[Math.min(1, roundSnapshots.length - 1)] ?? q1;
  const q3 = roundSnapshots[Math.min(2, roundSnapshots.length - 1)] ?? q2;
  const q4 = winnerSide === 'A' ? Math.max(76, q3 + 18) : Math.min(24, q3 - 18);

  return {
    winnerSide,
    events: finalEvents,
    quarterRatios: [50, q1, q2, q3, q4],
    royalOverride: false,
    banishedVictory,
    oneHitVictory,
  };
}

export function analyzeMatchup(
  rawA: Combatant,
  rawB: Combatant,
  stanceA: CombatStance = 'balanced',
  stanceB: CombatStance = 'balanced',
  mutators: BattleMutators = DEFAULT_MUTATORS
): MatchupAnalysis {
  return analyzeTeamMatchup([rawA], [rawB], stanceA, stanceB, mutators);
}

export function analyzeTeamMatchup(
  rawTeamA: Combatant[],
  rawTeamB: Combatant[],
  stanceA: CombatStance = 'balanced',
  stanceB: CombatStance = 'balanced',
  mutators: BattleMutators = DEFAULT_MUTATORS
): MatchupAnalysis {
  const isSingle = rawTeamA.length === 1 && rawTeamB.length === 1;
  const teamA = rawTeamA.map((m) => applyStanceAndMutators(m, stanceA, mutators));
  const teamB = rawTeamB.map((m) => applyStanceAndMutators(m, stanceB, mutators));
  const synA = computeTeamSynergy(rawTeamA);
  const synB = computeTeamSynergy(rawTeamB);

  let loreConnection: LoreConnection | null = null;
  let specialVerdict: string | null = null;
  const interactions: MatchupInteraction[] = [];
  let decisiveFactor = '';

  // Run 72 fast deterministic simulations using the REAL Ability-Driven Combat Engine!
  const seedKey = `${teamA.map((x) => x.id).join(',')}_${stanceA}__${teamB.map((x) => x.id).join(',')}_${stanceB}__${JSON.stringify(mutators)}`;
  const seededRng = createSeededRng(seedKey);
  const trials = 72;
  let winsA = 0;
  for (let t = 0; t < trials; t++) {
    const out = runAbilityCombatSimulation(teamA, teamB, null, mutators, seededRng, false);
    if (out.winnerSide === 'A') winsA += 1;
  }
  let probA = Math.round((winsA / trials) * 100);
  if (mutators.equalized) {
    probA = Math.max(35, Math.min(65, probA));
  } else {
    probA = Math.max(1, Math.min(99, probA));
  }

  if (mutators.balanced) {
    probA = Math.max(10, Math.min(90, probA));
    const lead = (side: Combatant[]) => side[0];
    const a0 = lead(teamA);
    const b0 = lead(teamB);
    const gap = Math.abs(probA - 50);
    return {
      loreConnection: {
        title: 'Balanced Fight Rules',
        body: BALANCED_RULES.join(' '),
      },
      interactions: isSingle
        ? [
            {
              title: `${a0.role.toUpperCase()} vs ${b0.role.toUpperCase()}`,
              body: `${a0.shortLabel} (${a0.stats.offense} OFF / ${a0.stats.defense} DEF / ${a0.stats.tactics} TAC / ${a0.stats.hax} SPC / ${a0.stats.mobility} MOB) meets ${b0.shortLabel} (${b0.stats.offense} / ${b0.stats.defense} / ${b0.stats.tactics} / ${b0.stats.hax} / ${b0.stats.mobility}).`,
            },
            {
              title: `${a0.kit[2].name} vs ${b0.kit[2].name}`,
              body: `Both charged attacks hit with identical power, so the effect type (${a0.kit[2].effectKind} vs ${b0.kit[2].effectKind}) and role stats decide the exchange.`,
            },
          ]
        : [
            {
              title: `${rawTeamA.length}v${rawTeamB.length} Balanced Squad Clash`,
              body: 'Each fighter has the same HP and stat budget, so squad roles and ability types decide the fight.',
            },
          ],
      probA,
      specialVerdict: null,
      decisiveFactor:
        gap <= 6
          ? 'Evenly matched under balanced rules. Role stats, crits and dodges decide the result.'
          : `${probA > 50 ? a0.shortLabel : b0.shortLabel}'s role stats and ability types have the edge in this balanced matchup (${Math.max(probA, 100 - probA)}%).`,
      synergyLabelA: 'Balanced Squad',
      synergyLabelB: 'Balanced Squad',
    };
  }

  if (isSingle) {
    const fA = rawTeamA[0];
    const fB = rawTeamB[0];
    const pairKey = [fA.id, fB.id].sort().join('::');

    if (fA.id === fB.id) {
      loreConnection = {
        title: 'Paradox Mirror Clash',
        body: `${fA.name} faces an identical duplicate sharing the exact same ${fA.role.toUpperCase()} role, ${fA.maxHp} HP pool, and 4-move canon kit.`,
      };
      interactions.push({
        title: 'Symmetric Kit Collision',
        body: `Both sides deploy ${fA.kit.map((k) => k.name).join(', ')}—making stance choice and live rolls decisive.`,
      });
      decisiveFactor = 'Identical canon kits and HP pools split evenly before stance tuning.';
    } else if (pairKey === 'alkefor::titran') {
      loreConnection = {
        title: 'Owner & Celestial Guardian',
        body: 'Titran was built in the future by Fachzent and is owned exclusively by Alkefor. It accepts orders only from Alkefor.',
      };
      interactions.push({
        title: 'Absolute Loyalty Override',
        body: "Though Titran holds Anti-Manipulation against all external beings, it obeys its exclusive owner Alkefor unconditionally.",
      });
      if (!mutators.noHax && !mutators.equalized) {
        probA = fA.id === 'alkefor' ? 99 : 1;
        specialVerdict = 'Royal Command Override — Alkefor';
      }
      decisiveFactor =
        'Titran obeys solely Alkefor and stands down under Royal Owner protocol.';
    } else if (pairKey === 'allen::satanstar') {
      loreConnection = {
        title: "Canon Blood Feud // Zach's Precedent",
        body: "Satanstar murdered Allen's human mother. Allen's father Zach banished Satanstar because Energy Absorption threatened his vast energy.",
      };
      interactions.push({
        title: 'Broad Energy Absorption vs Hellfire',
        body: "Allen absorbs Satanstar's Hellfire into Energy Storage for Explosive Energy Detonation, extending his survival.",
      });
      interactions.push({
        title: 'Infinite Loop & Soul Manipulation',
        body: 'Satanstar uses Reality, Soul, and Dimensional Manipulation plus Infinite Loop to overwhelm conventional protectors.',
      });
    } else if (pairKey === 'allen::titran') {
      loreConnection = {
        title: 'Ancestral Lineage // 9 Generations',
        body: "Titran was built in the future by Fachzent—Allen's descendant nine generations removed—standing 2,000 feet tall.",
      };
      interactions.push({
        title: 'Force Immunity vs Energy Projection',
        body: "Titran is immune to energy, magnetic, and telekinetic forces, blocking Allen's thermal beams and energy blasts.",
      });
      interactions.push({
        title: '450 HP Metal Hull & Effortless Banishment',
        body: "Allen cannot breach Titran's impenetrable metal frame before Territorial Banishment ends the clash.",
      });
    } else if (pairKey === 'don_claire::satanstar') {
      loreConnection = {
        title: 'Escaped Hell Pact',
        body: "An escaped devil granted Don Claire his Two Mystical Guns and Bag Lubeg, giving him demon-wounding rounds.",
      };
      interactions.push({
        title: 'Two Mystical Guns vs Cosmic Devil',
        body: "Don Claire's non-phaseable rounds wound demons and fire from Blend + Hide and Seek, though Satanstar's 320 HP & Cosmic Freedom kit outscales him.",
      });
    } else if (pairKey === 'gingson::syphron') {
      loreConnection = {
        title: 'One-Hit Deadly Weapon vs Non-Instantaneous Adaptation',
        body: 'Syphron adapts only if he survives the first hit; Gingson rolls 1,000/sec for single-use Deadly Weapons that kill in one hit.',
      };
      interactions.push({
        title: 'Direct Kit Counter',
        body: "Landing a One-Use Deadly Weapon bypasses Syphron's Repair Suit & Regeneration before adaptation locks in.",
      });
    } else if (pairKey === 'hazarillo::slivetireste') {
      loreConnection = {
        title: 'Acid-Immune Costume vs Toxic Tank',
        body: "Slivetireste's costume blocks acid contact while Hazarillo's 260 HP and Near-Impenetrable Skin absorb Holo-Map bombs.",
      };
      interactions.push({
        title: 'Costume Immunity vs Tank Durability',
        body: "Slivetireste relies on Tri-Mode Whiplash shocks to chip through Hazarillo's massive physical durability.",
      });
    } else if (pairKey === 'don_claire::slivetireste') {
      loreConnection = {
        title: 'High-IQ Ranged Duel',
        body: 'X-Ray Helmet and Microwave Danger Sense square off against Blend + Hide and Seek and Bag Lubeg summoning.',
      };
      interactions.push({
        title: 'Sensor Reveal vs Tibetan Superhuman Speed',
        body: 'Slivetireste spots Blend via X-Ray & microwaves, yet Don Claire out-damages unpowered tech in gunfights.',
      });
    } else if (fA.id === 'anti_zero' || fB.id === 'anti_zero') {
      const other = fA.id === 'anti_zero' ? fB : fA;
      loreConnection = {
        title: 'Existence Anomaly vs Rule-Bound Reality',
        body: `Anti-Zero (${fA.id === 'anti_zero' ? fA.maxHp : fB.maxHp} HP) violates physics, chemistry, biology, logic, and plot rules against ${other.name}.`,
      };
      interactions.push({
        title: 'Total Physics & Logic Bypass',
        body: `Normal armor, shields, and HP limits do not bind Anti-Zero, though he lacks omniscience.`,
      });
    } else {
      interactions.push({
        title: `${fA.role.toUpperCase()} (${fA.maxHp} HP) vs ${fB.role.toUpperCase()} (${fB.maxHp} HP)`,
        body: `${fA.shortLabel} (${fA.roleNote}) clashes against ${fB.shortLabel} (${fB.roleNote}).`,
      });
    }
  } else {
    loreConnection = {
      title: `${rawTeamA.length}v${rawTeamB.length} Role & Kit Skirmish`,
      body: `Alpha (${synA.note}) meets Bravo (${synB.note}). Live abilities, roles, and HP pools govern every clash.`,
    };
    interactions.push({
      title: 'Squad Formation Synergy',
      body: `Alpha (${synA.label}) vs Bravo (${synB.label}) across multi-target ability exchanges.`,
    });
  }

  if (interactions.length < 2) {
    const leadA = rawTeamA[0];
    const leadB = rawTeamB[0];
    interactions.push({
      title: `${leadA.kit[2].name} vs ${leadB.kit[1].name}`,
      body: `${leadA.shortLabel}'s ${leadA.role.toUpperCase()} kit contests ${leadB.shortLabel}'s ${leadB.role.toUpperCase()} defenses and documented canon limit.`,
    });
  }

  if (!decisiveFactor) {
    if (specialVerdict) {
      decisiveFactor = 'Royal Command protocol overrides conventional combat exchanges.';
    } else if (Math.abs(probA - 50) <= 6) {
      decisiveFactor = 'Evenly matched ability kits and HP pools — arena terrain and live rolls decide.';
    } else if (probA > 50) {
      decisiveFactor = `${teamA[0].shortLabel}'s ${teamA[0].role.toUpperCase()} kit and ${teamA[0].maxHp} HP give a lore-accurate ${probA}% projected win rate.`;
    } else {
      decisiveFactor = `${teamB[0].shortLabel}'s ${teamB[0].role.toUpperCase()} kit and ${teamB[0].maxHp} HP give a lore-accurate ${100 - probA}% projected win rate.`;
    }
  }

  return {
    loreConnection,
    interactions,
    probA,
    specialVerdict,
    decisiveFactor,
    synergyLabelA: synA.label,
    synergyLabelB: synB.label,
  };
}

export function simulateBattle(
  rawA: Combatant,
  rawB: Combatant,
  options: {
    stanceA?: CombatStance;
    stanceB?: CombatStance;
    forcedArenaName?: string | null;
    mutators?: BattleMutators;
  } = {}
): BattleSimulationResult {
  return simulateTeamBattle([rawA], [rawB], '1v1', options);
}

export function simulateTeamBattle(
  rawTeamA: Combatant[],
  rawTeamB: Combatant[],
  mode: MatchMode = '1v1',
  options: {
    stanceA?: CombatStance;
    stanceB?: CombatStance;
    forcedArenaName?: string | null;
    mutators?: BattleMutators;
  } = {}
): BattleSimulationResult {
  const stanceA = options.stanceA || 'balanced';
  const stanceB = options.stanceB || 'balanced';
  const mutators = options.mutators || DEFAULT_MUTATORS;

  const teamA = rawTeamA.map((m) => applyStanceAndMutators(m, stanceA, mutators));
  const teamB = rawTeamB.map((m) => applyStanceAndMutators(m, stanceB, mutators));

  const aggA = aggregateTeamCombatant(rawTeamA, 'Squad Alpha', mutators, stanceA);
  const aggB = aggregateTeamCombatant(rawTeamB, 'Squad Bravo', mutators, stanceB);

  const analysis = analyzeTeamMatchup(rawTeamA, rawTeamB, stanceA, stanceB, mutators);

  const chosenArena =
    (options.forcedArenaName &&
      ARENA_CONDITIONS.find((c) => c.name === options.forcedArenaName)) ||
    ARENA_CONDITIONS[Math.floor(Math.random() * ARENA_CONDITIONS.length)];

  // Execute the REAL Ability-Driven Lore Battle!
  const outcome = runAbilityCombatSimulation(teamA, teamB, chosenArena, mutators, Math.random, true);
  const winnerSide = outcome.winnerSide;
  const winner = winnerSide === 'A' ? aggA : aggB;
  const loser = winnerSide === 'A' ? aggB : aggA;

  const effectiveProbA = mutators.balanced
    ? analysis.probA
    : Math.max(1, Math.min(99, chosenArena.applyProbShift(aggA, aggB, analysis.probA)));
  const finalProbA = outcome.royalOverride
    ? winnerSide === 'A'
      ? 99
      : 1
    : effectiveProbA;

  // Meaningful d100 display roll consistent with live resolution
  const decisiveRoll =
    winnerSide === 'A'
      ? Math.max(1, Math.min(finalProbA, Math.floor(Math.random() * finalProbA) + 1))
      : Math.min(100, Math.max(finalProbA + 1, finalProbA + Math.floor(Math.random() * Math.max(1, 100 - finalProbA)) + 1));

  const events = outcome.events;
  const momentum = outcome.quarterRatios;

  const isUpset =
    (winnerSide === 'A' ? finalProbA : 100 - finalProbA) < (mutators.balanced ? 40 : 50) &&
    !analysis.specialVerdict?.includes('Royal Command');

  const archetype = mutators.balanced
    ? mutators.suddenDeath
      ? 'Balanced Sudden Death'
      : isUpset
        ? 'Balanced Upset'
        : 'Balanced Clash'
    : mutators.suddenDeath
    ? 'Sudden Death Blitz'
    : outcome.banishedVictory
      ? 'Territorial Banishment'
      : outcome.oneHitVictory
        ? 'One-Hit Deadly Weapon'
        : isUpset
          ? 'Upset Breakthrough'
          : finalProbA >= 90 || finalProbA <= 10
            ? 'Lore Supremacy'
            : 'Ability Clash';

  const openerEv = events[0];
  const midEv = events[Math.floor(events.length * 0.45)] || openerEv;
  const turnEv = events[Math.floor(events.length * 0.72)] || midEv;
  const finEv = events[events.length - 1] || turnEv;

  const phases: BattlePhase[] = [
    {
      num: '01',
      title: `Opening Exchange (${chosenArena.name})`,
      lead: momentum[1] >= 50 ? 'A' : 'B',
      body: openerEv
        ? `${openerEv.attackerName} opens with ${openerEv.moveLabel} against ${openerEv.targetName} (-${openerEv.damagePct}% HP${openerEv.loreReaction ? ` · ${openerEv.loreReaction}` : ''}).`
        : `${aggA.shortLabel} and ${aggB.shortLabel} engage across ${chosenArena.name}.`,
    },
    {
      num: '02',
      title: 'Role & Ability Escalation',
      lead: momentum[2] >= momentum[1] ? 'A' : 'B',
      body: midEv
        ? `${midEv.attackerName} activates ${midEv.moveLabel} vs ${midEv.targetName} (${midEv.healPct ? `+${midEv.healPct}% Heal, ` : ''}-${midEv.damagePct}% HP${midEv.loreReaction ? ` · ${midEv.loreReaction}` : ''}).`
        : `Both sides deploy mid-battle kit abilities.`,
    },
    {
      num: '03',
      title: 'Canon Counter & Turning Point',
      lead: momentum[3] >= momentum[2] ? 'A' : 'B',
      body: turnEv
        ? `${turnEv.attackerName} presses with ${turnEv.moveLabel} (${turnEv.loreReaction || `${turnEv.targetName} dropped to ${turnEv.targetHpAfterPct ?? 0}% HP`}).`
        : `${analysis.interactions[0]?.title || 'Momentum Swing'} shifts control.`,
    },
    {
      num: '04',
      title: 'Decisive Climax',
      lead: winnerSide,
      body: analysis.specialVerdict
        ? `${analysis.specialVerdict}! ${finEv?.moveLabel || 'Royal Owner of Titran'} ends the match immediately.`
        : `${winner.name} finishes ${loser.name} via ${finEv?.moveLabel || winner.kit[3]?.name || winner.tags[0]} (${archetype})${finEv?.loreReaction ? ` — ${finEv.loreReaction}` : ''}.`,
    },
  ];

  return {
    mode,
    teamA,
    teamB,
    analysis,
    winnerSide,
    winner,
    loser,
    phases,
    momentum,
    events,
    rng: {
      arenaCondition: chosenArena.name,
      arenaEffect: mutators.balanced
        ? 'Balanced Fight: arena effects are cosmetic only.'
        : chosenArena.effect,
      baseProbA: analysis.probA,
      effectiveProbA,
      finalProbA,
      decisiveRoll,
      archetype,
    },
    stanceA,
    stanceB,
    mutators,
  };
}

export function simulateSeries(
  rawTeamA: Combatant[],
  rawTeamB: Combatant[],
  mode: MatchMode,
  format: SeriesFormat,
  options: {
    stanceA?: CombatStance;
    stanceB?: CombatStance;
    forcedArenaName?: string | null;
    mutators?: BattleMutators;
  } = {}
): SeriesSimulationResult {
  const neededWins = format === 'bo5' ? 3 : format === 'bo3' ? 2 : 1;
  const rounds: BattleSimulationResult[] = [];
  let winsA = 0;
  let winsB = 0;

  while (winsA < neededWins && winsB < neededWins && rounds.length < 5) {
    const res = simulateTeamBattle(rawTeamA, rawTeamB, mode, options);
    rounds.push(res);
    if (res.winnerSide === 'A') winsA += 1;
    else winsB += 1;
  }

  const last = rounds[rounds.length - 1];
  const seriesWinnerSide: 'A' | 'B' = winsA >= winsB ? 'A' : 'B';

  return {
    format,
    rounds,
    winsA,
    winsB,
    seriesWinnerSide,
    seriesWinner:
      seriesWinnerSide === 'A'
        ? last.teamA.length > 1
          ? aggregateTeamCombatant(rawTeamA, 'Squad Alpha', options.mutators, options.stanceA)
          : last.teamA[0]
        : last.teamB.length > 1
          ? aggregateTeamCombatant(rawTeamB, 'Squad Bravo', options.mutators, options.stanceB)
          : last.teamB[0],
    seriesLoser:
      seriesWinnerSide === 'A'
        ? last.teamB.length > 1
          ? aggregateTeamCombatant(rawTeamB, 'Squad Bravo', options.mutators, options.stanceB)
          : last.teamB[0]
        : last.teamA.length > 1
          ? aggregateTeamCombatant(rawTeamA, 'Squad Alpha', options.mutators, options.stanceA)
          : last.teamA[0],
  };
}

export function runMonteCarloSimulation(
  teamA: Combatant[],
  teamB: Combatant[],
  runs: number,
  mode: MatchMode = '1v1',
  options: {
    stanceA?: CombatStance;
    stanceB?: CombatStance;
    forcedArenaName?: string | null;
    mutators?: BattleMutators;
  } = {}
): MonteCarloSummary {
  let winsA = 0;
  let winsB = 0;
  let upsets = 0;
  let rollSum = 0;
  const archetypeCounts: Record<string, number> = {};
  const arenaStats: Record<string, { count: number; winsA: number }> = {};

  for (let i = 0; i < runs; i++) {
    const r = simulateTeamBattle(teamA, teamB, mode, options);
    if (r.winnerSide === 'A') winsA += 1;
    else winsB += 1;
    const winProb = r.winnerSide === 'A' ? r.rng.finalProbA : 100 - r.rng.finalProbA;
    if (winProb < (r.mutators.balanced ? 40 : 50) && !r.analysis.specialVerdict) upsets += 1;
    rollSum += r.rng.decisiveRoll;
    archetypeCounts[r.rng.archetype] = (archetypeCounts[r.rng.archetype] || 0) + 1;
    const aStat = arenaStats[r.rng.arenaCondition] || { count: 0, winsA: 0 };
    aStat.count += 1;
    if (r.winnerSide === 'A') aStat.winsA += 1;
    arenaStats[r.rng.arenaCondition] = aStat;
  }

  const topArchetype =
    Object.entries(archetypeCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Ability Clash';

  const arenaBreakdown = Object.entries(arenaStats)
    .map(([name, val]) => ({
      name,
      count: val.count,
      aWinRate: Math.round((val.winsA / val.count) * 100),
    }))
    .sort((a, b) => b.count - a.count);

  return {
    runs,
    winsA,
    winsB,
    upsets,
    avgRoll: Math.round((rollSum / Math.max(1, runs)) * 10) / 10,
    topArchetype,
    arenaBreakdown,
  };
}

let audioCtx: AudioContext | null = null;
function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playWheelTick(enabled: boolean): void {
  if (!enabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(190, ctx.currentTime + 0.045);
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.055);
  } catch {
    // Ignore audio blocks
  }
}

export function playResolveChime(enabled: boolean): void {
  if (!enabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const notes = [392, 493.88, 587.33];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t0 = ctx.currentTime + idx * 0.075;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.07, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.26);
    });
  } catch {
    // Ignore audio blocks
  }
}
