import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Award, Check, Copy, Dices, Lock, RotateCcw, Sparkles, Swords } from 'lucide-react';
import type {
  ArenaSettings,
  BalanceMode,
  BattleSimulationResult,
  Combatant,
  MatchMode,
  SeriesFormat,
  SeriesSimulationResult,
} from '../types/warvel';
import { ARENA_BANNER_IMAGE } from '../data/visualAssets';
import { ROLE_META } from '../data/warvelData';
import { STANCE_CONFIGS } from '../engine/matchupEngine';
import { AnimatedFightStage } from './AnimatedFightStage';
import { FighterSigil } from './FighterSigil';
import { MomentumChart } from './MomentumChart';

interface BattleSimulationProps {
  matchMode: MatchMode;
  balanceMode: BalanceMode;
  teamA: Combatant[];
  teamB: Combatant[];
  previewProbA: number;
  seriesFormat: SeriesFormat;
  seriesResult: SeriesSimulationResult | null;
  activeRoundIndex: number;
  simulationKey: number;
  visiblePhases: number;
  isBusy: boolean;
  isDark: boolean;
  settings: ArenaSettings;
  onToggleCutscenes: () => void;
  onSelectRound: (idx: number) => void;
  onRunDuel: () => void;
}

const SEALED_PHASE_SLOTS = [
  { num: '01', label: 'Opening Exchange' },
  { num: '02', label: 'Signature Escalation' },
  { num: '03', label: 'Turning Point' },
  { num: '04', label: 'Decisive Climax' },
];

export function BattleSimulation({
  matchMode,
  balanceMode,
  teamA,
  teamB,
  previewProbA,
  seriesFormat,
  seriesResult,
  activeRoundIndex,
  simulationKey,
  visiblePhases,
  isBusy,
  isDark,
  settings,
  onToggleCutscenes,
  onSelectRound,
  onRunDuel,
}: BattleSimulationProps) {
  const [bannerError, setBannerError] = useState(false);
  const [copiedReport, setCopiedReport] = useState(false);
  const [kitIdxA, setKitIdxA] = useState(0);
  const [kitIdxB, setKitIdxB] = useState(0);
  const previewProbB = 100 - previewProbA;

  const isSingleDuel = matchMode === '1v1' && teamA.length === 1 && teamB.length === 1;
  const ratioTag = `${teamA.length}v${teamB.length}`;
  const leadA = teamA[0];
  const leadB = teamB[0];
  const labelA = isSingleDuel ? leadA.name : `Squad Alpha (${teamA.map((m) => m.shortLabel).join(', ')})`;
  const labelB = isSingleDuel ? leadB.name : `Squad Bravo (${teamB.map((m) => m.shortLabel).join(', ')})`;
  const shortA = isSingleDuel ? leadA.shortLabel : 'Alpha';
  const shortB = isSingleDuel ? leadB.shortLabel : 'Bravo';

  const isStaged = seriesResult === null;
  const rounds = seriesResult?.rounds || [];
  const totalRounds = rounds.length;
  const clampedRoundIdx = Math.min(activeRoundIndex, Math.max(0, totalRounds - 1));
  const currentRound: BattleSimulationResult | null = rounds[clampedRoundIdx] || null;
  const isFinalRoundOfSeries = clampedRoundIdx === totalRounds - 1;
  const isRunning = seriesResult !== null && visiblePhases < 4;
  const isResolved = seriesResult !== null && visiblePhases >= 4;

  const formatLabel =
    seriesFormat === 'bo5' ? 'Best of 5' : seriesFormat === 'bo3' ? 'Best of 3' : 'Single Duel';

  const buttonLabel = isRunning
    ? 'Duel in Progress…'
    : isResolved
      ? seriesFormat === 'single'
        ? 'Run Duel Again'
        : `Run ${formatLabel} Again`
      : seriesFormat === 'single'
        ? 'Run Duel'
        : `Run ${formatLabel}`;

  const handleCopyReport = () => {
    if (!currentRound) return;
    const activeMutators = Object.entries(currentRound.mutators)
      .filter(([, val]) => val)
      .map(([k]) => k)
      .join(', ');
    const rulesetLabel =
      (currentRound.balanceMode || balanceMode) === 'balanced' ? 'Balanced Fight' : 'Lore Canon';
    const report = [
      `Warvel Arena Report (${ratioTag} · ${formatLabel} · ${rulesetLabel})`,
      `Matchup: ${labelA} vs ${labelB}`,
      `Arena: ${currentRound.rng.arenaCondition}`,
      `Stances: ${STANCE_CONFIGS[currentRound.stanceA].label} vs ${STANCE_CONFIGS[currentRound.stanceB].label}`,
      activeMutators ? `Mutators: ${activeMutators}` : 'Mutators: Standard',
      `Climax Odds: ${shortA} ${currentRound.rng.finalProbA}% vs ${shortB} ${100 - currentRound.rng.finalProbA}%`,
      `Decisive d100 Roll: ${currentRound.rng.decisiveRoll}`,
      `Winner: ${currentRound.winner.name} (${currentRound.rng.archetype})`,
    ].join('\n');

    navigator.clipboard?.writeText(report).then(() => {
      setCopiedReport(true);
      window.setTimeout(() => setCopiedReport(false), 1800);
    }).catch(() => {});
  };

  return (
    <section
      id="simulation"
      aria-labelledby="heading-sim"
      className="flex flex-col gap-5 scroll-mt-20"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-0.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#28664b] dark:text-[#36986d]">
            Battle Theater · {ratioTag} · {formatLabel} · {balanceMode === 'balanced' ? 'Balanced Fight' : 'Lore Canon'}
          </span>
          <h2 id="heading-sim" className="font-headline font-bold text-xl sm:text-2xl text-[#131b18] dark:text-[#f2efe9]">
            Animated Fight Stage &amp; Resolution
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isResolved && currentRound && (
            <button
              type="button"
              onClick={handleCopyReport}
              className="min-h-[42px] px-4 py-2 rounded-lg border border-[#cfd9d4] dark:border-[#293832] bg-[#ffffff] dark:bg-[#1e2c27] text-xs font-semibold text-[#131b18] dark:text-[#f2efe9] whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copiedReport ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#28664b] dark:text-[#36986d]" aria-hidden="true" />
                  Copied Report
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  Copy Match Report
                </>
              )}
            </button>
          )}

          <motion.button
            type="button"
            whileHover={{ scale: isBusy || isRunning ? 1 : 1.02 }}
            whileTap={{ scale: isBusy || isRunning ? 1 : 0.98 }}
            disabled={isBusy || isRunning}
            onClick={onRunDuel}
            className={`min-h-[42px] px-5 py-2 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
              isStaged
                ? 'border-[#1b4b36] bg-[#28664b] text-white hover:bg-[#1b4b36] dark:bg-[#36986d] dark:border-[#36986d] dark:text-[#0e1613]'
                : 'border-[#7a1e1f] bg-[#a42c2d] text-white hover:bg-[#7a1e1f] dark:bg-[#e05656] dark:border-[#e05656] dark:text-[#0e1613]'
            }`}
          >
            {isResolved ? (
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Swords className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            {buttonLabel}
          </motion.button>
        </div>
      </div>

      {/* Live 2D Animated Fight Canvas */}
      <AnimatedFightStage
        teamA={teamA}
        teamB={teamB}
        simulation={currentRound}
        visiblePhases={visiblePhases}
        simulationKey={simulationKey}
        isDark={isDark}
        cutscenesEnabled={settings.cutscenesEnabled}
        screenShakeEnabled={settings.screenShakeEnabled}
        showFloatingDamage={settings.showFloatingDamage}
        combatSfxEnabled={settings.combatSfxEnabled}
        soundEnabled={settings.soundEnabled}
        soundVolume={settings.soundVolume}
        defaultSpeed={settings.defaultSpeed}
        stageBackdrop={settings.stageBackdrop}
        onToggleCutscenes={onToggleCutscenes}
      />

      {/* Active Canon Kits Breakdown (Always visible in Arena) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        {[
          {
            side: 'A' as const,
            team: teamA,
            idx: Math.min(kitIdxA, Math.max(0, teamA.length - 1)),
            onSelectIdx: setKitIdxA,
            borderCls: 'border-[#e3bcbc] dark:border-[#e05656]/35',
            barCls: 'bg-[#a42c2d] dark:bg-[#e05656]',
            textCls: 'text-[#a42c2d] dark:text-[#e05656]',
            bgBadgeCls: 'bg-[#fbf0f0] dark:bg-[#e05656]/15',
            accentHex: isDark ? '#e05656' : '#a42c2d',
          },
          {
            side: 'B' as const,
            team: teamB,
            idx: Math.min(kitIdxB, Math.max(0, teamB.length - 1)),
            onSelectIdx: setKitIdxB,
            borderCls: 'border-[#b6cde0] dark:border-[#5398db]/35',
            barCls: 'bg-[#1e5274] dark:bg-[#5398db]',
            textCls: 'text-[#1e5274] dark:text-[#5398db]',
            bgBadgeCls: 'bg-[#eef4f9] dark:bg-[#5398db]/15',
            accentHex: isDark ? '#5398db' : '#1e5274',
          },
        ].map((corner) => {
          const fighter = corner.team[corner.idx] || corner.team[0];
          return (
            <div
              key={`arena-kit-${corner.side}`}
              className={`board-card rounded-2xl overflow-hidden border ${corner.borderCls} flex flex-col`}
            >
              <div className={`h-1 w-full ${corner.barCls}`} />
              <div className="p-5 flex flex-col gap-3.5">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#cfd9d4] dark:border-[#293832]">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${corner.bgBadgeCls}`}
                    >
                      <FighterSigil sigil={fighter.sigil} color={corner.accentHex} size={22} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className={`font-semibold uppercase tracking-wider ${corner.textCls}`}>
                          Corner {corner.side} Kit · T{fighter.tier}
                        </span>
                        <span aria-hidden="true" className="text-[#b2c1ba] dark:text-[#394d45]">·</span>
                        <span className="font-mono-label font-semibold uppercase text-[#43534d] dark:text-[#c0cbc6]">
                          {ROLE_META[fighter.role].label}
                        </span>
                        <span aria-hidden="true" className="text-[#b2c1ba] dark:text-[#394d45]">·</span>
                        <span className="font-mono-label font-semibold text-[#1b4b36] dark:text-[#56b88e] tabular-nums">
                          {fighter.maxHp} HP
                        </span>
                      </div>
                      <h3 className="font-headline font-bold text-base text-[#131b18] dark:text-[#f2efe9] truncate">
                        {fighter.name}
                      </h3>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    {corner.team.length > 1 && (
                      <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#e3eae6] dark:bg-[#1e2c27] border border-[#cfd9d4] dark:border-[#293832]">
                        {corner.team.map((m, idx) => (
                          <button
                            key={`${corner.side}-${m.id}-${idx}`}
                            type="button"
                            onClick={() => corner.onSelectIdx(idx)}
                            className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer transition-colors ${
                              idx === corner.idx
                                ? 'bg-[#ffffff] dark:bg-[#16221e] text-[#131b18] dark:text-[#f2efe9] shadow-sm'
                                : 'text-[#43534d] dark:text-[#c0cbc6]'
                            }`}
                          >
                            {m.shortLabel}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                <p className="text-xs text-[#43534d] dark:text-[#c0cbc6] leading-relaxed -mt-1">
                  <strong className="font-semibold text-[#131b18] dark:text-[#f2efe9]">
                    Role Logic:
                  </strong>{' '}
                  {fighter.roleNote}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {fighter.kit.map((skill) => {
                    const slotTone =
                      skill.slot === 'ultimate'
                        ? 'text-[#a42c2d] dark:text-[#e05656]'
                        : skill.slot === 'passive'
                          ? 'text-[#8c5e14] dark:text-[#dfa53a]'
                          : skill.slot === 'charged'
                            ? 'text-[#1e5274] dark:text-[#5398db]'
                            : 'text-[#28664b] dark:text-[#36986d]';
                    const slotTag =
                      skill.slot === 'ultimate'
                        ? 'ULTIMATE · 100%'
                        : skill.slot === 'charged'
                          ? `CHARGED · ${fighter.chargedEvery} HITS`
                          : skill.slot === 'passive'
                            ? 'PASSIVE'
                            : 'ATTACK';
                    return (
                      <div
                        key={skill.id}
                        className="p-3 rounded-xl bg-[#eef2f0] dark:bg-[#1e2c27] border border-[#cfd9d4] dark:border-[#293832] flex flex-col gap-1"
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-xs font-bold text-[#131b18] dark:text-[#f2efe9] leading-snug">
                            {skill.name}
                          </span>
                          <span
                            className={`font-mono-label text-[9px] font-bold uppercase shrink-0 ${slotTone}`}
                          >
                            {slotTag}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#43534d] dark:text-[#c0cbc6] leading-relaxed">
                          {skill.summary}
                        </p>
                        {skill.cutsceneLine && (
                          <div className="text-[10px] italic text-[#7a1e1f] dark:text-[#f28585] pt-0.5">
                            &ldquo;{skill.cutsceneLine}&rdquo;
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="text-[11px] text-[#64756f] dark:text-[#8ea098] pt-1">
                  <strong className="font-semibold text-[#131b18] dark:text-[#f2efe9]">
                    {balanceMode === 'balanced' ? 'Balanced Rule / Limit:' : 'Canon Rule / Limit:'}
                  </strong>{' '}
                  {fighter.weakness}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {isStaged || !currentRound ? (
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] gap-5 items-stretch">
          <div className="board-card rounded-2xl overflow-hidden border border-[#cfd9d4] dark:border-[#293832] flex flex-col justify-between">
            <div className="relative min-h-[220px] flex flex-col justify-end overflow-hidden bg-[#16221e]">
              {!bannerError ? (
                <img
                  src={ARENA_BANNER_IMAGE}
                  alt="Ancient stone mountain amphitheater overlooking pine valleys"
                  referrerPolicy="no-referrer"
                  onError={() => setBannerError(true)}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-[#1b2b24] via-[#131b18] to-[#1e2c27]" />
              )}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#0e1613]/95 via-[#0e1613]/70 to-[#0e1613]/25"
              />

              <div className="relative p-6 flex flex-col gap-3">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#dfa53a]">
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Winner Sealed</span>
                  <span aria-hidden="true" className="text-white/40">·</span>
                  <span className="text-white/80">Match Not Started</span>
                </div>

                <h3
                  className="font-headline font-bold text-xl sm:text-2xl text-[#f2efe9] leading-tight"
                  style={{ textWrap: 'balance' }}
                >
                  {labelA} vs {labelB}
                </h3>

                <p className="text-sm text-[#d6dfdb] leading-relaxed max-w-[58ch]">
                  Projected odds are shown below, while the winner stays hidden until{' '}
                  <strong className="font-semibold text-white">Run Duel</strong> rolls the arena
                  condition and plays out all four combat phases.
                </p>
              </div>
            </div>

            <div className="p-5 sm:p-6 flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2 text-xs font-mono-label tabular-nums">
                  <span className="text-[#a42c2d] dark:text-[#e05656] font-semibold">
                    {shortA} {previewProbA}%
                  </span>
                  <span className="text-[#64756f] dark:text-[#8ea098] font-sans font-medium">
                    Projected Odds
                  </span>
                  <span className="text-[#1e5274] dark:text-[#5398db] font-semibold">
                    {shortB} {previewProbB}%
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-[#e3eae6] dark:bg-[#1e2c27] overflow-hidden flex p-0.5 gap-0.5">
                  <motion.div
                    className="bg-[#a42c2d] dark:bg-[#e05656] h-full rounded-l-full"
                    initial={false}
                    animate={{ width: `${previewProbA}%` }}
                    transition={{ type: 'spring', stiffness: 180, damping: 24 }}
                  />
                  <motion.div
                    className="bg-[#1e5274] dark:bg-[#5398db] h-full rounded-r-full"
                    initial={false}
                    animate={{ width: `${previewProbB}%` }}
                    transition={{ type: 'spring', stiffness: 180, damping: 24 }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="board-card rounded-2xl p-6 border border-[#cfd9d4] dark:border-[#293832] flex flex-col justify-between gap-4">
            <div className="flex items-end justify-between gap-4 pb-3 border-b border-[#cfd9d4] dark:border-[#293832]">
              <div>
                <span className="text-xs font-medium text-[#64756f] dark:text-[#8ea098]">
                  4-Phase Sequence
                </span>
                <h3 className="font-headline font-bold text-lg text-[#131b18] dark:text-[#f2efe9]">
                  Play-by-Play Chronicle
                </h3>
              </div>
              <span className="font-mono-label text-xs text-[#8c5e14] dark:text-[#dfa53a] font-medium">
                Awaiting Duel
              </span>
            </div>

            <ol className="flex flex-col divide-y divide-[#cfd9d4] dark:divide-[#293832] m-0 p-0 list-none">
              {SEALED_PHASE_SLOTS.map((slot) => (
                <li
                  key={slot.num}
                  className="py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono-label text-xs font-semibold text-[#64756f] dark:text-[#8ea098] tabular-nums shrink-0">
                      {slot.num}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#131b18] dark:text-[#f2efe9]">
                        {slot.label}
                      </div>
                      <div className="text-xs text-[#64756f] dark:text-[#8ea098] truncate">
                        Sealed until the duel begins.
                      </div>
                    </div>
                  </div>
                  <Lock className="w-3.5 h-3.5 text-[#b2c1ba] dark:text-[#394d45] shrink-0" aria-hidden="true" />
                </li>
              ))}
            </ol>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {seriesResult.format !== 'single' && (
            <div className="board-card rounded-2xl p-4 sm:p-5 border border-[#cfd9d4] dark:border-[#293832] flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4 text-sm">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#8c5e14] dark:text-[#dfa53a]">
                  {formatLabel} Score
                </span>
                <div className="flex items-center gap-2 font-mono-label tabular-nums">
                  <span className="font-bold text-[#a42c2d] dark:text-[#e05656]">
                    {shortA} {isRunning ? '–' : seriesResult.winsA}
                  </span>
                  <span className="text-[#64756f] dark:text-[#8ea098]">:</span>
                  <span className="font-bold text-[#1e5274] dark:text-[#5398db]">
                    {isRunning ? '–' : seriesResult.winsB} {shortB}
                  </span>
                </div>
                {!isRunning && (
                  <span className="text-xs font-semibold text-[#28664b] dark:text-[#36986d]">
                    · {seriesResult.seriesWinner.shortLabel} Wins Series {seriesResult.winsA}–
                    {seriesResult.winsB}
                  </span>
                )}
              </div>

              {!isRunning && (
                <div
                  className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#e3eae6] dark:bg-[#1e2c27] border border-[#cfd9d4] dark:border-[#293832]"
                  role="group"
                  aria-label="Inspect series round"
                >
                  {rounds.map((r, i) => (
                    <button
                      key={`round-${i}`}
                      type="button"
                      onClick={() => onSelectRound(i)}
                      className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                        i === clampedRoundIdx
                          ? 'bg-[#ffffff] dark:bg-[#16221e] text-[#131b18] dark:text-[#f2efe9] shadow-sm'
                          : 'text-[#43534d] dark:text-[#c0cbc6] hover:text-[#131b18] dark:hover:text-white'
                      }`}
                    >
                      Round {i + 1} ({r.winner.shortLabel})
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <ResolvedOrRunningSimulation
            labelA={labelA}
            labelB={labelB}
            shortA={shortA}
            shortB={shortB}
            fighterA={leadA}
            fighterB={leadB}
            simulation={currentRound}
            seriesResult={seriesResult}
            roundNumber={clampedRoundIdx + 1}
            isFinalRoundOfSeries={isFinalRoundOfSeries}
            simulationKey={simulationKey}
            visiblePhases={isFinalRoundOfSeries ? visiblePhases : 4}
            isRunning={isRunning && isFinalRoundOfSeries}
            isDark={isDark}
          />
        </div>
      )}
    </section>
  );
}

function ResolvedOrRunningSimulation({
  labelA,
  labelB,
  shortA,
  shortB,
  fighterA,
  fighterB,
  simulation,
  seriesResult,
  roundNumber,
  isFinalRoundOfSeries,
  simulationKey,
  visiblePhases,
  isRunning,
  isDark,
}: {
  labelA: string;
  labelB: string;
  shortA: string;
  shortB: string;
  fighterA: Combatant;
  fighterB: Combatant;
  simulation: BattleSimulationResult;
  seriesResult: SeriesSimulationResult;
  roundNumber: number;
  isFinalRoundOfSeries: boolean;
  simulationKey: number;
  visiblePhases: number;
  isRunning: boolean;
  isDark: boolean;
}) {
  const { analysis, winnerSide, winner, loser, phases, momentum, rng, stanceA, stanceB } =
    simulation;
  const displayProbA = isRunning ? rng.effectiveProbA : rng.finalProbA;
  const displayProbB = 100 - displayProbA;
  const isWinnerA = winnerSide === 'A';
  const exploitText = isWinnerA ? fighterB.weakness : fighterA.weakness;
  const winnerProb = isWinnerA ? rng.finalProbA : 100 - rng.finalProbA;
  const isUpset = winnerProb < 50 && !analysis.specialVerdict?.includes('Royal Command');

  return (
    <>
      <div
        className={`board-card rounded-2xl overflow-hidden border ${
          isRunning
            ? 'border-[#dfca9e] dark:border-[#dfa53a]/40'
            : isWinnerA
              ? 'border-[#e3bcbc] dark:border-[#e05656]/40'
              : 'border-[#b6cde0] dark:border-[#5398db]/40'
        }`}
      >
        <div
          className={`h-1 w-full ${
            isRunning
              ? 'bg-[#8c5e14] dark:bg-[#dfa53a]'
              : isWinnerA
                ? 'bg-[#a42c2d] dark:bg-[#e05656]'
                : 'bg-[#1e5274] dark:bg-[#5398db]'
          }`}
        />

        <div className="p-6 sm:p-7 grid grid-cols-1 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-7 items-center">
          <AnimatePresence mode="wait">
            {isRunning ? (
              <motion.div
                key={`${simulationKey}-suspense`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-col gap-3"
              >
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#8c5e14] dark:text-[#dfa53a]">
                  <Swords className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {seriesResult.format === 'single'
                      ? 'Clash in Progress'
                      : `Series Climax · Round ${roundNumber}`}
                  </span>
                  <span aria-hidden="true" className="text-[#b2c1ba] dark:text-[#394d45]">·</span>
                  <span className="font-mono-label tabular-nums">Phase 0{visiblePhases} / 04</span>
                </div>

                <div className="font-headline font-bold text-2xl sm:text-3xl text-[#131b18] dark:text-[#f2efe9] leading-tight">
                  {labelA} vs {labelB}
                </div>

                <p className="text-sm text-[#43534d] dark:text-[#c0cbc6] leading-relaxed max-w-[60ch]">
                  Both sides are trading blows across the arena. Watch the animated stage and
                  chronicle—the final verdict and decisive d100 roll reveal on Phase 04.
                </p>
              </motion.div>
            ) : (
              <motion.div
                key={`${simulationKey}-${roundNumber}-${winner.id}-final`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-col gap-3"
              >
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#8c5e14] dark:text-[#dfa53a]">
                  <span className="inline-flex items-center gap-1.5">
                    <Award className="w-4 h-4" aria-hidden="true" />
                    {seriesResult.format !== 'single' && isFinalRoundOfSeries
                      ? `Round ${roundNumber} & Series Verdict`
                      : seriesResult.format !== 'single'
                        ? `Round ${roundNumber} Result`
                        : analysis.specialVerdict
                          ? 'Special Canon Resolution'
                          : 'Simulated Outcome'}
                  </span>
                  {isUpset && (
                    <>
                      <span aria-hidden="true" className="text-[#b2c1ba] dark:text-[#394d45]">·</span>
                      <span className="inline-flex items-center gap-1 text-[#a42c2d] dark:text-[#e05656]">
                        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                        Surprise Upset ({winnerProb}% Underdog)
                      </span>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-3.5">
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                      isWinnerA
                        ? 'bg-[#fbf0f0] dark:bg-[#e05656]/15'
                        : 'bg-[#eef4f9] dark:bg-[#5398db]/15'
                    }`}
                  >
                    <FighterSigil
                      sigil={winner.sigil}
                      color={
                        isWinnerA
                          ? isDark
                            ? '#e05656'
                            : '#a42c2d'
                          : isDark
                            ? '#5398db'
                            : '#1e5274'
                      }
                      size={26}
                    />
                  </div>
                  <div
                    className={`font-headline font-bold text-2xl sm:text-3xl leading-tight ${
                      isWinnerA
                        ? 'text-[#7a1e1f] dark:text-[#f28585]'
                        : 'text-[#143952] dark:text-[#85bbf0]'
                    }`}
                    style={{ textWrap: 'balance' }}
                  >
                    {analysis.specialVerdict || `${winner.shortLabel} Defeats ${loser.shortLabel}`}
                  </div>
                </div>

                <p className="text-sm text-[#131b18] dark:text-[#f2efe9] leading-relaxed max-w-[64ch]">
                  {phases[3].body}
                </p>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#43534d] dark:text-[#c0cbc6]">
                  <span>
                    <strong className="font-semibold text-[#131b18] dark:text-[#f2efe9]">
                      Key Counter:
                    </strong>{' '}
                    &ldquo;{exploitText}&rdquo;
                  </span>
                  {(stanceA !== 'balanced' || stanceB !== 'balanced') && (
                    <span>
                      · Stances: {STANCE_CONFIGS[stanceA].label} vs{' '}
                      {STANCE_CONFIGS[stanceB].label}
                    </span>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex flex-col gap-4 lg:pl-7 lg:border-l lg:border-[#cfd9d4] dark:lg:border-[#293832]">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2 text-xs font-mono-label tabular-nums">
                <span className="text-[#a42c2d] dark:text-[#e05656] font-semibold">
                  {shortA} {displayProbA}%
                </span>
                <span className="text-[#64756f] dark:text-[#8ea098] font-sans font-medium">
                  {isRunning ? 'Arena Odds' : 'Climax Odds'}
                </span>
                <span className="text-[#1e5274] dark:text-[#5398db] font-semibold">
                  {shortB} {displayProbB}%
                </span>
              </div>

              <div className="h-2.5 rounded-full bg-[#e3eae6] dark:bg-[#1e2c27] overflow-hidden flex p-0.5 gap-0.5">
                <motion.div
                  className="bg-[#a42c2d] dark:bg-[#e05656] h-full rounded-l-full"
                  initial={false}
                  animate={{ width: `${displayProbA}%` }}
                  transition={{ type: 'spring', stiffness: 180, damping: 24 }}
                />
                <motion.div
                  className="bg-[#1e5274] dark:bg-[#5398db] h-full rounded-r-full"
                  initial={false}
                  animate={{ width: `${displayProbB}%` }}
                  transition={{ type: 'spring', stiffness: 180, damping: 24 }}
                />
              </div>
            </div>

            <div className="pt-3 border-t border-[#cfd9d4] dark:border-[#293832]">
              <div className="text-xs font-semibold uppercase tracking-wide text-[#8c5e14] dark:text-[#dfa53a] mb-1">
                {isRunning ? `Arena Rolled · ${rng.arenaCondition}` : 'Decisive Factor'}
              </div>
              <p className="text-sm text-[#131b18] dark:text-[#f2efe9] leading-relaxed">
                {isRunning ? rng.arenaEffect : analysis.decisiveFactor}
              </p>
            </div>

            {!isRunning && (
              <div className="pt-3 border-t border-[#cfd9d4] dark:border-[#293832] flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#8c5e14] dark:text-[#dfa53a]">
                  <span className="inline-flex items-center gap-1.5 uppercase tracking-wide">
                    <Dices className="w-3.5 h-3.5" aria-hidden="true" />
                    {rng.archetype}
                  </span>
                  <span className="font-mono-label tabular-nums text-[#131b18] dark:text-[#f2efe9]">
                    d100 Roll: {rng.decisiveRoll}
                  </span>
                </div>
                <p className="text-xs text-[#43534d] dark:text-[#c0cbc6] leading-relaxed">
                  <strong className="font-medium text-[#131b18] dark:text-[#f2efe9]">
                    {rng.arenaCondition}:
                  </strong>{' '}
                  {rng.arenaEffect} Target 1–{rng.finalProbA} = {shortA},{' '}
                  {rng.finalProbA + 1}–100 = {shortB}.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] gap-5 items-start">
        <div className="board-card rounded-2xl p-6 border border-[#cfd9d4] dark:border-[#293832]">
          <div className="flex items-end justify-between gap-4 pb-3.5 mb-5 border-b border-[#cfd9d4] dark:border-[#293832]">
            <div className="flex flex-col gap-0.5">
              <span className="text-xs font-medium text-[#64756f] dark:text-[#8ea098]">
                4-Phase Sequence
              </span>
              <h3 className="font-headline font-bold text-lg text-[#131b18] dark:text-[#f2efe9]">
                Play-by-Play Chronicle
              </h3>
            </div>
            <span className="font-mono-label text-xs text-[#28664b] dark:text-[#36986d] font-medium tabular-nums">
              {visiblePhases >= 4 ? '4 / 4 Phases Resolved' : `Phase ${visiblePhases} / 4`}
            </span>
          </div>

          <ol className="relative flex flex-col gap-5 pl-9 m-0 list-none before:content-[''] before:absolute before:left-[13px] before:top-2 before:bottom-2 before:w-px before:bg-[#cfd9d4] dark:before:bg-[#293832]">
            {phases.map((phase, idx) => {
              const isVisible = idx < visiblePhases;
              const leadA = phase.lead === 'A';
              const stepNum = `0${idx + 1}`;
              return (
                <motion.li
                  key={`${simulationKey}-${roundNumber}-${phase.num}`}
                  initial={{ opacity: 0.45, y: 6 }}
                  animate={{ opacity: isVisible ? 1 : 0.6, y: isVisible ? 0 : 2 }}
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  className="relative flex flex-col gap-1"
                >
                  <span
                    aria-hidden="true"
                    className={`absolute -left-9 top-0.5 w-7 h-7 rounded-full border flex items-center justify-center font-mono-label text-[11px] font-semibold transition-colors ${
                      isVisible
                        ? leadA
                          ? 'bg-[#fbf0f0] border-[#a42c2d] text-[#7a1e1f] dark:bg-[#e05656]/20 dark:border-[#e05656] dark:text-[#f28585]'
                          : 'bg-[#eef4f9] border-[#1e5274] text-[#143952] dark:bg-[#5398db]/20 dark:border-[#5398db] dark:text-[#85bbf0]'
                        : 'bg-[#eef2f0] border-[#b2c1ba] text-[#64756f] dark:bg-[#1e2c27] dark:border-[#394d45] dark:text-[#8ea098]'
                    }`}
                  >
                    {stepNum}
                  </span>

                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-[#43534d] dark:text-[#c0cbc6]">
                      {isVisible ? phase.title : 'Unfolding Next…'}
                    </span>
                    {isVisible ? (
                      <span
                        className={`text-xs font-semibold whitespace-nowrap ${
                          leadA
                            ? 'text-[#a42c2d] dark:text-[#e05656]'
                            : 'text-[#1e5274] dark:text-[#5398db]'
                        }`}
                      >
                        {leadA ? shortA : shortB} Advantage
                      </span>
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-[#b2c1ba] dark:text-[#394d45] shrink-0" aria-hidden="true" />
                    )}
                  </div>

                  <p className="text-sm text-[#131b18] dark:text-[#f2efe9] leading-relaxed">
                    {isVisible ? phase.body : 'Awaiting previous phase to resolve…'}
                  </p>
                </motion.li>
              );
            })}
          </ol>
        </div>

        <div className="board-card rounded-2xl p-6 border border-[#cfd9d4] dark:border-[#293832]">
          <div className="flex flex-col gap-0.5 pb-3.5 mb-4 border-b border-[#cfd9d4] dark:border-[#293832]">
            <span className="text-xs font-medium text-[#64756f] dark:text-[#8ea098]">
              Momentum Shift
            </span>
            <h3 className="font-headline font-bold text-lg text-[#131b18] dark:text-[#f2efe9]">
              Control Across Phases
            </h3>
          </div>
          <div className="min-h-[236px] flex items-center justify-center">
            <MomentumChart
              fighterA={{ ...fighterA, shortLabel: shortA }}
              fighterB={{ ...fighterB, shortLabel: shortB }}
              momentum={momentum}
              visiblePhases={visiblePhases}
              isDark={isDark}
            />
          </div>
        </div>
      </div>
    </>
  );
}
