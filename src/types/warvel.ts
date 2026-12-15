export type CombatantCategory = 'cosmic' | 'powerhouse' | 'tactical' | 'guardian';

export type CombatRole =
  | 'tank'
  | 'fighter'
  | 'ranged'
  | 'dealer'
  | 'freedom'
  | 'infiltrator';

export type CombatStance = 'balanced' | 'aggressive' | 'fortified' | 'tactical';

export type BalanceMode = 'lore' | 'balanced';

export type MatchMode = '1v1' | '2v2' | '4v4' | 'custom';

export type SeriesFormat = 'single' | 'bo3' | 'bo5';

export interface BattleMutators {
  equalized: boolean;
  highVolatility: boolean;
  suddenDeath: boolean;
  noHax: boolean;
}

export type StageSpeed = 0.5 | 1 | 2;

export type StageBackdrop = 'auto' | 'emerald' | 'obsidian' | 'crimson';

export interface ArenaSettings {
  soundEnabled: boolean;
  soundVolume: number;
  combatSfxEnabled: boolean;
  isDark: boolean;
  stageBackdrop: StageBackdrop;
  cutscenesEnabled: boolean;
  defaultSpeed: StageSpeed;
  screenShakeEnabled: boolean;
  showFloatingDamage: boolean;
  fastMode: boolean;
  allowMirror: boolean;
}

export type SigilType =
  | 'chess'
  | 'solar'
  | 'paradox'
  | 'pistols'
  | 'eye'
  | 'roulette'
  | 'hazard'
  | 'hellstar'
  | 'holo'
  | 'sonic'
  | 'helix'
  | 'blade'
  | 'guardian'
  | 'morph'
  | 'flame'
  | 'dummy';

export type KitSlotType = 'passive' | 'attack' | 'charged' | 'ultimate';

export type KitEffectKind =
  | 'damage'
  | 'burst'
  | 'absorb'
  | 'defense'
  | 'stealth'
  | 'control'
  | 'gamble'
  | 'adapt'
  | 'banish'
  | 'bypass'
  | 'deceive';

export interface KitAbility {
  id: string;
  slot: KitSlotType;
  name: string;
  summary: string;
  effectKind: KitEffectKind;
  powerRatio: number;
  triggerRequirement: string;
  ultGain: number;
  cutsceneLine?: string;
}

export interface CombatantStats {
  offense: number;
  defense: number;
  tactics: number;
  hax: number;
  mobility: number;
}

export interface Combatant {
  id: string;
  name: string;
  fullName: string;
  shortLabel: string;
  title: string;
  category: CombatantCategory;
  role: CombatRole;
  roleNote: string;
  maxHp: number;
  chargedEvery: number;
  ultMaxCharge: number;
  species: string;
  stats: CombatantStats;
  tier: number;
  tags: string[];
  kit: KitAbility[];
  abilities: string[];
  weakness: string;
  loreNote: string;
  sigil: SigilType;
}

export interface UnprofiledCharacter {
  name: string;
  status: string;
  note: string;
}

export interface LoreConnection {
  title: string;
  body: string;
}

export interface MatchupInteraction {
  title: string;
  body: string;
}

export interface MatchupAnalysis {
  loreConnection: LoreConnection | null;
  interactions: MatchupInteraction[];
  probA: number;
  specialVerdict: string | null;
  decisiveFactor: string;
  synergyLabelA?: string;
  synergyLabelB?: string;
}

export interface BattlePhase {
  num: string;
  title: string;
  body: string;
  lead: 'A' | 'B';
}

export interface FightKeyframeEvent {
  phaseIndex: number; // 0..3
  attackerSide: 'A' | 'B';
  attackerIdx: number;
  targetIdx: number;
  sigil: SigilType;
  attackerName: string;
  targetName: string;
  abilityId?: string;
  moveLabel: string;
  abilitySlot?: KitSlotType;
  effectKind?: KitEffectKind;
  loreReaction?: string;
  statusTag?: string;
  damagePct: number;
  damageVal?: number;
  healPct?: number;
  dodged?: boolean;
  copiedSigil?: SigilType;
  isBlefiare?: boolean;
  rngOutcome?: string;
  attackerHpAfterPct?: number;
  targetHpAfterPct?: number;
  attackerHpVal?: number;
  attackerMaxHp?: number;
  targetHpVal?: number;
  targetMaxHp?: number;
  basicStackAfter?: number;
  chargedEvery?: number;
  ultChargeAfter?: number;
  targetUltChargeAfter?: number;
  isUltimate?: boolean;
  ultCutsceneLine?: string;
  isCrit: boolean;
}

export interface RngMatchSummary {
  arenaCondition: string;
  arenaEffect: string;
  baseProbA: number;
  effectiveProbA: number;
  finalProbA: number;
  decisiveRoll: number;
  archetype: string;
}

export interface BattleSimulationResult {
  mode: MatchMode;
  teamA: Combatant[];
  teamB: Combatant[];
  analysis: MatchupAnalysis;
  winnerSide: 'A' | 'B';
  winner: Combatant;
  loser: Combatant;
  phases: BattlePhase[];
  momentum: number[];
  events: FightKeyframeEvent[];
  rng: RngMatchSummary;
  stanceA: CombatStance;
  stanceB: CombatStance;
  mutators: BattleMutators;
  balanceMode?: BalanceMode;
}

export interface SeriesSimulationResult {
  format: SeriesFormat;
  rounds: BattleSimulationResult[];
  winsA: number;
  winsB: number;
  seriesWinnerSide: 'A' | 'B';
  seriesWinner: Combatant;
  seriesLoser: Combatant;
}

export interface MonteCarloSummary {
  runs: number;
  winsA: number;
  winsB: number;
  upsets: number;
  avgRoll: number;
  topArchetype: string;
  arenaBreakdown: Array<{ name: string; count: number; aWinRate: number }>;
}

export interface MatchHistoryEntry {
  idA: string;
  idB: string;
  nameA: string;
  nameB: string;
  winnerId: string;
  winnerName: string;
  probA: number;
  wasUpset?: boolean;
  seriesLabel?: string;
  mode?: MatchMode;
  balanceMode?: BalanceMode;
  timestamp: string;
}

export interface CombatantRecord {
  wins: number;
  losses: number;
}
