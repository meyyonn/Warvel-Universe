import type {
  BalanceMode,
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
  SigilType,
} from '../types/warvel';
import { type DummyProfilePreset, createTrainingDummy, getCombatantForMode } from '../data/warvelData';

export interface ArenaCondition {
  name: string;
  effect: string;
  applyProbShift: (a: Combatant, b: Combatant, baseProbA: number) => number;
}

export const DEFAULT_MUTATORS: BattleMutators = {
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
  stance: CombatStance = 'balanced',
  balanceMode: BalanceMode = 'lore'
): Combatant {
  const transformed = team.map((m) =>
    applyStanceAndMutators(getCombatantForMode(m, balanceMode), stance, mutators)
  );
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
      'Zero-cover debris belt amplifies Conqueror’s Impact shockwaves, flight speed, long-range beams, and Fifiare’s oxygenless flames.',
    applyProbShift: (a, b, prob) => {
      let shift = 0;
      if (teamHasId(a, 'gigamonit')) shift += 4;
      if (teamHasId(b, 'gigamonit')) shift -= 4;
      if (teamHasId(a, 'allen') || teamHasId(a, 'fifiare')) shift += 3;
      if (teamHasId(b, 'allen') || teamHasId(b, 'fifiare')) shift -= 3;
      return prob + shift + Math.round((a.stats.mobility - b.stats.mobility) * 0.14);
    },
  },
  {
    name: 'Smokefall Ruins',
    effect:
      'Dense industrial haze rewards Blend + Hide and Seek, Indestructible Smoke, opponent mimicry, and Holo-Mapping.',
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
      'Hellfire currents fuel Fifiare’s Heat Absorption, Satanstar’s Hell Summoning, Allen’s thermal absorption, and Syphron’s heat adaptation.',
    applyProbShift: (a, b, prob) => {
      let shift = 0;
      if (teamHasId(a, 'fifiare')) shift += 5;
      if (teamHasId(b, 'fifiare')) shift -= 5;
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

type AttackCategory =
  | 'physical'
  | 'energy'
  | 'fire'
  | 'blade'
  | 'poison'
  | 'acoustic'
  | 'cosmic'
  | 'magic'
  | 'banish'
  | 'weapon';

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
  airborneEvade: boolean;
  invisibleTurns: number;
  painResistTurns: number;
  immortalUsed: boolean;
  blefiareTurns: number;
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
  copiedTargetId?: string;
  copiedSigil?: SigilType;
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
    airborneEvade: false,
    invisibleTurns: 0,
    painResistTurns: 0,
    immortalUsed: false,
    blefiareTurns: 0,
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

function runAbilityCombatSimulation(
  teamA: Combatant[],
  teamB: Combatant[],
  arena: ArenaCondition | null,
  mutators: BattleMutators,
  rng: () => number,
  collectLog: boolean,
  balanceMode: BalanceMode = 'lore'
): CombatOutcomeRaw {
  const statesA = teamA.map((m, i) => makeFighterState('A', i, m));
  const statesB = teamB.map((m, i) => makeFighterState('B', i, m));
  const all = [...statesA, ...statesB];
  const recorded: FightKeyframeEvent[] = [];

  const isBalancedMode = balanceMode === 'balanced';
  const allowCanonHax = !isBalancedMode && !mutators.noHax && !mutators.equalized;
  const allowKitEffects = true;
  const isSingle = teamA.length === 1 && teamB.length === 1;

  // Royal Command Override: Titran accepts orders solely from Alkefor (Lore Canon only)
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
    if (n.includes('Galgala') && (s.fighter.id === 'gigamonit' || s.fighter.id === 'allen' || s.fighter.id === 'fifiare'))
      return 1.1;
    if (
      n.includes('Smokefall') &&
      ['takame_eudoki', 'don_claire', 'slivetireste', 'morphing'].includes(s.fighter.id)
    )
      return 1.12;
    if (n.includes('Rift') && s.fighter.category === 'cosmic') return 1.1;
    if (n.includes('Chessboard') && (s.fighter.id === 'alkefor' || s.fighter.id === 'morphing')) return 1.1;
    if (n.includes('Infernal') && ['fifiare', 'satanstar', 'allen', 'syphron'].includes(s.fighter.id)) return 1.12;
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
        (mutators.suddenDeath ? 1.55 : 1) *
        arenaBonus(actor) *
        actor.powerUpBoost;

      // Infinite Loop / Temporal Snare check
      if (actor.infiniteLooped && (allowCanonHax || isBalancedMode)) {
        if (isBalancedMode) {
          actor.infiniteLooped = false;
          const sEnemy = enemies[0];
          const snareTick = Math.round(14 * (mutators.suddenDeath ? 1.25 : 1));
          actor.hp = Math.max(1, actor.hp - snareTick);
          if (collectLog) {
            recorded.push({
              phaseIndex: phaseIdx,
              attackerSide: sEnemy.side,
              attackerIdx: sEnemy.idx,
              targetIdx: actor.idx,
              sigil: sEnemy.fighter.sigil,
              attackerName: sEnemy.fighter.shortLabel,
              targetName: actor.fighter.shortLabel,
              abilityId: 'sat_ult_bal',
              moveLabel: 'Temporal Snare Echo',
              abilitySlot: 'ultimate',
              effectKind: 'control',
              statusTag: 'SNARE ECHO',
              loreReaction: `${actor.fighter.shortLabel} takes calibrated temporal echo`,
              damagePct: Math.max(3, Math.round((snareTick / actor.maxHp) * 100)),
              attackerHpAfterPct: Math.round((sEnemy.hp / sEnemy.maxHp) * 100),
              targetHpAfterPct: Math.round((actor.hp / actor.maxHp) * 100),
              attackerHpVal: sEnemy.hp,
              attackerMaxHp: sEnemy.maxHp,
              targetHpVal: actor.hp,
              targetMaxHp: actor.maxHp,
              basicStackAfter: sEnemy.basicCombo,
              chargedEvery: sEnemy.fighter.chargedEvery,
              ultChargeAfter: sEnemy.ultCharge,
              isCrit: false,
            });
          }
        } else if (actor.fighter.id === 'anti_zero') {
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
        if (isBalancedMode) {
          const dotBase = actor.fighter.id === 'slivetireste' ? 5 : 10;
          actor.hp = Math.max(1, actor.hp - dotBase);
          actor.poisonStacks = Math.max(0, actor.poisonStacks - 1);
        } else {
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
      const isUltimateReady = actor.ultCharge >= actor.fighter.ultMaxCharge;
      const isChargedReady = !isUltimateReady && actor.basicCombo >= actor.fighter.chargedEvery;
      const chosenAbility: KitAbility = isUltimateReady
        ? ultAbility
        : isChargedReady
          ? chargedAbility
          : attackAbility;

      let atkCategory: AttackCategory = 'physical';
      let rawDmg = 0;
      let healAmount = 0;
      let statusTag: string | undefined;
      let loreReaction: string | undefined;
      let isCrit = false;
      let strikeIsOneHit = false;
      let strikeIsBanish = false;
      let copiedSigil: SigilType | undefined;
      let isBlefiare = false;
      let rngOutcome: string | undefined;
      let moveLabelOverride: string | undefined;
      let abilityIdOverride: string | undefined;

      const fId = actor.fighter.id;
      const enemyHasSight = actor.side === 'A' ? has360OrXrayB : has360OrXrayA;

      const getMimicCategory = (targetId: string): AttackCategory => {
        if (targetId === 'fifiare') return 'fire';
        if (targetId === 'allen') return 'energy';
        if (targetId === 'soundwaste') return 'acoustic';
        if (targetId === 'takame_eudoki' || targetId === 'syphron') return 'blade';
        if (targetId === 'don_claire' || targetId === 'gingson') return 'weapon';
        if (targetId === 'alkefor') return 'magic';
        if (targetId === 'satanstar' || targetId === 'anti_zero') return 'cosmic';
        if (targetId === 'hazarillo') return 'poison';
        return 'physical';
      };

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

      // Gingson Multi-Outcome RNG Watch & Coin Helper
      const rollGingsonWatch = (balanced: boolean) => {
        const w = rng();
        if (w < 0.14) {
          if (balanced) {
            actor.shieldHp = Math.min(60, actor.shieldHp + 28);
            rngOutcome = 'Watch: Shield Field (+28)';
          } else {
            actor.untouchableTurns = 1;
            actor.shieldHp += 40;
            rngOutcome = 'Watch: Untouchable';
          }
          statusTag = 'UNTOUCHABLE';
        } else if (w < 0.28) {
          actor.invisibleTurns = 1;
          rngOutcome = 'Watch: Invisibility';
          statusTag = 'INVISIBLE';
        } else if (w < 0.44) {
          const watchHeal = Math.round(actor.maxHp * (balanced ? 0.08 : 0.12));
          actor.hp = Math.min(actor.maxHp, actor.hp + watchHeal);
          healAmount += watchHeal;
          rngOutcome = `Watch: Regen (+${watchHeal} HP)`;
          statusTag = 'WATCH REGEN';
        } else if (w < 0.62) {
          actor.powerUpBoost = Math.min(balanced ? 1.24 : 1.5, actor.powerUpBoost + (balanced ? 0.09 : 0.16));
          rngOutcome = 'Watch: Power-Up';
          statusTag = 'POWER-UP';
        } else if (w < 0.76) {
          actor.painResistTurns = 1;
          rngOutcome = 'Watch: Pain Resistance';
          statusTag = 'PAIN RESIST';
        } else if (w < 0.89) {
          actor.shieldHp = Math.min(balanced ? 60 : 120, actor.shieldHp + (balanced ? 26 : 55));
          rngOutcome = 'Watch: Protection Field';
          statusTag = 'WATCH SHIELD';
        } else {
          actor.poisonStacks = 0;
          actor.infiniteLooped = false;
          actor.ultCharge = Math.min(100, actor.ultCharge + (balanced ? 12 : 20));
          rngOutcome = 'Watch: Curse & Disease Cure';
          statusTag = 'CURSE CURE';
        }
      };

      const rollGingsonCoin = (baseVal: number, balanced: boolean) => {
        const c = rng();
        if (c < 0.18) {
          atkCategory = 'fire';
          rngOutcome = `${rngOutcome ? `${rngOutcome} + ` : ''}Burn Coin`;
          return baseVal * (balanced ? 1.07 : 1.22);
        }
        if (c < 0.36) {
          atkCategory = 'energy';
          rngOutcome = `${rngOutcome ? `${rngOutcome} + ` : ''}Spark Jolt Coin`;
          return baseVal * (balanced ? 1.04 : 1.15);
        }
        if (c < 0.52) {
          atkCategory = 'weapon';
          armorBypassRatio = Math.max(armorBypassRatio, balanced ? 0.25 : 0.5);
          rngOutcome = `${rngOutcome ? `${rngOutcome} + ` : ''}Pierce Coin`;
          return baseVal * (balanced ? 1.05 : 1.18);
        }
        if (c < 0.68) {
          const cHeal = Math.round(actor.maxHp * (balanced ? 0.05 : 0.08));
          actor.hp = Math.min(actor.maxHp, actor.hp + cHeal);
          healAmount += cHeal;
          rngOutcome = `${rngOutcome ? `${rngOutcome} + ` : ''}Vitality Coin`;
          return baseVal * 0.96;
        }
        if (c < 0.86) {
          isCrit = true;
          rngOutcome = `${rngOutcome ? `${rngOutcome} + ` : ''}Jackpot Coin!`;
          return baseVal * (balanced ? 1.14 : 1.52);
        }
        rngOutcome = `${rngOutcome ? `${rngOutcome} + ` : ''}Dud Coin`;
        return baseVal * (balanced ? 0.9 : 0.72);
      };

      const pickDeadlyWeaponName = () => {
        const weapons = ['One-Use Katana', 'One-Use Scythe', 'One-Use Sniper Rifle', 'One-Use Glock', 'One-Use Spear'];
        return weapons[Math.floor(rng() * weapons.length) % weapons.length];
      };

      // Per-Character Ability & Mode Execution
      let armorBypassRatio = 0;
      let nonPhaseable = false;
      const swingFactor = mutators.highVolatility ? 0.64 + rng() * 0.88 : 0.93 + rng() * 0.14;

      if (isBalancedMode) {
        const statDrive =
          actor.fighter.stats.offense * 0.34 +
          actor.fighter.stats.tactics * 0.08 +
          actor.fighter.stats.hax * 0.06;
        const baseBalanced = (20 + statDrive) * chosenAbility.powerRatio * swingFactor;

        if (fId === 'anti_zero') {
          atkCategory = 'cosmic';
          armorBypassRatio = chosenAbility.slot === 'ultimate' ? 0.4 : 0.25;
          rawDmg = baseBalanced;
          statusTag = chosenAbility.slot === 'ultimate' ? 'ZERO COLLAPSE' : '25% PIERCE';
          loreReaction = 'Calibrated anomaly penetrates armor fairly';
          isCrit = chosenAbility.slot !== 'attack';
        } else if (fId === 'alkefor') {
          atkCategory = 'magic';
          rawDmg = baseBalanced;
          if (chosenAbility.slot === 'charged') {
            armorBypassRatio = 0.25;
            statusTag = 'FORK PIERCE';
            isCrit = true;
          } else if (chosenAbility.slot === 'ultimate') {
            actor.shieldHp = Math.min(55, actor.shieldHp + 35);
            statusTag = 'CHECKMATE SHIELD';
            loreReaction = 'Grandmaster Checkmate grants +35 Shield HP';
            isCrit = true;
          } else {
            statusTag = 'SORCERY';
          }
        } else if (fId === 'allen') {
          atkCategory = 'energy';
          if (chosenAbility.slot === 'charged') {
            const boost = Math.min(14, Math.round(actor.storedEnergy * 0.4));
            rawDmg = baseBalanced + boost;
            statusTag = 'HEAT VISION';
            isCrit = true;
          } else if (chosenAbility.slot === 'ultimate') {
            const blast = Math.min(24, Math.round(actor.storedEnergy * 0.7));
            rawDmg = baseBalanced + blast;
            actor.storedEnergy = 0;
            statusTag = 'DETONATION';
            loreReaction = `Vented +${blast} stored solar capacitor damage`;
            isCrit = true;
          } else {
            rawDmg = baseBalanced;
          }
        } else if (fId === 'fifiare') {
          atkCategory = 'fire';
          if (chosenAbility.slot === 'attack') {
            rawDmg = baseBalanced;
            statusTag = '100K FLARE';
          } else if (chosenAbility.slot === 'charged') {
            actor.airborneEvade = true;
            rawDmg = baseBalanced;
            statusTag = 'FLAME FLIGHT';
            loreReaction = 'Jet flames propel Fifiare airborne with explosive impact';
            isCrit = true;
          } else {
            isBlefiare = true;
            actor.blefiareTurns = 2;
            const heatCost = Math.max(1, Math.round(actor.maxHp * 0.05));
            actor.hp = Math.max(1, actor.hp - heatCost);
            rawDmg = baseBalanced * 1.05;
            statusTag = 'BLEFIARE';
            loreReaction = `Blue plasma Supernova (-${heatCost} HP heat expenditure)`;
            isCrit = true;
          }
        } else if (fId === 'titran') {
          atkCategory = 'physical';
          rawDmg = baseBalanced;
          if (chosenAbility.slot === 'attack') {
            actor.shieldHp = Math.min(70, actor.shieldHp + 35);
            statusTag = 'BASTION +35';
            loreReaction = 'Bastion Field raises +35 Shield HP';
          } else if (chosenAbility.slot === 'charged') {
            statusTag = 'SANCTUARY SLAM';
            isCrit = true;
          } else {
            def.shieldHp = Math.max(0, def.shieldHp - 50);
            statusTag = 'BOUNDARY PULSE';
            loreReaction = 'Fair pulse shatters enemy shields (no instant banish)';
            isCrit = true;
          }
        } else if (fId === 'gingson') {
          rollGingsonWatch(true);
          if (chosenAbility.slot === 'charged') {
            const palmHeal = Math.round(actor.maxHp * 0.13);
            actor.hp = Math.min(actor.maxHp, actor.hp + palmHeal);
            healAmount += palmHeal;
            actor.poisonStacks = 0;
            actor.infiniteLooped = false;
            atkCategory = 'physical';
            rawDmg = rollGingsonCoin(baseBalanced, true);
            statusTag = 'PALM HEAL';
            loreReaction = `${rngOutcome || 'Watch Roll'} · Palm healed +${palmHeal} HP`;
            isCrit = true;
          } else if (chosenAbility.slot === 'ultimate') {
            atkCategory = 'weapon';
            const wepName = pickDeadlyWeaponName();
            rawDmg = baseBalanced * 1.05;
            statusTag = 'RNG WEAPON';
            moveLabelOverride = wepName;
            loreReaction = `${wepName} (Calibrated precision shot · vanishes after hit)`;
            isCrit = true;
          } else {
            rawDmg = rollGingsonCoin(baseBalanced, true);
            loreReaction = rngOutcome || 'Coin Toss';
          }
        } else if (fId === 'satanstar') {
          if (actor.hp < actor.maxHp * 0.6 && allowKitEffects) {
            healAmount = Math.round(actor.maxHp * 0.07);
            actor.hp = Math.min(actor.maxHp, actor.hp + healAmount);
          }
          atkCategory = chosenAbility.slot === 'attack' ? 'fire' : 'cosmic';
          rawDmg = baseBalanced;
          if (chosenAbility.slot === 'charged') {
            statusTag = 'SOUL WARP';
            isCrit = true;
          } else if (chosenAbility.slot === 'ultimate') {
            if (!mutators.noHax) {
              def.infiniteLooped = true;
              statusTag = 'TEMPORAL SNARE';
              loreReaction = 'Timed snare queues one 14-damage echo tick';
            } else {
              statusTag = 'HELLFIRE BURST';
              loreReaction = 'No Hax: Temporal Snare converted to pure burst';
            }
            isCrit = true;
          } else {
            statusTag = 'HELLFIRE';
          }
        } else if (fId === 'syphron') {
          atkCategory = chosenAbility.slot === 'attack' ? 'blade' : 'physical';
          rawDmg = baseBalanced;
          if (chosenAbility.slot === 'charged') {
            healAmount = Math.round(actor.maxHp * 0.13);
            actor.hp = Math.min(actor.maxHp, actor.hp + healAmount);
            statusTag = 'NANO-PATCH';
            loreReaction = `Restored +${healAmount} HP`;
            isCrit = true;
          } else if (chosenAbility.slot === 'ultimate') {
            healAmount = Math.round(actor.maxHp * 0.16);
            actor.hp = Math.min(actor.maxHp, actor.hp + healAmount);
            statusTag = 'BIO-REGEN';
            loreReaction = `Restored +${healAmount} HP & adapted`;
            isCrit = true;
          }
        } else if (fId === 'gigamonit') {
          enemies.forEach((e) => {
            if (e.blendActive || e.smokeActive || e.disguised || e.invisibleTurns > 0) {
              e.exposed = true;
              e.blendActive = false;
              e.smokeActive = false;
              e.disguised = false;
              e.invisibleTurns = 0;
            }
          });
          atkCategory = 'physical';
          rawDmg = baseBalanced;
          if (chosenAbility.slot === 'charged') {
            def.gravityPinned = true;
            statusTag = 'GRAVITY PIN';
            isCrit = true;
          } else if (chosenAbility.slot === 'ultimate') {
            def.shieldHp = Math.max(0, def.shieldHp - 45);
            statusTag = 'SEISMIC';
            isCrit = true;
          }
        } else if (fId === 'hazarillo') {
          atkCategory = chosenAbility.slot === 'ultimate' ? 'poison' : 'physical';
          rawDmg = baseBalanced;
          if (chosenAbility.slot === 'attack') {
            actor.airborneEvade = true;
          } else if (chosenAbility.slot === 'charged') {
            statusTag = 'ARMORED ROLL';
            isCrit = true;
          } else if (chosenAbility.slot === 'ultimate') {
            def.poisonStacks = Math.min(1, def.poisonStacks + 1);
            statusTag = 'ACID POISON';
            loreReaction = 'Applied regulated 1-stack corrosive tick';
            isCrit = true;
          }
        } else if (fId === 'don_claire') {
          atkCategory = 'weapon';
          rawDmg = baseBalanced;
          if (chosenAbility.slot === 'attack') {
            if (!enemyHasSight) {
              actor.blendActive = true;
              actor.invisibleTurns = 1;
              statusTag = 'HIDE & SEEK';
              loreReaction = 'Blends into light — Hide & Seek erases presence';
            } else {
              actor.blendActive = false;
              actor.invisibleTurns = 0;
              statusTag = 'SPOTTED';
            }
          } else if (chosenAbility.slot === 'charged') {
            armorBypassRatio = 0.25;
            if (actor.blendActive || actor.invisibleTurns > 0) {
              rawDmg *= 1.12;
            }
            statusTag = 'BAG LUBEG';
            loreReaction = 'Summons hidden weapons directly through hands & feet';
            isCrit = true;
          } else {
            nonPhaseable = true;
            armorBypassRatio = 0.28;
            def.untouchableTurns = 0;
            if (def.fighter.id === 'satanstar') rawDmg *= 1.12;
            statusTag = 'MYSTICAL GUNS';
            loreReaction = 'Non-phaseable demonic rounds pierce guard & phasing';
            isCrit = true;
          }
        } else if (fId === 'slivetireste') {
          if (def.blendActive || def.smokeActive || def.disguised || def.invisibleTurns > 0) {
            def.blendActive = false;
            def.smokeActive = false;
            def.disguised = false;
            def.invisibleTurns = 0;
            def.exposed = true;
          }
          if (chosenAbility.slot === 'attack') {
            atkCategory = 'energy';
            actor.holoTraps = Math.min(2, actor.holoTraps + 1);
            rawDmg = baseBalanced;
            statusTag = 'SCANNED';
          } else if (chosenAbility.slot === 'charged') {
            const vsFire = def.fighter.id === 'fifiare' || def.fighter.id === 'satanstar';
            const vsBio = def.fighter.id === 'syphron' || def.fighter.id === 'hazarillo';
            atkCategory = vsBio ? 'fire' : 'energy';
            rawDmg =
              baseBalanced * (def.fighter.id === 'soundwaste' ? 1.12 : vsFire ? 1.14 : 1);
            statusTag =
              def.fighter.id === 'soundwaste'
                ? 'SHOCK WHIP'
                : vsFire
                  ? 'COLDSNAP WHIP'
                  : vsBio
                    ? 'INCINERATE WHIP'
                    : 'ARC WHIPLASH';
            isCrit = true;
          } else {
            atkCategory = 'physical';
            rawDmg = baseBalanced + actor.holoTraps * 6;
            actor.holoTraps = 0;
            statusTag = 'HOLO TRAP';
            isCrit = true;
          }
        } else if (fId === 'soundwaste') {
          atkCategory = 'acoustic';
          rawDmg = baseBalanced;
          if (chosenAbility.slot === 'charged') {
            actor.airborneEvade = true;
            statusTag = 'FOOT THRUST';
            isCrit = true;
          } else if (chosenAbility.slot === 'ultimate') {
            armorBypassRatio = 0.25;
            if (def.fighter.id === 'slivetireste') rawDmg *= 1.1;
            statusTag = '100K BPM';
            isCrit = true;
          }
        } else if (fId === 'takame_eudoki') {
          atkCategory = 'blade';
          rawDmg = baseBalanced;
          if (chosenAbility.slot === 'attack') {
            if (!enemyHasSight) actor.smokeActive = true;
            statusTag = actor.smokeActive ? 'SMOKE VEIL' : 'ONE SWORD';
          } else if (chosenAbility.slot === 'charged') {
            actor.airborneEvade = true;
            statusTag = 'SMOKE SWORDS';
            isCrit = true;
          } else {
            statusTag = 'FINAL SLASH';
            isCrit = true;
          }
        } else {
          // Morphing (Balanced Fight — Opponent Copycat)
          copiedSigil = def.fighter.sigil;
          actor.copiedTargetId = def.fighter.id;
          actor.copiedSigil = copiedSigil;
          atkCategory = getMimicCategory(def.fighter.id);
          rawDmg = baseBalanced * (actor.disguised ? 1.1 : 1);
          if (chosenAbility.slot === 'attack') {
            moveLabelOverride = `Copied: ${def.fighter.kit[1]?.name || 'Strike'}`;
            statusTag = 'COPIED FORM';
            loreReaction = `Mirrors ${def.fighter.shortLabel}'s ${atkCategory} stance`;
          } else if (chosenAbility.slot === 'charged') {
            if (!enemyHasSight) actor.disguised = true;
            moveLabelOverride = `Mirrored: ${def.fighter.kit[2]?.name || 'Technique'}`;
            statusTag = actor.disguised ? 'COPIED SKILL' : 'EXPOSED';
            loreReaction = `Copies ${def.fighter.shortLabel}'s signature Charged technique`;
            isCrit = true;
          } else {
            armorBypassRatio = 0.25;
            moveLabelOverride = `Perfect Mirror: ${def.fighter.kit[3]?.name || 'Ultimate'}`;
            statusTag = 'PERFECT MIRROR';
            loreReaction = `Unleashes mirrored copy of ${def.fighter.shortLabel}'s Ultimate!`;
            isCrit = true;
          }
        }
      } else {
        // Canon Lore Execution (supports High Volatility swing & No Hax Ultimate preservation)
        if (fId === 'anti_zero') {
          atkCategory = 'cosmic';
          if (!allowCanonHax) {
            rawDmg = (chosenAbility.slot === 'ultimate' ? 68 : chosenAbility.slot === 'charged' ? 50 : 34) * swingFactor;
            statusTag = chosenAbility.slot === 'ultimate' ? 'ZERO COLLAPSE' : 'NO-HAX STRIKE';
            loreReaction = 'No Hax active — anomaly scaled to standard physical laws';
            isCrit = chosenAbility.slot !== 'attack';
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
          if (actor.hp < actor.maxHp * 0.72 && allowKitEffects) {
            healAmount = Math.round(actor.maxHp * (allowCanonHax ? 0.12 : 0.07));
            actor.hp = Math.min(actor.maxHp, actor.hp + healAmount);
          }
          if (chosenAbility.slot === 'attack' || !allowCanonHax) {
            atkCategory = chosenAbility.slot === 'ultimate' ? 'cosmic' : 'fire';
            const noHaxBase =
              chosenAbility.slot === 'ultimate'
                ? 84 + actor.fighter.stats.offense * 0.52
                : chosenAbility.slot === 'charged'
                  ? 64 + actor.fighter.stats.offense * 0.44
                  : 52 + actor.fighter.stats.offense * 0.42;
            rawDmg = noHaxBase * swingFactor;
            statusTag = chosenAbility.slot === 'ultimate' ? 'HELL TROOPS' : 'HELLFIRE';
          } else if (chosenAbility.slot === 'charged') {
            atkCategory = 'cosmic';
            rawDmg = (78 + actor.fighter.stats.hax * 0.58) * swingFactor;
            statusTag = 'SOUL WARP';
            loreReaction = 'Reality, Soul & Dimensional manipulation strike';
            isCrit = true;
          } else {
            atkCategory = 'cosmic';
            rawDmg = (104 + actor.fighter.stats.hax * 0.68) * swingFactor;
            if (def.fighter.id !== 'anti_zero' && rng() < 0.76) {
              def.infiniteLooped = true;
              statusTag = 'LOOPED';
              loreReaction = 'Infinite Loop + devil-surpassing troops';
            } else {
              statusTag = 'HELL TROOPS';
            }
            isCrit = true;
          }
          if (def.fighter.id === 'alkefor' && allowCanonHax) {
            rawDmg *= 1.28;
            loreReaction = 'Magic Absorption counters Alkefor sorcery';
          }
        } else if (fId === 'fifiare') {
          atkCategory = 'fire';
          if (chosenAbility.slot === 'attack') {
            rawDmg = (52 + actor.fighter.stats.offense * 0.45) * swingFactor;
            statusTag = '100K FLARE';
            loreReaction = 'Selectively heats target air beyond 100,000°C';
          } else if (chosenAbility.slot === 'charged') {
            actor.airborneEvade = true;
            rawDmg = (72 + actor.fighter.stats.offense * 0.54) * swingFactor;
            statusTag = 'FLAME FLIGHT';
            loreReaction = 'High-speed jet flames detonate a concentrated fireball';
            isCrit = true;
          } else {
            isBlefiare = true;
            actor.blefiareTurns = 2;
            const heatCost = Math.max(1, Math.round(actor.maxHp * 0.08));
            actor.hp = Math.max(1, actor.hp - heatCost);
            rawDmg = (114 + actor.fighter.stats.hax * 0.65) * swingFactor;
            statusTag = 'BLEFIARE';
            loreReaction = `Blue plasma Supernova! (-${heatCost} HP cooling expenditure)`;
            isCrit = true;
          }
        } else if (fId === 'titran') {
          if (chosenAbility.slot === 'attack') {
            actor.shieldHp += 85;
            // In 5v5/team battles, Titran's Protective Force Field shields allied squadmates too!
            const allies = (actor.side === 'A' ? statesA : statesB).filter((s) => s.alive && s.idx !== actor.idx);
            if (allies.length > 0) {
              const lowestAlly = allies.reduce((b, c) => (c.hp / c.maxHp < b.hp / b.maxHp ? c : b), allies[0]);
              lowestAlly.shieldHp = Math.min(120, lowestAlly.shieldHp + 45);
            }
            rawDmg = (40 + actor.fighter.stats.offense * 0.32) * swingFactor;
            statusTag = 'FORCE FIELD';
            loreReaction = allies.length > 0 ? 'Protective Force Field shields Titran & allies' : 'Shields sanctuary while sparing small life';
          } else if (chosenAbility.slot === 'charged') {
            atkCategory = 'physical';
            rawDmg = (58 + actor.fighter.stats.offense * 0.42) * swingFactor;
            statusTag = 'AUTHORITY';
            loreReaction = 'Territorial Authority presses intruder';
            isCrit = true;
          } else if (allowCanonHax && def.fighter.id !== 'training_dummy') {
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
            atkCategory = 'banish';
            rawDmg = 94 + actor.fighter.stats.offense * 0.52;
            statusTag = 'BANISH PULSE';
            isCrit = true;
          }
        } else if (fId === 'gingson') {
          if (allowCanonHax) {
            rollGingsonWatch(false);
          }
          if (chosenAbility.slot === 'ultimate' && allowCanonHax) {
            atkCategory = 'weapon';
            actor.deadlyWeaponUsed = true;
            const wepName = pickDeadlyWeaponName();
            moveLabelOverride = wepName;
            if (def.fighter.id === 'training_dummy') {
              rawDmg = 280 + actor.fighter.stats.offense * 0.9;
              statusTag = 'ONE-HIT WEAPON';
              loreReaction = `${rngOutcome || 'Watch Gamble'} · ${wepName} strikes Dummy!`;
              isCrit = true;
            } else if (def.untouchableTurns > 0 || def.fighter.id === 'anti_zero' || def.fighter.id === 'titran') {
              rawDmg = def.fighter.id === 'titran' ? 12 : 26;
              statusTag = 'WHIFFED';
              loreReaction =
                def.fighter.id === 'titran'
                  ? `${wepName} cannot pierce Titran absolute indestructibility`
                  : `${wepName} cannot kill untouchable/rule-breaking target`;
            } else {
              rawDmg = def.maxHp + 200;
              oneHitVictory = true;
              strikeIsOneHit = true;
              statusTag = 'ONE-HIT KILL';
              loreReaction = `${wepName} ends target in a single hit before vanishing!`;
              isCrit = true;
            }
          } else if (chosenAbility.slot === 'charged') {
            const palmHeal = Math.round(actor.maxHp * 0.24);
            actor.hp = Math.min(actor.maxHp, actor.hp + palmHeal);
            healAmount += palmHeal;
            actor.poisonStacks = 0;
            actor.infiniteLooped = false;
            atkCategory = 'physical';
            rawDmg = rollGingsonCoin(38 + actor.fighter.stats.offense * 0.36, false);
            statusTag = 'PALM HEAL';
            loreReaction = `${rngOutcome || 'Coin Roll'} · Palm healed +${palmHeal} HP & purged curses`;
            isCrit = true;
          } else {
            atkCategory = rng() < 0.5 ? 'energy' : 'physical';
            rawDmg = rollGingsonCoin(44 + actor.fighter.stats.offense * 0.4, false);
            if (!statusTag) statusTag = 'COIN FLIP';
            loreReaction = rngOutcome || 'Random Coin Toss';
          }
        } else if (fId === 'allen') {
          atkCategory = 'energy';
          if (chosenAbility.slot === 'attack') {
            rawDmg = 46 + actor.fighter.stats.offense * 0.42;
          } else if (chosenAbility.slot === 'charged') {
            actor.airborneEvade = true;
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
            if (e.blendActive || e.smokeActive || e.disguised || e.invisibleTurns > 0) {
              e.exposed = true;
              e.blendActive = false;
              e.smokeActive = false;
              e.disguised = false;
              e.invisibleTurns = 0;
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
            armorBypassRatio = 0.3;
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
            actor.airborneEvade = true;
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
            actor.airborneEvade = true;
            rawDmg = (42 + actor.fighter.stats.offense * 0.38) * swingFactor;
          } else if (chosenAbility.slot === 'charged') {
            atkCategory = 'physical';
            rawDmg = (56 + actor.fighter.stats.offense * 0.46) * swingFactor;
            statusTag = 'ARMORED ROLL';
            isCrit = true;
          } else {
            atkCategory = 'poison';
            def.poisonStacks += 1;
            const acidScale =
              def.fighter.id === 'slivetireste' || def.fighter.id === 'titran'
                ? 0.35
                : Math.max(0.45, 1.25 - def.fighter.stats.defense / 100);
            rawDmg = (68 + actor.fighter.stats.offense * 0.48) * acidScale * swingFactor;
            statusTag = def.fighter.id === 'slivetireste' ? 'SUIT BLOCKED ACID' : 'ACID POISON';
            isCrit = true;
          }
        } else if (fId === 'soundwaste') {
          atkCategory = 'acoustic';
          if (chosenAbility.slot === 'attack') {
            rawDmg = (40 + actor.fighter.stats.offense * 0.38) * swingFactor;
          } else if (chosenAbility.slot === 'charged') {
            actor.airborneEvade = true;
            rawDmg = (54 + actor.fighter.stats.offense * 0.44) * swingFactor;
            statusTag = 'FOOT THRUST';
            isCrit = true;
          } else {
            rawDmg = (78 + actor.fighter.stats.offense * 0.52) * swingFactor;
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
            if (!enemyHasSight) {
              actor.blendActive = true;
              actor.invisibleTurns = 1;
              statusTag = 'HIDE & SEEK';
              loreReaction = 'Blends into light — Hide & Seek erases presence from enemy eyes';
            } else {
              actor.blendActive = false;
              actor.invisibleTurns = 0;
              statusTag = 'SPOTTED';
              loreReaction = 'Blend spotted by enemy X-Ray / 360° sensors';
            }
            rawDmg = (42 + actor.fighter.stats.offense * 0.38) * swingFactor;
          } else if (chosenAbility.slot === 'charged') {
            armorBypassRatio = 0.28;
            rawDmg = (54 + actor.fighter.stats.offense * 0.44) * (actor.blendActive || actor.invisibleTurns > 0 ? 1.15 : 1) * swingFactor;
            statusTag = 'BAG LUBEG';
            loreReaction = 'Summons hidden blades & guns directly through hands & feet';
            isCrit = true;
          } else {
            nonPhaseable = true;
            armorBypassRatio = 0.35;
            def.untouchableTurns = 0;
            rawDmg = (74 + actor.fighter.stats.offense * 0.52) * swingFactor;
            if (def.fighter.id === 'satanstar') {
              rawDmg *= 1.38;
              loreReaction = 'Non-phaseable demonic rounds pierce & wound cosmic devil!';
            } else {
              loreReaction = 'Infinite-ammo Mystical rounds cannot be phased through';
            }
            statusTag = 'MYSTICAL GUNS';
            isCrit = true;
          }
        } else if (fId === 'slivetireste') {
          if (chosenAbility.slot === 'attack') {
            if (def.blendActive || def.smokeActive || def.disguised || def.invisibleTurns > 0) {
              def.blendActive = false;
              def.smokeActive = false;
              def.disguised = false;
              def.invisibleTurns = 0;
              def.exposed = true;
              loreReaction = 'X-Ray & Microwaves expose concealment!';
            }
            actor.holoTraps += 1;
            atkCategory = 'energy';
            rawDmg = 34 + actor.fighter.stats.tactics * 0.3;
            statusTag = 'SCANNED';
          } else if (chosenAbility.slot === 'charged') {
            const vsFire = def.fighter.id === 'fifiare' || def.fighter.id === 'satanstar';
            const vsBio = def.fighter.id === 'syphron' || def.fighter.id === 'hazarillo';
            atkCategory = vsBio ? 'fire' : 'energy';
            rawDmg = 46 + actor.fighter.stats.tactics * 0.36 + (vsFire ? 14 : 0);
            actor.holoTraps += 1;
            if (def.fighter.id === 'soundwaste') {
              rawDmg *= 1.25;
              statusTag = 'SHOCK WHIP';
              loreReaction = 'Shock Whiplash disrupts mech speakers';
            } else if (vsFire) {
              rawDmg *= 1.24;
              statusTag = 'COLDSNAP WHIP';
              loreReaction = 'Coldsnap cryogenic whip chills living flames!';
            } else if (vsBio) {
              statusTag = 'INCINERATE WHIP';
              loreReaction = 'Incinerate whip scorches biological armor';
            } else {
              statusTag = 'WHIPLASH';
            }
            isCrit = true;
          } else {
            atkCategory = 'physical';
            rawDmg = 66 + actor.fighter.stats.tactics * 0.46 + actor.holoTraps * 6;
            actor.holoTraps = 0;
            statusTag = 'HOLO TRAP';
            loreReaction = 'Pre-placed battlefield holo-bombs detonate!';
            isCrit = true;
          }
        } else {
          // Morphing (Lore Canon: Physical Form + Opponent Strike Style Copycat!)
          copiedSigil = def.fighter.sigil;
          actor.copiedTargetId = def.fighter.id;
          actor.copiedSigil = copiedSigil;
          atkCategory = getMimicCategory(def.fighter.id);
          const mirroredOffense = Math.max(
            actor.fighter.stats.offense,
            Math.round(actor.fighter.stats.offense * 0.55 + def.fighter.stats.offense * 0.45)
          );
          if (chosenAbility.slot === 'attack') {
            rawDmg = 36 + mirroredOffense * 0.36;
            moveLabelOverride = `Copied: ${def.fighter.kit[1]?.name || 'Morph Strike'}`;
            statusTag = 'COPIED FORM';
            loreReaction = `Morphs into ${def.fighter.shortLabel} & mirrors ${atkCategory} strikes`;
          } else if (chosenAbility.slot === 'charged') {
            if (!enemyHasSight) actor.disguised = true;
            rawDmg = 48 + mirroredOffense * 0.42;
            moveLabelOverride = `Mirrored: ${def.fighter.kit[2]?.name || 'Technique'}`;
            statusTag = actor.disguised ? 'COPIED SKILL' : 'EXPOSED';
            loreReaction = enemyHasSight
              ? 'X-Ray / 360° tracking spots disguise, yet mirrored attack connects'
              : `Copies ${def.fighter.shortLabel}'s voice & Charged technique`;
            isCrit = true;
          } else {
            rawDmg = 64 + mirroredOffense * 0.48;
            moveLabelOverride = `Perfect Mirror: ${def.fighter.kit[3]?.name || 'Ultimate'}`;
            statusTag = 'PERFECT MIRROR';
            loreReaction = `Unleashes mirrored copy of ${def.fighter.shortLabel}'s Ultimate!`;
            isCrit = true;
          }
        }
      }

      // High Volatility extra crit spike across BOTH Lore Canon and Balanced Fight
      if (mutators.highVolatility && !strikeIsBanish && !strikeIsOneHit && rng() < 0.24) {
        rawDmg *= 1.28;
        isCrit = true;
      }

      // --- Defender Mitigation / Dodge / Reactions ---
      let finalDmg = rawDmg * (isBalancedMode ? (mutators.suddenDeath ? 1.4 : 1) * actor.powerUpBoost : multDmg);
      let wasDodged = false;

      const atkSeesAll =
        fId === 'gigamonit' || fId === 'slivetireste' || fId === 'anti_zero' || fId === 'satanstar';

      // 1) Active Evade / Dodge Reactions (Gigamonit 360° Dodge, Don Claire Hide & Seek, Gingson Invisibility, Flight, Danger Sense, Chess Counter)
      if (!strikeIsBanish && !strikeIsOneHit && fId !== 'anti_zero' && def.fighter.id !== 'training_dummy') {
        if (def.fighter.id === 'gigamonit' && !def.infiniteLooped) {
          const dodgeChance = isBalancedMode ? 0.22 : 0.38;
          if (rng() < dodgeChance) {
            wasDodged = true;
            finalDmg = 0;
            def.ultCharge = Math.min(100, def.ultCharge + 10);
            statusTag = 'DODGED';
            loreReaction = `${def.fighter.shortLabel} dodges via Tri-Ocular 360° tracking!`;
          }
        } else if (!wasDodged && def.invisibleTurns > 0 && !atkSeesAll) {
          def.invisibleTurns = Math.max(0, def.invisibleTurns - 1);
          const invisEvadeChance =
            def.fighter.id === 'don_claire'
              ? isBalancedMode
                ? 0.28
                : 0.46
              : isBalancedMode
                ? 0.36
                : 0.68;
          if (rng() < invisEvadeChance) {
            wasDodged = true;
            finalDmg = 0;
            statusTag = def.fighter.id === 'don_claire' ? 'HIDE & SEEK' : 'DODGED';
            loreReaction =
              def.fighter.id === 'don_claire'
                ? 'Blend + Hide & Seek: attacker fails to notice Don Claire!'
                : `${def.fighter.shortLabel} vanishes via Watch Invisibility!`;
          }
        } else if (!wasDodged && def.airborneEvade) {
          def.airborneEvade = false;
          if (rng() < (isBalancedMode ? 0.16 : 0.28)) {
            wasDodged = true;
            finalDmg = 0;
            statusTag = 'DODGED';
            loreReaction = `${def.fighter.shortLabel} evades mid-flight!`;
          }
        } else if (!wasDodged && def.fighter.id === 'slivetireste' && rng() < (isBalancedMode ? 0.15 : 0.22)) {
          wasDodged = true;
          finalDmg = 0;
          def.ultCharge = Math.min(100, def.ultCharge + 8);
          statusTag = 'DANGER SENSE';
          loreReaction = 'Microwave receivers sense hostile hand movement in advance!';
        } else if (!wasDodged && def.fighter.id === 'alkefor' && !isBalancedMode && rng() < 0.24) {
          wasDodged = true;
          finalDmg = 0;
          def.ultCharge = Math.min(100, def.ultCharge + 8);
          statusTag = 'CHESS READ';
          loreReaction = 'Alkefor predicts strike trajectory 3 moves ahead!';
        } else if (
          !wasDodged &&
          !atkSeesAll &&
          (def.blendActive || def.smokeActive || def.disguised) &&
          rng() < (isBalancedMode ? 0.2 : 0.4)
        ) {
          finalDmg *= isBalancedMode ? 0.65 : 0.25;
          loreReaction = def.blendActive
            ? `${def.fighter.shortLabel} slips strike via Blend`
            : def.disguised
              ? `${def.fighter.shortLabel} slips strike via Copied Form Feint`
              : `${def.fighter.shortLabel} slips inside Smoke Veil`;
        }
      }

      if (!wasDodged) {
        if (isBalancedMode) {
          if (def.fighter.id === 'titran') {
            def.ultCharge = Math.min(100, def.ultCharge + 8);
            finalDmg *= 1 - 0.18 * (1 - armorBypassRatio);
          } else if (def.fighter.id === 'allen' && (atkCategory === 'energy' || atkCategory === 'fire' || atkCategory === 'acoustic')) {
            const absorbed = Math.round(finalDmg * 0.25);
            def.storedEnergy = Math.min(35, def.storedEnergy + absorbed);
            def.ultCharge = Math.min(100, def.ultCharge + 10);
            finalDmg *= 0.8;
          } else if (def.fighter.id === 'fifiare' && atkCategory === 'fire') {
            const fireHeal = Math.round(def.maxHp * 0.04);
            def.hp = Math.min(def.maxHp, def.hp + fireHeal);
            def.ultCharge = Math.min(100, def.ultCharge + 14);
            finalDmg *= 0.72;
            statusTag = 'ABSORBED HEAT';
            loreReaction = 'Fifiare absorbs incoming fire & heat!';
          } else if (def.fighter.id === 'soundwaste' && atkCategory === 'acoustic') {
            finalDmg *= 0.45;
            statusTag = 'SOUND IMMUNE';
          } else if (def.fighter.id === 'syphron') {
            if (def.adaptedKinds.has(atkCategory)) {
              finalDmg *= 1 - 0.2 * (1 - armorBypassRatio);
              statusTag = statusTag || 'ADAPTED';
            } else if (finalDmg < def.hp) {
              def.adaptedKinds.add(atkCategory);
            }
          } else if (def.fighter.id === 'hazarillo' && (atkCategory === 'physical' || atkCategory === 'blade' || atkCategory === 'weapon')) {
            def.ultCharge = Math.min(100, def.ultCharge + 8);
            finalDmg *= 1 - 0.18 * (1 - armorBypassRatio);
          } else if (def.fighter.id === 'satanstar' && atkCategory === 'magic') {
            finalDmg *= 1 - 0.15 * (1 - armorBypassRatio);
          }

          if (def.painResistTurns > 0) {
            def.painResistTurns -= 1;
            finalDmg *= 0.78;
          }

          if (def.shieldHp > 0 && finalDmg > 0) {
            const effectiveShield = def.shieldHp * (1 - armorBypassRatio);
            const blocked = Math.min(effectiveShield, finalDmg);
            def.shieldHp = Math.max(0, def.shieldHp - blocked);
            finalDmg -= blocked * 0.75;
          }

          const defMit = Math.max(0.68, 1.12 - (def.fighter.stats.defense * (1 - armorBypassRatio)) / 220);
          finalDmg *= defMit;
        } else {
          if (strikeIsBanish || strikeIsOneHit) {
            // Instant banishment or One-Use Deadly Weapon bypasses standard defense mitigation
          } else if (def.untouchableTurns > 0 && fId !== 'anti_zero' && atkCategory !== 'banish' && !nonPhaseable) {
            finalDmg = 0;
            def.untouchableTurns -= 1;
            statusTag = 'UNTOUCHABLE';
            loreReaction = `${def.fighter.shortLabel} is Untouchable from Watch roll`;
          } else if (def.fighter.id === 'titran' && allowCanonHax && fId !== 'anti_zero') {
            def.ultCharge = Math.min(100, def.ultCharge + 14);
            if (atkCategory === 'energy' || atkCategory === 'fire' || atkCategory === 'acoustic' || atkCategory === 'magic') {
              finalDmg *= 0.08;
              statusTag = 'FORCE IMMUNE';
              loreReaction = 'Titran Force Immunity negates thermal/energy force!';
            } else if (atkCategory === 'poison') {
              finalDmg = 0;
              statusTag = 'INDESTRUCTIBLE';
            } else {
              finalDmg *= 0.24;
              loreReaction = 'Impenetrable solid metal absorbs impact';
            }
          } else if (def.fighter.id === 'allen' && allowKitEffects && (atkCategory === 'energy' || atkCategory === 'fire' || atkCategory === 'acoustic')) {
            const absorbed = Math.round(finalDmg * 0.6);
            def.storedEnergy = Math.min(130, def.storedEnergy + absorbed);
            def.ultCharge = Math.min(100, def.ultCharge + 22);
            finalDmg *= 0.4;
            statusTag = 'ABSORBED';
            loreReaction = `Allen absorbs thermal/energy blast (+${absorbed} stored, +22% Ult)`;
          } else if (def.fighter.id === 'fifiare' && allowKitEffects && (atkCategory === 'fire' || (fId === 'allen' && chosenAbility.slot === 'charged'))) {
            const absorbedHeal = Math.round(def.maxHp * 0.06);
            def.hp = Math.min(def.maxHp, def.hp + absorbedHeal);
            def.ultCharge = Math.min(100, def.ultCharge + 24);
            finalDmg *= 0.28;
            statusTag = 'ABSORBED HEAT';
            loreReaction = `Fifiare absorbs fire & heat (+${absorbedHeal} HP, +24% Blefiare charge)`;
          } else if (def.fighter.id === 'soundwaste' && atkCategory === 'acoustic') {
            finalDmg = 0;
            statusTag = 'SOUND IMMUNE';
            loreReaction = 'Mechanical ear closure blocks all acoustic damage';
          } else if (def.fighter.id === 'slivetireste' && (atkCategory === 'poison' || atkCategory === 'blade')) {
            finalDmg *= atkCategory === 'poison' ? 0.15 : 0.48;
            statusTag = 'SUIT GUARD';
            loreReaction = 'Acid-proof, cut-proof costume blocks direct breach';
          } else if (def.fighter.id === 'syphron' && allowKitEffects && fId !== 'anti_zero') {
            if (def.adaptedKinds.has(atkCategory)) {
              finalDmg *= 0.35;
              statusTag = 'ADAPTED';
              loreReaction = `Syphron already adapted to ${atkCategory}!`;
            } else if (finalDmg < def.hp) {
              def.adaptedKinds.add(atkCategory);
            }
          } else if (def.fighter.id === 'hazarillo' && (atkCategory === 'physical' || atkCategory === 'blade' || atkCategory === 'weapon' || chosenAbility.slot === 'ultimate')) {
            def.ultCharge = Math.min(100, def.ultCharge + 16);
            finalDmg *= 0.56;
            if (!loreReaction) loreReaction = 'Near-Impenetrable Skin withstands blows & blasts (+16% Ult)';
          } else if (def.fighter.id === 'satanstar' && atkCategory === 'magic' && allowKitEffects) {
            def.ultCharge = Math.min(100, def.ultCharge + 18);
            finalDmg *= 0.35;
            statusTag = 'MAGIC ABSORBED';
          }

          if (def.painResistTurns > 0 && fId !== 'anti_zero' && !strikeIsOneHit) {
            def.painResistTurns -= 1;
            finalDmg *= 0.55;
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
        }
      }

      const appliedDmg = wasDodged || finalDmg <= 0 ? 0 : Math.max(4, Math.round(finalDmg));
      const isDummyTarget = def.fighter.id === 'training_dummy';

      if (!isDummyTarget) {
        def.hp = Math.max(0, def.hp - appliedDmg);
        // Gingson Immortality Watch Save on fatal hit (Canon mode, once per fight, non-banish/non-Anti-Zero)
        if (
          def.hp <= 0 &&
          def.fighter.id === 'gingson' &&
          allowCanonHax &&
          !strikeIsBanish &&
          fId !== 'anti_zero' &&
          !def.immortalUsed &&
          rng() < 0.42
        ) {
          def.immortalUsed = true;
          def.hp = Math.max(18, Math.round(def.maxHp * 0.18));
          statusTag = 'IMMORTAL SAVE';
          loreReaction = 'Watch lands on Immortality — Gingson cheats death!';
        }
        if (def.hp <= 0) {
          def.alive = false;
        }
      } else {
        // Training Dummy NEVER dies
        def.alive = true;
        def.banished = false;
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
          abilityId: abilityIdOverride || chosenAbility.id,
          moveLabel: moveLabelOverride || chosenAbility.name,
          abilitySlot: chosenAbility.slot,
          effectKind: chosenAbility.effectKind,
          loreReaction,
          statusTag,
          damagePct: Math.max(0, Math.round((appliedDmg / def.maxHp) * 100)),
          damageVal: appliedDmg,
          healPct: healAmount > 0 ? Math.max(1, Math.round((healAmount / actor.maxHp) * 100)) : undefined,
          dodged: wasDodged,
          copiedSigil,
          isBlefiare,
          rngOutcome,
          attackerHpAfterPct: Math.round((actor.hp / actor.maxHp) * 100),
          targetHpAfterPct: isDummyTarget ? 100 : Math.round((def.hp / def.maxHp) * 100),
          attackerHpVal: actor.hp,
          attackerMaxHp: actor.maxHp,
          targetHpVal: isDummyTarget ? def.maxHp : def.hp,
          targetMaxHp: def.maxHp,
          basicStackAfter: actor.basicCombo,
          chargedEvery: actor.fighter.chargedEvery,
          ultChargeAfter: actor.ultCharge,
          targetUltChargeAfter: def.ultCharge,
          isUltimate: chosenAbility.slot === 'ultimate',
          ultCutsceneLine: chosenAbility.slot === 'ultimate' ? chosenAbility.cutsceneLine : undefined,
          isCrit: isCrit && !wasDodged,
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
  mutators: BattleMutators = DEFAULT_MUTATORS,
  balanceMode: BalanceMode = 'lore'
): MatchupAnalysis {
  return analyzeTeamMatchup([rawA], [rawB], stanceA, stanceB, mutators, balanceMode);
}

export function analyzeTeamMatchup(
  rawTeamA: Combatant[],
  rawTeamB: Combatant[],
  stanceA: CombatStance = 'balanced',
  stanceB: CombatStance = 'balanced',
  mutators: BattleMutators = DEFAULT_MUTATORS,
  balanceMode: BalanceMode = 'lore'
): MatchupAnalysis {
  const isSingle = rawTeamA.length === 1 && rawTeamB.length === 1;
  const modeTeamA = rawTeamA.map((m) => getCombatantForMode(m, balanceMode));
  const modeTeamB = rawTeamB.map((m) => getCombatantForMode(m, balanceMode));
  const teamA = modeTeamA.map((m) => applyStanceAndMutators(m, stanceA, mutators));
  const teamB = modeTeamB.map((m) => applyStanceAndMutators(m, stanceB, mutators));
  const synA = computeTeamSynergy(modeTeamA);
  const synB = computeTeamSynergy(modeTeamB);

  let loreConnection: LoreConnection | null = null;
  let specialVerdict: string | null = null;
  const interactions: MatchupInteraction[] = [];
  let decisiveFactor = '';

  // Run 72 fast deterministic simulations using the REAL Ability-Driven Combat Engine!
  const seedKey = `${balanceMode}__${teamA.map((x) => x.id).join(',')}_${stanceA}__${teamB.map((x) => x.id).join(',')}_${stanceB}__${JSON.stringify(mutators)}`;
  const seededRng = createSeededRng(seedKey);
  const trials = 72;
  let winsA = 0;
  for (let t = 0; t < trials; t++) {
    const out = runAbilityCombatSimulation(teamA, teamB, null, mutators, seededRng, false, balanceMode);
    if (out.winnerSide === 'A') winsA += 1;
  }
  let probA = Math.round((winsA / trials) * 100);
  if (mutators.equalized || (balanceMode === 'balanced' && modeTeamA.length === modeTeamB.length)) {
    probA = Math.max(20, Math.min(80, probA));
  } else {
    probA = Math.max(1, Math.min(99, probA));
  }

  if (isSingle) {
    const fA = modeTeamA[0];
    const fB = modeTeamB[0];
    const pairKey = [fA.id, fB.id].sort().join('::');

    if (fA.id === fB.id) {
      loreConnection = {
        title: 'Paradox Mirror Clash',
        body: `${fA.name} faces an identical duplicate sharing the exact same ${fA.role.toUpperCase()} role, ${fA.maxHp} HP pool, and 4-move ${balanceMode === 'balanced' ? 'balanced' : 'canon'} kit.`,
      };
      interactions.push({
        title: 'Symmetric Kit Collision',
        body: `Both sides deploy ${fA.kit.map((k) => k.name).join(', ')}—making stance choice and live rolls decisive.`,
      });
      decisiveFactor = 'Identical kits and HP pools split evenly before stance tuning.';
    } else if (balanceMode === 'balanced') {
      loreConnection = {
        title: 'Balanced Fight Ruleset Active',
        body: `Both ${fA.name} (${fA.maxHp} HP) and ${fB.name} (${fB.maxHp} HP) fight with normalized stats and rebalanced abilities—no canon instant-kills, 92% immunities, or Royal Command auto-wins.`,
      };
      interactions.push({
        title: `${fA.role.toUpperCase()} (${fA.maxHp} HP) vs ${fB.role.toUpperCase()} (${fB.maxHp} HP)`,
        body: `${fA.shortLabel} (${fA.kit[2].name} / ${fA.kit[3].name}) clashes on competitive footing against ${fB.shortLabel} (${fB.kit[2].name} / ${fB.kit[3].name}).`,
      });
    } else if (pairKey === 'allen::fifiare') {
      loreConnection = {
        title: 'Thermal Absorption Loop // Sun Meets Living Flame',
        body: 'Allen absorbs Fifiare’s >100,000°C heat and Blefiare plasma, while Fifiare absorbs incoming thermal fire—turning the arena into an escalating energy duel.',
      };
      interactions.push({
        title: 'Dual Heat & Energy Absorption',
        body: 'Allen converts Fifiare blasts into Solar Detonation energy; Fifiare uses Heat Absorption and Flame Flight to contest the air.',
      });
    } else if (pairKey === 'fifiare::satanstar') {
      loreConnection = {
        title: 'Living Fire vs Ruler of Hell',
        body: 'Fifiare can absorb and manipulate flames produced by other fire users—turning Satanstar’s Hellfire meteors into Blefiare heat charge.',
      };
      interactions.push({
        title: 'Hellfire Absorption vs Soul Manipulation',
        body: "While Fifiare feasts on ambient Hellfire, Satanstar's Soul Warp and Infinite Loop bypass physical heat.",
      });
    } else if (pairKey === 'fifiare::slivetireste') {
      loreConnection = {
        title: 'Coldsnap Tech vs 100,000°C Flame',
        body: 'Slivetireste switches Tri-Mode Whiplash to Coldsnap and avoids direct fire burns, yet Fifiare’s selectively focused heat threatens his fragile human core.',
      };
      interactions.push({
        title: 'Adaptive Cryo-Whip vs Blefiare Burst',
        body: 'Cryogenic whip strikes chill Fifiare’s base form, racing the clock before Blefiare Supernova triggers.',
      });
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
      title: `${rawTeamA.length}v${rawTeamB.length} ${balanceMode === 'balanced' ? 'Balanced Fight' : 'Role & Kit'} Skirmish`,
      body: `Alpha (${synA.note}) meets Bravo (${synB.note}). ${balanceMode === 'balanced' ? 'Normalized stats and balanced abilities govern every exchange.' : 'Live abilities, roles, and canon HP pools govern every clash.'}`,
    };
    interactions.push({
      title: 'Squad Formation Synergy',
      body: `Alpha (${synA.label}) vs Bravo (${synB.label}) across multi-target ability exchanges.`,
    });
  }

  if (interactions.length < 2) {
    const leadA = modeTeamA[0];
    const leadB = modeTeamB[0];
    interactions.push({
      title: `${leadA.kit[2].name} vs ${leadB.kit[1].name}`,
      body: `${leadA.shortLabel}'s ${leadA.role.toUpperCase()} kit contests ${leadB.shortLabel}'s ${leadB.role.toUpperCase()} defenses.`,
    });
  }

  if (!decisiveFactor) {
    if (specialVerdict) {
      decisiveFactor = 'Royal Command protocol overrides conventional combat exchanges.';
    } else if (Math.abs(probA - 50) <= 6) {
      decisiveFactor = 'Evenly matched ability kits and HP pools — arena terrain and live rolls decide.';
    } else if (probA > 50) {
      decisiveFactor = `${teamA[0].shortLabel}'s ${teamA[0].role.toUpperCase()} kit and ${teamA[0].maxHp} HP give a ${balanceMode === 'balanced' ? 'balanced' : 'lore-accurate'} ${probA}% projected win rate.`;
    } else {
      decisiveFactor = `${teamB[0].shortLabel}'s ${teamB[0].role.toUpperCase()} kit and ${teamB[0].maxHp} HP give a ${balanceMode === 'balanced' ? 'balanced' : 'lore-accurate'} ${100 - probA}% projected win rate.`;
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
    balanceMode?: BalanceMode;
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
    balanceMode?: BalanceMode;
  } = {}
): BattleSimulationResult {
  const stanceA = options.stanceA || 'balanced';
  const stanceB = options.stanceB || 'balanced';
  const mutators = options.mutators || DEFAULT_MUTATORS;
  const balanceMode = options.balanceMode || 'lore';

  const modeTeamA = rawTeamA.map((m) => getCombatantForMode(m, balanceMode));
  const modeTeamB = rawTeamB.map((m) => getCombatantForMode(m, balanceMode));
  const teamA = modeTeamA.map((m) => applyStanceAndMutators(m, stanceA, mutators));
  const teamB = modeTeamB.map((m) => applyStanceAndMutators(m, stanceB, mutators));

  const aggA = aggregateTeamCombatant(modeTeamA, 'Squad Alpha', mutators, stanceA, balanceMode);
  const aggB = aggregateTeamCombatant(modeTeamB, 'Squad Bravo', mutators, stanceB, balanceMode);

  const analysis = analyzeTeamMatchup(modeTeamA, modeTeamB, stanceA, stanceB, mutators, balanceMode);

  const chosenArena =
    (options.forcedArenaName &&
      ARENA_CONDITIONS.find((c) => c.name === options.forcedArenaName)) ||
    ARENA_CONDITIONS[Math.floor(Math.random() * ARENA_CONDITIONS.length)];

  // Execute Ability-Driven Battle (Lore Canon or Balanced Fight)
  const outcome = runAbilityCombatSimulation(
    teamA,
    teamB,
    chosenArena,
    mutators,
    Math.random,
    true,
    balanceMode
  );
  const winnerSide = outcome.winnerSide;
  const winner = winnerSide === 'A' ? aggA : aggB;
  const loser = winnerSide === 'A' ? aggB : aggA;

  const effectiveProbA = Math.max(
    1,
    Math.min(99, chosenArena.applyProbShift(aggA, aggB, analysis.probA))
  );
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
    (winnerSide === 'A' ? finalProbA : 100 - finalProbA) < 50 &&
    !analysis.specialVerdict?.includes('Royal Command');

  const archetype = mutators.suddenDeath
    ? 'Sudden Death Blitz'
    : outcome.banishedVictory
      ? 'Territorial Banishment'
      : outcome.oneHitVictory
        ? 'One-Hit Deadly Weapon'
        : balanceMode === 'balanced'
          ? isUpset
            ? 'Balanced Upset'
            : 'Balanced Clash'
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
      title: `${balanceMode === 'balanced' ? 'Tactical Counter' : 'Canon Counter'} & Turning Point`,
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
      arenaEffect: chosenArena.effect,
      baseProbA: analysis.probA,
      effectiveProbA,
      finalProbA,
      decisiveRoll,
      archetype,
    },
    stanceA,
    stanceB,
    mutators,
    balanceMode,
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
    balanceMode?: BalanceMode;
  } = {}
): SeriesSimulationResult {
  const neededWins = format === 'bo5' ? 3 : format === 'bo3' ? 2 : 1;
  const rounds: BattleSimulationResult[] = [];
  let winsA = 0;
  let winsB = 0;
  const balanceMode = options.balanceMode || 'lore';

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
          ? aggregateTeamCombatant(rawTeamA, 'Squad Alpha', options.mutators, options.stanceA, balanceMode)
          : last.teamA[0]
        : last.teamB.length > 1
          ? aggregateTeamCombatant(rawTeamB, 'Squad Bravo', options.mutators, options.stanceB, balanceMode)
          : last.teamB[0],
    seriesLoser:
      seriesWinnerSide === 'A'
        ? last.teamB.length > 1
          ? aggregateTeamCombatant(rawTeamB, 'Squad Bravo', options.mutators, options.stanceB, balanceMode)
          : last.teamB[0]
        : last.teamA.length > 1
          ? aggregateTeamCombatant(rawTeamA, 'Squad Alpha', options.mutators, options.stanceA, balanceMode)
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
    balanceMode?: BalanceMode;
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
    if (winProb < 50 && !r.analysis.specialVerdict) upsets += 1;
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

export interface DummyTestOptions {
  stance?: CombatStance;
  balanceMode?: BalanceMode;
  preset?: DummyProfilePreset;
  forcedSlot?: 'auto' | 'attack' | 'charged' | 'ultimate';
  mirrorReference?: Combatant | null;
  startUltCharge?: number;
  startBasicCombo?: number;
  turnCount?: number;
}

export function simulateDummyTest(
  rawFighter: Combatant,
  options: DummyTestOptions = {}
): {
  simulation: BattleSimulationResult;
  totalDamage: number;
  peakHit: number;
  ultTriggers: number;
  blefiareCount: number;
  rngLogs: string[];
  endUltCharge: number;
  endBasicCombo: number;
} {
  const balanceMode = options.balanceMode || 'lore';
  const stance = options.stance || 'balanced';
  const preset = options.preset || 'standard';
  const dummy = createTrainingDummy(preset);

  const modeFighter = applyStanceAndMutators(
    getCombatantForMode(rawFighter, balanceMode),
    stance,
    DEFAULT_MUTATORS
  );

  // Use the real combat engine, ensuring Dummy NEVER attacks and NEVER dies!
  const fState = makeFighterState('A', 0, modeFighter);
  if (typeof options.startUltCharge === 'number') {
    fState.ultCharge = Math.max(0, Math.min(100, options.startUltCharge));
  }
  if (typeof options.startBasicCombo === 'number') {
    fState.basicCombo = Math.max(0, options.startBasicCombo);
  }
  const mirrorRef = options.mirrorReference ? getCombatantForMode(options.mirrorReference, balanceMode) : null;
  const isBal = balanceMode === 'balanced';
  const events: FightKeyframeEvent[] = [];
  const totalTurns = options.forcedSlot && options.forcedSlot !== 'auto' ? 1 : options.turnCount ?? 12;
  let totalDamage = 0;
  let peakHit = 0;
  let ultTriggers = 0;
  let blefiareCount = 0;
  const rngLogs: string[] = [];

  for (let turn = 0; turn < totalTurns; turn++) {
    const slotChoice =
      options.forcedSlot && options.forcedSlot !== 'auto'
        ? options.forcedSlot
        : fState.ultCharge >= modeFighter.ultMaxCharge
          ? 'ultimate'
          : fState.basicCombo >= modeFighter.chargedEvery
            ? 'charged'
            : 'attack';

    if (slotChoice === 'ultimate') {
      fState.ultCharge = 0;
      fState.basicCombo = 0;
      ultTriggers += 1;
    } else if (slotChoice === 'charged') {
      fState.basicCombo = 0;
      fState.ultCharge = Math.min(100, fState.ultCharge + modeFighter.kit[2].ultGain + modeFighter.kit[0].ultGain);
    } else {
      fState.basicCombo += 1;
      fState.ultCharge = Math.min(100, fState.ultCharge + modeFighter.kit[1].ultGain + modeFighter.kit[0].ultGain);
    }

    const chosen =
      slotChoice === 'ultimate'
        ? modeFighter.kit[3]
        : slotChoice === 'charged'
          ? modeFighter.kit[2]
          : modeFighter.kit[1];

    // If testing Morphing vs a Mirror Reference, temporarily copy that reference's sigil/style!
    const targetName =
      modeFighter.id === 'morphing' && mirrorRef ? `${dummy.shortLabel} (${mirrorRef.shortLabel} Form)` : dummy.shortLabel;
    const refId = modeFighter.id === 'morphing' && mirrorRef ? mirrorRef.id : dummy.id;
    const refSigil = modeFighter.id === 'morphing' && mirrorRef ? mirrorRef.sigil : dummy.sigil;

    const statDrive =
      modeFighter.stats.offense * 0.42 +
      modeFighter.stats.tactics * 0.1 +
      modeFighter.stats.hax * 0.12;
    const variance = 0.92 + Math.random() * 0.16;
    let rawDmg = (isBal ? 22 + statDrive * 0.8 : 34 + statDrive * 1.1) * chosen.powerRatio * variance;
    let statusTag: string | undefined;
    let loreReaction: string | undefined;
    let copiedSigil: SigilType | undefined;
    let isBlefiare = false;
    let rngOutcome: string | undefined;
    let moveLabel = chosen.name;
    let healPct: number | undefined;
    let isCrit = chosen.slot !== 'attack';

    if (modeFighter.id === 'anti_zero' && !isBal) {
      rawDmg = chosen.slot === 'ultimate' ? 999 : chosen.slot === 'charged' ? 620 : 360;
      statusTag = 'RULE BREAK';
      loreReaction = 'Ignores Dummy armor completely — Dummy endures infinitely';
      isCrit = true;
    } else if (modeFighter.id === 'don_claire') {
      if (chosen.slot === 'attack') {
        statusTag = 'HIDE & SEEK';
        loreReaction = 'Blends into light & erases presence while lining up shot';
      } else if (chosen.slot === 'charged') {
        statusTag = 'BAG LUBEG';
        loreReaction = 'Summons hidden weaponry directly through hands & feet';
      } else {
        statusTag = 'MYSTICAL GUNS';
        loreReaction = 'Infinite-ammo non-phaseable demonic rounds pound Dummy';
      }
    } else if (modeFighter.id === 'fifiare') {
      if (preset === 'thermal') {
        fState.ultCharge = Math.min(100, fState.ultCharge + 18);
        statusTag = 'ABSORBED HEAT';
        loreReaction = 'Absorbs Infernal Dummy heat (+18% Blefiare gauge)';
      }
      if (chosen.slot === 'ultimate') {
        isBlefiare = true;
        blefiareCount += 1;
        rawDmg *= isBal ? 1.18 : 1.35;
        statusTag = 'BLEFIARE';
        loreReaction = 'Ignites Blue Plasma Blefiare Supernova against target!';
      } else if (chosen.slot === 'charged') {
        statusTag = 'FLAME FLIGHT';
      }
    } else if (modeFighter.id === 'morphing') {
      copiedSigil = refSigil;
      const targetRef = mirrorRef || dummy;
      if (chosen.slot === 'attack') {
        moveLabel = `Copied: ${targetRef.kit[1]?.name || 'Strike'}`;
        statusTag = 'COPIED FORM';
        loreReaction = `Morphed into ${targetRef.shortLabel} and mirrored attack stance`;
      } else if (chosen.slot === 'charged') {
        moveLabel = `Mirrored: ${targetRef.kit[2]?.name || 'Charged'}`;
        statusTag = 'COPIED SKILL';
        loreReaction = `Mirrored ${targetRef.shortLabel}'s Charged technique`;
      } else {
        moveLabel = `Perfect Mirror: ${targetRef.kit[3]?.name || 'Ultimate'}`;
        statusTag = 'PERFECT MIRROR';
        loreReaction = `Mirrored ${targetRef.shortLabel}'s Ultimate at target`;
      }
    } else if (modeFighter.id === 'gingson') {
      const watchRolls = ['Power-Up (+15%)', 'Regeneration (+10% HP)', 'Protection Field', 'Pain Resistance', 'Untouchable', 'Invisibility', 'Curse Cure'];
      const coinRolls = ['Burn Coin', 'Spark Jolt Coin', 'Pierce Coin', 'Vitality Coin', 'Jackpot Crit!', 'Dud Coin'];
      const wPick = watchRolls[Math.floor(Math.random() * watchRolls.length)];
      const cPick = coinRolls[Math.floor(Math.random() * coinRolls.length)];
      rngOutcome = chosen.slot === 'ultimate'
        ? `${wPick} · ${['One-Use Katana', 'One-Use Scythe', 'One-Use Sniper Rifle', 'One-Use Glock', 'One-Use Spear'][Math.floor(Math.random() * 5)]}`
        : `${wPick} · ${cPick}`;
      rngLogs.push(rngOutcome);
      if (chosen.slot === 'ultimate') {
        moveLabel = rngOutcome.split('·')[1].trim();
        if (!isBal) rawDmg = 480;
        statusTag = 'ONE-HIT WEAPON';
        loreReaction = `${moveLabel} strikes Dummy — Dummy refuses to die!`;
      } else if (chosen.slot === 'charged') {
        healPct = isBal ? 13 : 24;
        statusTag = 'PALM HEAL';
        loreReaction = rngOutcome;
      } else {
        if (cPick === 'Jackpot Crit!') {
          rawDmg *= 1.5;
          isCrit = true;
        } else if (cPick === 'Dud Coin') {
          rawDmg *= 0.72;
        }
        statusTag = 'RNG ROLL';
        loreReaction = rngOutcome;
      }
    } else if (modeFighter.id === 'gigamonit') {
      if (chosen.slot === 'charged') {
        statusTag = 'GRAVITY PIN';
        loreReaction = '360° Tri-Ocular lock tracks target micro-movements';
      } else if (chosen.slot === 'ultimate') {
        statusTag = 'SEISMIC';
        loreReaction = "Conqueror's Impact craters floor under Dummy";
      }
    } else if (modeFighter.id === 'slivetireste') {
      if (chosen.slot === 'charged') {
        statusTag = preset === 'thermal' ? 'COLDSNAP WHIP' : 'ARC WHIPLASH';
        if (preset === 'thermal') rawDmg *= 1.2;
      } else if (chosen.slot === 'ultimate') {
        statusTag = 'HOLO TRAP';
      }
    } else if (chosen.id === 'sy_suit' || chosen.id === 'sy_ult' || chosen.id === 'syp_suit_bal' || chosen.id === 'syp_ult_bal') {
      healPct = isBal ? 14 : 22;
    }

    const armorFactor =
      modeFighter.id === 'anti_zero' ? 1 : Math.max(0.55, 1.12 - dummy.stats.defense / 185);
    const dmg = Math.max(12, Math.round(rawDmg * armorFactor));
    totalDamage += dmg;
    if (dmg > peakHit) peakHit = dmg;

    // Dummy absorbs and immediately resets HP (never dies!)
    const displayPct = Math.min(96, Math.max(2, Math.round((dmg / Math.max(180, modeFighter.maxHp)) * 42)));

    events.push({
      phaseIndex: Math.min(3, Math.floor((turn / totalTurns) * 4)),
      attackerSide: 'A',
      attackerIdx: 0,
      targetIdx: 0,
      sigil: modeFighter.sigil,
      attackerName: modeFighter.shortLabel,
      targetName,
      abilityId: chosen.id,
      moveLabel,
      abilitySlot: chosen.slot,
      effectKind: chosen.effectKind,
      loreReaction: loreReaction || (refId === 'training_dummy' ? 'Dummy absorbs impact and self-repairs (0 retaliation)' : undefined),
      statusTag: statusTag || 'IMMORTAL',
      damagePct: displayPct,
      damageVal: dmg,
      healPct,
      copiedSigil,
      isBlefiare,
      rngOutcome,
      attackerHpAfterPct: 100,
      targetHpAfterPct: 100,
      attackerHpVal: modeFighter.maxHp,
      attackerMaxHp: modeFighter.maxHp,
      targetHpVal: 9999,
      targetMaxHp: 9999,
      basicStackAfter: fState.basicCombo,
      chargedEvery: modeFighter.chargedEvery,
      ultChargeAfter: fState.ultCharge,
      targetUltChargeAfter: 0,
      isUltimate: chosen.slot === 'ultimate',
      ultCutsceneLine: chosen.slot === 'ultimate' ? chosen.cutsceneLine : undefined,
      isCrit,
    });
  }

  const simulation: BattleSimulationResult = {
    mode: '1v1',
    teamA: [modeFighter],
    teamB: [dummy],
    analysis: {
      loreConnection: {
        title: 'Training Dummy Sandbox · Zero Retaliation',
        body: `${dummy.name} holds stationary with ∞ Unbreakable HP and never throws attacks.`,
      },
      interactions: [],
      probA: 100,
      specialVerdict: 'Training Dummy Sandbox',
      decisiveFactor: `${modeFighter.shortLabel} freely tests combos, procs, and Ultimates.`,
    },
    winnerSide: 'A',
    winner: modeFighter,
    loser: dummy,
    phases: [
      { num: '01', title: 'Kit Opener', body: `${modeFighter.shortLabel} engages the Training Dummy.`, lead: 'A' },
      { num: '02', title: 'Ability Cycling', body: 'Tests Passive, Basic Attack, and Charged rotations.', lead: 'A' },
      { num: '03', title: 'Peak Burst Check', body: 'Records peak single-hit output and proc frequency.', lead: 'A' },
      { num: '04', title: 'Dummy Unbroken', body: 'Dummy self-repairs to full without retaliating.', lead: 'A' },
    ],
    momentum: [50, 75, 88, 95, 100],
    events,
    rng: {
      arenaCondition: 'Training Ground Sandbox',
      arenaEffect: 'Indestructible target practice · Dummy never attacks and never dies.',
      baseProbA: 100,
      effectiveProbA: 100,
      finalProbA: 100,
      decisiveRoll: 100,
      archetype: 'Kit Practice',
    },
    stanceA: stance,
    stanceB: 'balanced',
    mutators: DEFAULT_MUTATORS,
    balanceMode,
  };

  return {
    simulation,
    totalDamage,
    peakHit,
    ultTriggers,
    blefiareCount,
    rngLogs,
    endUltCharge: fState.ultCharge,
    endBasicCombo: fState.basicCombo,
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

function volumeScale(volumePct: number): number {
  return Math.max(0, Math.min(1, volumePct / 100));
}

export function playWheelTick(enabled: boolean, volume = 80): void {
  if (!enabled || volume <= 0) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const scale = volumeScale(volume);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(190, ctx.currentTime + 0.045);
    gain.gain.setValueAtTime(0.06 * scale, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.055);
  } catch {
    // Ignore audio blocks
  }
}

export function playResolveChime(enabled: boolean, volume = 80): void {
  if (!enabled || volume <= 0) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const scale = volumeScale(volume);
    const notes = [392, 493.88, 587.33];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t0 = ctx.currentTime + idx * 0.075;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.07 * scale, t0);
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

export function playCutsceneSfx(enabled: boolean, volume = 80): void {
  if (!enabled || volume <= 0) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const scale = volumeScale(volume);
    const t0 = ctx.currentTime;
    [220, 329.63, 440, 659.25].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq * 0.85, t0 + idx * 0.045);
      osc.frequency.exponentialRampToValueAtTime(freq, t0 + idx * 0.045 + 0.22);
      gain.gain.setValueAtTime(0.042 * scale, t0 + idx * 0.045);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + idx * 0.045 + 0.34);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0 + idx * 0.045);
      osc.stop(t0 + idx * 0.045 + 0.36);
    });
  } catch {
    // Ignore audio blocks
  }
}

export function playStrikeSfx(
  enabled: boolean,
  kind: 'hit' | 'crit' | 'block' | 'heal' | 'ultimate',
  volume = 80
): void {
  if (!enabled || volume <= 0) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const scale = volumeScale(volume);
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (kind === 'ultimate') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(190, t0);
      osc.frequency.exponentialRampToValueAtTime(52, t0 + 0.28);
      gain.gain.setValueAtTime(0.085 * scale, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.32);
    } else if (kind === 'crit') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(320, t0);
      osc.frequency.exponentialRampToValueAtTime(92, t0 + 0.14);
      gain.gain.setValueAtTime(0.06 * scale, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.17);
    } else if (kind === 'block') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(640, t0);
      osc.frequency.exponentialRampToValueAtTime(880, t0 + 0.09);
      gain.gain.setValueAtTime(0.045 * scale, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.11);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.12);
    } else if (kind === 'heal') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, t0);
      osc.frequency.exponentialRampToValueAtTime(783.99, t0 + 0.16);
      gain.gain.setValueAtTime(0.05 * scale, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.19);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(210, t0);
      osc.frequency.exponentialRampToValueAtTime(75, t0 + 0.08);
      gain.gain.setValueAtTime(0.048 * scale, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.09);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.1);
    }
  } catch {
    // Ignore audio blocks
  }
}
