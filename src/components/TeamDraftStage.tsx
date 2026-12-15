import { ArrowLeftRight, Heart, Lock, Shield, Shuffle, Swords, Unlock, Zap } from 'lucide-react';
import { motion } from 'motion/react';
import { ROLE_META } from '../data/warvelData';
import type { Combatant, CombatStance, MatchMode, MatchupAnalysis } from '../types/warvel';
import { computeTeamSynergy, STANCE_CONFIGS } from '../engine/matchupEngine';
import { FighterSigil } from './FighterSigil';

interface TeamDraftStageProps {
  mode: MatchMode;
  teamASize: number;
  teamBSize: number;
  availableCombatants: Combatant[];
  teamA: Combatant[];
  teamB: Combatant[];
  locksA: boolean[];
  locksB: boolean[];
  stanceA: CombatStance;
  stanceB: CombatStance;
  previewAnalysis: MatchupAnalysis;
  probA: number;
  isDuelRunning: boolean;
  isDuelResolved: boolean;
  isDark: boolean;
  onChangeSlot: (side: 'A' | 'B', slotIdx: number, id: string) => void;
  onToggleSlotLock: (side: 'A' | 'B', slotIdx: number) => void;
  onChangeTeamSize: (side: 'A' | 'B', size: number) => void;
  onApplyMatchRatio: (sizeA: number, sizeB: number) => void;
  onRandomizeTeam: (side: 'A' | 'B') => void;
  onRandomizeBoth: () => void;
  onSwapTeams: () => void;
  onStanceChange: (side: 'A' | 'B', stance: CombatStance) => void;
  onRunDuel: () => void;
}

const CUSTOM_RATIO_PRESETS: Array<{ a: number; b: number; label: string }> = [
  { a: 2, b: 2, label: '2v2' },
  { a: 3, b: 3, label: '3v3' },
  { a: 4, b: 4, label: '4v4' },
  { a: 5, b: 5, label: '5v5 War' },
  { a: 1, b: 5, label: '1v5 Boss' },
  { a: 2, b: 3, label: '2v3' },
  { a: 4, b: 2, label: '4v2' },
];

export function TeamDraftStage({
  teamASize,
  teamBSize,
  availableCombatants,
  teamA,
  teamB,
  locksA,
  locksB,
  stanceA,
  stanceB,
  previewAnalysis,
  probA,
  isDuelRunning,
  isDuelResolved,
  isDark,
  onChangeSlot,
  onToggleSlotLock,
  onChangeTeamSize,
  onApplyMatchRatio,
  onRandomizeTeam,
  onRandomizeBoth,
  onSwapTeams,
  onStanceChange,
  onRunDuel,
}: TeamDraftStageProps) {
  const synA = computeTeamSynergy(teamA);
  const synB = computeTeamSynergy(teamB);
  const probB = 100 - probA;
  const ratioLabel = `${teamA.length}v${teamB.length}`;

  const totalHpA = teamA.reduce((sum, m) => sum + m.maxHp, 0);
  const totalHpB = teamB.reduce((sum, m) => sum + m.maxHp, 0);

  const renderSquadColumn = (
    side: 'A' | 'B',
    squad: Combatant[],
    slotCount: number,
    locks: boolean[],
    stance: CombatStance,
    synergy: ReturnType<typeof computeTeamSynergy>,
    totalHp: number
  ) => {
    const isSideA = side === 'A';
    const accentHex = isSideA ? (isDark ? '#e05656' : '#a42c2d') : isDark ? '#5398db' : '#1e5274';
    const avgAtk =
      squad.length > 0
        ? Math.round(squad.reduce((acc, m) => acc + m.stats.offense, 0) / squad.length)
        : 0;

    return (
      <div className="board-card rounded-2xl overflow-hidden border border-[#cfd9d4] dark:border-[#293832] flex flex-col justify-between">
        <div
          className={`h-1.5 w-full ${
            isSideA ? 'bg-[#a42c2d] dark:bg-[#e05656]' : 'bg-[#1e5274] dark:bg-[#5398db]'
          }`}
        />

        <div className="p-4 sm:p-5 flex-1 flex flex-col gap-4">
          {/* Squad Header */}
          <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-[#cfd9d4] dark:border-[#293832]">
            <div className="flex flex-col gap-0.5 min-w-0">
              <div className="flex items-center gap-2">
                <h3
                  className={`font-headline font-bold text-base sm:text-lg ${
                    isSideA ? 'text-[#a42c2d] dark:text-[#e05656]' : 'text-[#1e5274] dark:text-[#5398db]'
                  }`}
                >
                  {isSideA ? 'Squad Alpha' : 'Squad Bravo'}
                </h3>
                <span className="px-2 py-0.5 rounded-md bg-[#eef2f0] dark:bg-[#16221e] border border-[#cfd9d4] dark:border-[#293832] font-mono-label text-[11px] font-bold text-[#131b18] dark:text-[#f2efe9] tabular-nums">
                  {slotCount} {slotCount === 1 ? 'Unit' : 'Units'}
                </span>
              </div>
              <div className="text-xs text-[#64756f] dark:text-[#8ea098] truncate">{synergy.note}</div>
            </div>

            <div className="flex items-center gap-1.5">
              <div
                className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-[#e3eae6] dark:bg-[#16221e] border border-[#cfd9d4] dark:border-[#293832]"
                role="group"
                aria-label={`${isSideA ? 'Alpha' : 'Bravo'} fighter count`}
              >
                {[1, 2, 3, 4, 5].map((n) => {
                  const active = slotCount === n;
                  return (
                    <button
                      key={n}
                      type="button"
                      onClick={() => onChangeTeamSize(side, n)}
                      className={`w-6 h-6 rounded text-[11px] font-mono-label font-semibold cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#28664b] text-white dark:bg-[#36986d] dark:text-[#0e1613]'
                          : 'text-[#43534d] dark:text-[#c0cbc6] hover:text-[#131b18] dark:hover:text-white'
                      }`}
                    >
                      {n}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={availableCombatants.length === 0}
                onClick={() => onRandomizeTeam(side)}
                className="min-h-[30px] px-2.5 py-1 rounded-lg border border-[#cfd9d4] dark:border-[#293832] bg-[#eef2f0] dark:bg-[#1e2c27] text-xs font-semibold text-[#131b18] dark:text-[#f2efe9] inline-flex items-center gap-1.5 hover:border-[#28664b] dark:hover:border-[#36986d] cursor-pointer disabled:opacity-45"
              >
                <Shuffle className="w-3 h-3" aria-hidden="true" />
                Roll
              </button>
            </div>
          </div>

          {/* Squad Power Summary Strip */}
          <div className="grid grid-cols-2 gap-2">
            <div className="px-3 py-2 rounded-xl bg-[#eef2f0] dark:bg-[#16221e] border border-[#cfd9d4] dark:border-[#293832] flex items-center justify-between">
              <span className="text-[11px] text-[#64756f] dark:text-[#8ea098] inline-flex items-center gap-1">
                <Heart className="w-3 h-3 text-[#28664b] dark:text-[#36986d]" aria-hidden="true" />
                Squad HP
              </span>
              <span className="font-mono-label text-xs font-bold text-[#131b18] dark:text-[#f2efe9] tabular-nums">
                {totalHp.toLocaleString()}
              </span>
            </div>
            <div className="px-3 py-2 rounded-xl bg-[#eef2f0] dark:bg-[#16221e] border border-[#cfd9d4] dark:border-[#293832] flex items-center justify-between">
              <span className="text-[11px] text-[#64756f] dark:text-[#8ea098] inline-flex items-center gap-1">
                <Zap className="w-3 h-3 text-[#8c5e14] dark:text-[#dfa53a]" aria-hidden="true" />
                Avg Offense
              </span>
              <span className="font-mono-label text-xs font-bold text-[#131b18] dark:text-[#f2efe9] tabular-nums">
                {avgAtk}
              </span>
            </div>
          </div>

          {/* Fighter Slot Cards */}
          <div className="flex flex-col gap-2">
            {Array.from({ length: slotCount }).map((_, idx) => {
              const member = squad[idx] || availableCombatants[0];
              const isLocked = Boolean(locks[idx]);
              const roleInfo = member ? ROLE_META[member.role] : null;
              return (
                <div
                  key={`${side}-slot-${idx}`}
                  className={`p-2.5 rounded-xl border transition-colors flex flex-col gap-2 ${
                    isLocked
                      ? 'bg-[#faf6ec] dark:bg-[#23261d] border-[#dfca9e] dark:border-[#dfa53a]/40'
                      : 'bg-[#eef2f0] dark:bg-[#1e2c27] border-[#cfd9d4] dark:border-[#293832]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono-label text-[10px] font-bold text-[#64756f] dark:text-[#8ea098] w-5 text-center shrink-0">
                      #{idx + 1}
                    </span>

                    <div className="w-8 h-8 rounded-lg bg-[#ffffff] dark:bg-[#16221e] border border-[#cfd9d4] dark:border-[#293832] flex items-center justify-center shrink-0">
                      {member && <FighterSigil sigil={member.sigil} color={accentHex} size={17} />}
                    </div>

                    <select
                      aria-label={`${isSideA ? 'Alpha' : 'Bravo'} slot ${idx + 1}`}
                      disabled={availableCombatants.length === 0}
                      value={member?.id || ''}
                      onChange={(e) => onChangeSlot(side, idx, e.target.value)}
                      className="flex-1 min-w-0 min-h-[34px] px-2.5 py-1 rounded-lg bg-[#ffffff] dark:bg-[#16221e] border border-[#b2c1ba] dark:border-[#394d45] text-xs font-semibold text-[#131b18] dark:text-[#f2efe9] cursor-pointer"
                    >
                      {availableCombatants.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      aria-pressed={isLocked}
                      aria-label={`Lock ${isSideA ? 'Alpha' : 'Bravo'} slot ${idx + 1}`}
                      title={isLocked ? 'Slot locked' : 'Lock slot against Randomize'}
                      onClick={() => onToggleSlotLock(side, idx)}
                      className={`p-1.5 rounded-lg border cursor-pointer transition-colors shrink-0 ${
                        isLocked
                          ? 'border-[#dfca9e] bg-[#faf3e4] text-[#8c5e14] dark:border-[#dfa53a]/40 dark:bg-[#dfa53a]/15 dark:text-[#dfa53a]'
                          : 'border-[#cfd9d4] dark:border-[#293832] bg-[#ffffff] dark:bg-[#16221e] text-[#64756f] dark:text-[#8ea098] hover:text-[#131b18] dark:hover:text-white'
                      }`}
                    >
                      {isLocked ? (
                        <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                    </button>
                  </div>

                  {member && roleInfo && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pl-7 text-[11px]">
                      <span className={`px-1.5 py-0.5 rounded border text-[10px] font-bold ${roleInfo.badgeCls}`}>
                        {roleInfo.label}
                      </span>
                      <div className="flex items-center gap-2.5 font-mono-label text-[10px] text-[#43534d] dark:text-[#c0cbc6] tabular-nums">
                        <span>{member.maxHp} HP</span>
                        <span>ATK {member.stats.offense}</span>
                        <span>DEF {member.stats.defense}</span>
                        <span className="hidden sm:inline">ULT {member.chargedEvery}H</span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Squad Stance Pill Group */}
          <div className="pt-1 flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-[#131b18] dark:text-[#f2efe9] inline-flex items-center gap-1">
                <Shield className="w-3 h-3 text-[#28664b] dark:text-[#36986d]" aria-hidden="true" />
                Squad Stance
              </span>
              <span className="text-[#64756f] dark:text-[#8ea098]">
                {STANCE_CONFIGS[stance].summary}
              </span>
            </div>
            <div
              className="grid grid-cols-4 gap-1 p-1 rounded-lg bg-[#eef2f0] dark:bg-[#16221e] border border-[#cfd9d4] dark:border-[#293832]"
              role="group"
              aria-label={`${isSideA ? 'Alpha' : 'Bravo'} squad stance`}
            >
              {(Object.keys(STANCE_CONFIGS) as CombatStance[]).map((st) => {
                const active = stance === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => onStanceChange(side, st)}
                    className={`min-h-[30px] px-1.5 rounded-md text-[11px] font-semibold cursor-pointer transition-colors truncate ${
                      active
                        ? 'bg-[#28664b] text-white dark:bg-[#36986d] dark:text-[#0e1613]'
                        : 'text-[#43534d] dark:text-[#c0cbc6] hover:text-[#131b18] dark:hover:text-white'
                    }`}
                  >
                    {STANCE_CONFIGS[st].label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Ratio Preset Header Strip */}
      <div className="board-card rounded-2xl px-4 py-3 border border-[#cfd9d4] dark:border-[#293832] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <span className="text-xs font-bold text-[#131b18] dark:text-[#f2efe9]">
            Custom Squad Matchup ({ratioLabel})
          </span>
          <span className="text-[11px] text-[#64756f] dark:text-[#8ea098]">
            Set any 1v1 up to 5v5 ratio or pick a preset below. Lock key fighters before rolling.
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {CUSTOM_RATIO_PRESETS.map((p) => {
            const active = teamASize === p.a && teamBSize === p.b;
            return (
              <button
                key={p.label}
                type="button"
                onClick={() => onApplyMatchRatio(p.a, p.b)}
                className={`min-h-[30px] px-2.5 py-1 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                  active
                    ? 'border-[#1b4b36] bg-[#28664b] text-white dark:bg-[#36986d] dark:border-[#36986d] dark:text-[#0e1613]'
                    : 'border-[#cfd9d4] dark:border-[#293832] bg-[#eef2f0] dark:bg-[#1e2c27] text-[#43534d] dark:text-[#c0cbc6] hover:border-[#28664b]'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3-Column Tactical Draft Board */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_248px_minmax(0,1fr)] gap-5 items-stretch">
        {renderSquadColumn('A', teamA, teamA.length, locksA, stanceA, synA, totalHpA)}

        {/* Center Command Spine */}
        <div className="board-card rounded-2xl overflow-hidden border border-[#cfd9d4] dark:border-[#293832] flex flex-col">
          <div className="h-1.5 w-full bg-[#8c5e14] dark:bg-[#dfa53a]" />
          <div className="p-5 flex-1 flex flex-col items-center justify-between gap-4 text-center">
            <div className="flex items-center justify-between w-full text-xs font-semibold uppercase tracking-wider text-[#64756f] dark:text-[#8ea098]">
              <span>{ratioLabel} Command</span>
              <button
                type="button"
                onClick={onSwapTeams}
                title="Swap Squad Alpha and Squad Bravo"
                className="p-1.5 rounded-lg hover:bg-[#eef2f0] dark:hover:bg-[#1e2c27] text-[#43534d] dark:text-[#c0cbc6] cursor-pointer"
                aria-label="Swap Teams"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="relative flex items-center justify-center w-20 h-20">
              <div className="absolute inset-0 rounded-full border border-dashed border-[#b2c1ba] dark:border-[#394d45]" />
              <div className="w-15 h-15 rounded-full bg-[#faf3e4] dark:bg-[#dfa53a]/15 border border-[#dfca9e] dark:border-[#dfa53a]/40 flex items-center justify-center shadow-sm">
                <span className="font-headline font-bold text-lg text-[#8c5e14] dark:text-[#dfa53a]">
                  {ratioLabel}
                </span>
              </div>
            </div>

            <div className="w-full flex flex-col gap-2">
              <div className="flex items-center justify-between font-mono-label text-xs tabular-nums">
                <span className="text-[#a42c2d] dark:text-[#e05656] font-semibold">{probA}%</span>
                <span className="font-sans text-[11px] text-[#64756f] dark:text-[#8ea098]">
                  {isDuelRunning ? 'Arena Odds' : isDuelResolved ? 'Climax Odds' : 'Projected'}
                </span>
                <span className="text-[#1e5274] dark:text-[#5398db] font-semibold">{probB}%</span>
              </div>
              <div className="h-2.5 rounded-full bg-[#e3eae6] dark:bg-[#1e2c27] overflow-hidden flex p-0.5 gap-0.5">
                <motion.div
                  className="h-full bg-[#a42c2d] dark:bg-[#e05656] rounded-l-full"
                  initial={false}
                  animate={{ width: `${probA}%` }}
                  transition={{ type: 'spring', stiffness: 180, damping: 24 }}
                />
                <motion.div
                  className="h-full bg-[#1e5274] dark:bg-[#5398db] rounded-r-full"
                  initial={false}
                  animate={{ width: `${probB}%` }}
                  transition={{ type: 'spring', stiffness: 180, damping: 24 }}
                />
              </div>

              <div className="flex items-center justify-between text-[11px] font-mono-label text-[#64756f] dark:text-[#8ea098] pt-1 tabular-nums">
                <span>{totalHpA} HP</span>
                <span>Total Pool</span>
                <span>{totalHpB} HP</span>
              </div>

              {previewAnalysis.loreConnection && (
                <div className="mt-1 pt-2 border-t border-[#cfd9d4] dark:border-[#293832] text-xs font-medium text-[#8c5e14] dark:text-[#dfa53a] leading-snug">
                  {previewAnalysis.loreConnection.title}
                </div>
              )}
            </div>

            <div className="w-full flex flex-col gap-2">
              <button
                type="button"
                disabled={isDuelRunning || availableCombatants.length === 0}
                onClick={onRunDuel}
                className="w-full min-h-[44px] px-4 py-2 rounded-lg border border-[#1b4b36] bg-[#28664b] dark:bg-[#36986d] dark:border-[#36986d] text-white dark:text-[#0e1613] text-xs font-semibold whitespace-nowrap inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45"
              >
                <Swords className="w-3.5 h-3.5" aria-hidden="true" />
                {isDuelRunning ? 'Clashing…' : isDuelResolved ? 'Run Squad Duel Again' : 'Run Duel'}
              </button>

              <button
                type="button"
                disabled={availableCombatants.length === 0}
                onClick={onRandomizeBoth}
                className="w-full min-h-[40px] px-4 py-2 rounded-lg border border-[#cfd9d4] dark:border-[#293832] bg-[#ffffff] dark:bg-[#1e2c27] text-[#131b18] dark:text-[#f2efe9] text-xs font-semibold whitespace-nowrap inline-flex items-center justify-center gap-2 hover:bg-[#eef2f0] dark:hover:bg-[#253630] cursor-pointer disabled:opacity-45"
              >
                <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
                Randomize Squads
              </button>
            </div>
          </div>
        </div>

        {renderSquadColumn('B', teamB, teamB.length, locksB, stanceB, synB, totalHpB)}
      </div>
    </div>
  );
}
