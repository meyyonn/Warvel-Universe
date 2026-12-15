import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Award, Play, RefreshCw, Shield, ShieldBan, Shuffle, Sparkles, Swords, Trophy } from 'lucide-react';
import type {
  BalanceMode,
  BattleMutators,
  BattleSimulationResult,
  Combatant,
  CombatStance,
  MatchMode,
  SeriesFormat,
  SeriesSimulationResult,
} from '../types/warvel';
import { simulateSeries } from '../engine/matchupEngine';
import { FighterSigil } from './FighterSigil';

interface TournamentBracketProps {
  combatants: Combatant[];
  bannedIds: string[];
  forcedArenaName: string | null;
  mutators: BattleMutators;
  balanceMode?: BalanceMode;
  matchMode: MatchMode;
  teamASize: number;
  teamBSize: number;
  seriesFormat: SeriesFormat;
  isDark: boolean;
  onApplyMatchRatio: (sizeA: number, sizeB: number) => void;
  onRecordMatch: (result: BattleSimulationResult, seriesLabel?: string) => void;
  onLoadPairInArena: (idA: string, idB: string) => void;
  onLoadSquadsInArena: (teamAIds: string[], teamBIds: string[]) => void;
}

interface BracketSlotMatch {
  id: string;
  round: 'QF' | 'SF' | 'FINAL';
  label: string;
  squadA: Combatant[];
  squadB: Combatant[];
  series: SeriesSimulationResult | null;
  result: BattleSimulationResult | null;
}

const TOURNAMENT_RATIO_PRESETS: Array<{ a: number; b: number; label: string }> = [
  { a: 2, b: 2, label: '2v2' },
  { a: 3, b: 3, label: '3v3' },
  { a: 4, b: 4, label: '4v4' },
  { a: 5, b: 5, label: '5v5 War' },
  { a: 1, b: 5, label: '1v5 Boss' },
  { a: 2, b: 3, label: '2v3' },
  { a: 4, b: 2, label: '4v2' },
];

function buildSquadFromSeed(
  captain: Combatant,
  size: number,
  pool: Combatant[],
  offsetSeed: number
): Combatant[] {
  if (size <= 1 || pool.length === 0) return [captain];
  const squad: Combatant[] = [captain];
  const others = pool.filter((c) => c.id !== captain.id);
  for (let i = 1; i < size; i++) {
    if (others.length > 0) {
      const pick = others[(offsetSeed * 3 + i * 2) % others.length];
      if (!squad.some((m) => m.id === pick.id)) {
        squad.push(pick);
      } else {
        const fallback = others.find((c) => !squad.some((m) => m.id === c.id)) || pool[(offsetSeed + i) % pool.length];
        squad.push(fallback);
      }
    } else {
      squad.push(captain);
    }
  }
  return squad;
}

function buildSeededMatches(
  seeds: Combatant[],
  pool: Combatant[],
  isCustom: boolean,
  sizeA: number,
  sizeB: number
): BracketSlotMatch[] {
  if (seeds.length < 8) return [];
  const sA = isCustom ? Math.max(1, Math.min(5, sizeA)) : 1;
  const sB = isCustom ? Math.max(1, Math.min(5, sizeB)) : 1;

  const mk = (id: string, label: string, idxA: number, idxB: number): BracketSlotMatch => ({
    id,
    round: 'QF',
    label,
    squadA: buildSquadFromSeed(seeds[idxA], sA, pool, idxA),
    squadB: buildSquadFromSeed(seeds[idxB], sB, pool, idxB + 8),
    series: null,
    result: null,
  });

  return [
    mk('QF1', 'Quarterfinal 1', 0, 7),
    mk('QF2', 'Quarterfinal 2', 3, 4),
    mk('QF3', 'Quarterfinal 3', 1, 6),
    mk('QF4', 'Quarterfinal 4', 2, 5),
    { id: 'SF1', round: 'SF', label: 'Semifinal 1', squadA: [], squadB: [], series: null, result: null },
    { id: 'SF2', round: 'SF', label: 'Semifinal 2', squadA: [], squadB: [], series: null, result: null },
    { id: 'F1', round: 'FINAL', label: 'Grand Final', squadA: [], squadB: [], series: null, result: null },
  ];
}

function pickRandomEight(list: Combatant[]): Combatant[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, 8);
}

function pickTopEight(list: Combatant[]): Combatant[] {
  return [...list].sort((a, b) => b.tier - a.tier).slice(0, 8);
}

interface GauntletBout {
  boutNumber: number;
  challenger: Combatant;
  series: SeriesSimulationResult;
  result: BattleSimulationResult;
  survived: boolean;
}

export function TournamentBracket({
  combatants,
  bannedIds,
  forcedArenaName,
  mutators,
  balanceMode = 'lore',
  matchMode,
  teamASize,
  teamBSize,
  seriesFormat,
  isDark,
  onApplyMatchRatio,
  onRecordMatch,
  onLoadPairInArena,
  onLoadSquadsInArena,
}: TournamentBracketProps) {
  const available = useMemo(
    () => combatants.filter((c) => !bannedIds.includes(c.id)),
    [combatants, bannedIds]
  );

  const isCustomSquads = matchMode === 'custom';
  const [subMode, setSubMode] = useState<'bracket' | 'gauntlet'>('bracket');
  const [matches, setMatches] = useState<BracketSlotMatch[]>(() =>
    buildSeededMatches(pickRandomEight(available), available, isCustomSquads, teamASize, teamBSize)
  );

  const [gauntletChampionId, setGauntletChampionId] = useState<string>(available[0]?.id || 'allen');
  const [gauntletStance, setGauntletStance] = useState<CombatStance>('balanced');
  const [gauntletBouts, setGauntletBouts] = useState<GauntletBout[]>([]);
  const [gauntletEnded, setGauntletEnded] = useState<boolean>(false);
  const [bestStreak, setBestStreak] = useState<number>(0);

  // Sync bracket when bans, matchMode, or squad sizes change
  useEffect(() => {
    setMatches((prev) => {
      if (available.length < 8) return [];
      const hasBanned = prev.some(
        (m) =>
          m.squadA.some((c) => bannedIds.includes(c.id)) ||
          m.squadB.some((c) => bannedIds.includes(c.id))
      );
      const expectedA = isCustomSquads ? teamASize : 1;
      const expectedB = isCustomSquads ? teamBSize : 1;
      const firstMatch = prev[0];
      const sizeMismatch =
        !firstMatch || firstMatch.squadA.length !== expectedA || firstMatch.squadB.length !== expectedB;

      if (prev.length === 0 || hasBanned || sizeMismatch) {
        return buildSeededMatches(
          pickRandomEight(available),
          available,
          isCustomSquads,
          teamASize,
          teamBSize
        );
      }
      return prev;
    });

    if (available.length > 0 && !available.some((c) => c.id === gauntletChampionId)) {
      setGauntletChampionId(available[0].id);
      setGauntletBouts([]);
      setGauntletEnded(false);
    }
  }, [available, bannedIds, gauntletChampionId, isCustomSquads, teamASize, teamBSize]);

  const championFighter = useMemo(
    () => available.find((c) => c.id === gauntletChampionId) || available[0] || combatants[0],
    [available, combatants, gauntletChampionId]
  );

  const finalMatch = matches[6];
  const finalSeries = finalMatch?.series || null;
  const bracketChampionSquad = finalSeries
    ? finalSeries.seriesWinnerSide === 'A'
      ? finalMatch.squadA
      : finalMatch.squadB
    : null;
  const bracketChampion = bracketChampionSquad?.[0] || null;
  const nextReadyIndex = matches.findIndex(
    (m) => m.squadA.length > 0 && m.squadB.length > 0 && !m.result
  );

  const computeNextBracketState = (
    current: BracketSlotMatch[],
    idx: number
  ): { next: BracketSlotMatch[]; recorded?: { res: BattleSimulationResult; label: string } } => {
    const target = current[idx];
    if (!target || target.squadA.length === 0 || target.squadB.length === 0 || target.result) {
      return { next: current };
    }
    const series = simulateSeries(target.squadA, target.squadB, matchMode, seriesFormat, {
      forcedArenaName,
      mutators,
      balanceMode,
    });
    const decisiveRound = series.rounds[series.rounds.length - 1];
    const advancingSquad = series.seriesWinnerSide === 'A' ? target.squadA : target.squadB;

    const updated = current.map((m, i) =>
      i === idx ? { ...m, series, result: decisiveRound } : { ...m }
    );
    if (target.id === 'QF1') updated[4] = { ...updated[4], squadA: advancingSquad };
    if (target.id === 'QF2') updated[4] = { ...updated[4], squadB: advancingSquad };
    if (target.id === 'QF3') updated[5] = { ...updated[5], squadA: advancingSquad };
    if (target.id === 'QF4') updated[5] = { ...updated[5], squadB: advancingSquad };
    if (target.id === 'SF1') updated[6] = { ...updated[6], squadA: advancingSquad };
    if (target.id === 'SF2') updated[6] = { ...updated[6], squadB: advancingSquad };

    const seriesSuffix =
      seriesFormat === 'single' ? '' : ` (${seriesFormat.toUpperCase()} ${series.winsA}-${series.winsB})`;
    return {
      next: updated,
      recorded: { res: decisiveRound, label: `Bracket · ${target.label}${seriesSuffix}` },
    };
  };

  const handleStepMatch = () => {
    if (nextReadyIndex === -1) return;
    const { next, recorded } = computeNextBracketState(matches, nextReadyIndex);
    setMatches(next);
    if (recorded) onRecordMatch(recorded.res, recorded.label);
  };

  const handleRunSpecificMatch = (idx: number) => {
    const { next, recorded } = computeNextBracketState(matches, idx);
    setMatches(next);
    if (recorded) onRecordMatch(recorded.res, recorded.label);
  };

  const handleFinishBracket = () => {
    let state = matches;
    const toRecord: Array<{ res: BattleSimulationResult; label: string }> = [];
    let guard = 0;
    while (guard < 10) {
      const idx = state.findIndex(
        (m) => m.squadA.length > 0 && m.squadB.length > 0 && !m.result
      );
      if (idx === -1) break;
      const { next, recorded } = computeNextBracketState(state, idx);
      state = next;
      if (recorded) toRecord.push(recorded);
      guard += 1;
    }
    setMatches(state);
    toRecord.forEach((item) => onRecordMatch(item.res, item.label));
  };

  const handleNewDraw = (mode: 'random' | 'seeded') => {
    const seeds = mode === 'seeded' ? pickTopEight(available) : pickRandomEight(available);
    setMatches(buildSeededMatches(seeds, available, isCustomSquads, teamASize, teamBSize));
  };

  const handleResetGauntlet = (newChampId?: string) => {
    if (newChampId) setGauntletChampionId(newChampId);
    setGauntletBouts([]);
    setGauntletEnded(false);
  };

  const runOneGauntletBout = (currentBouts: GauntletBout[]) => {
    const pool = available.filter((c) => c.id !== championFighter.id);
    const recentIds = new Set(currentBouts.slice(-3).map((b) => b.challenger.id));
    const filteredPool = pool.filter((c) => !recentIds.has(c.id));
    const finalPool = filteredPool.length > 0 ? filteredPool : pool;
    const challenger = finalPool[Math.floor(Math.random() * finalPool.length)];

    const champSquad = isCustomSquads
      ? buildSquadFromSeed(championFighter, teamASize, available, currentBouts.length)
      : [championFighter];
    const chalSquad = isCustomSquads
      ? buildSquadFromSeed(challenger, teamBSize, available, currentBouts.length + 5)
      : [challenger];

    const series = simulateSeries(champSquad, chalSquad, matchMode, seriesFormat, {
      stanceA: gauntletStance,
      forcedArenaName,
      mutators,
      balanceMode,
    });
    const result = series.rounds[series.rounds.length - 1];
    const survived = series.seriesWinnerSide === 'A';
    onRecordMatch(
      result,
      `Gauntlet #${currentBouts.length + 1}${seriesFormat !== 'single' ? ` · ${seriesFormat.toUpperCase()}` : ''}`
    );

    return {
      boutNumber: currentBouts.length + 1,
      challenger,
      series,
      result,
      survived,
    };
  };

  const handleNextGauntletBout = () => {
    if (gauntletEnded || available.length < 2) return;
    const bout = runOneGauntletBout(gauntletBouts);
    const updated = [...gauntletBouts, bout];
    setGauntletBouts(updated);
    if (bout.survived) {
      setBestStreak((prev) => Math.max(prev, updated.length));
    } else {
      setGauntletEnded(true);
    }
  };

  const handleAutoGauntlet = () => {
    if (gauntletEnded || available.length < 2) return;
    let running = [...gauntletBouts];
    let ended = false;
    let guard = 0;
    while (!ended && guard < 25) {
      const bout = runOneGauntletBout(running);
      running = [...running, bout];
      if (bout.survived) {
        setBestStreak((prev) => Math.max(prev, running.length));
      } else {
        ended = true;
      }
      guard += 1;
    }
    setGauntletBouts(running);
    if (ended) setGauntletEnded(true);
  };

  const currentStreak = gauntletBouts.filter((b) => b.survived).length;
  const formatTag =
    seriesFormat === 'bo5' ? 'Bo5' : seriesFormat === 'bo3' ? 'Bo3' : 'Single';
  const ratioTag = isCustomSquads ? `${teamASize}v${teamBSize} Squads` : '1v1';

  return (
    <section aria-labelledby="heading-tournament" className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-0.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#28664b] dark:text-[#36986d]">
            Tournament Playoffs · {ratioTag} · {formatTag} ·{' '}
            {balanceMode === 'balanced' ? 'Balanced Fight' : 'Lore Canon'}
          </span>
          <h2
            id="heading-tournament"
            className="font-headline font-bold text-2xl sm:text-3xl text-[#131b18] dark:text-[#f2efe9]"
          >
            {subMode === 'bracket'
              ? isCustomSquads
                ? `8-Squad ${teamASize}v${teamBSize} Knockout Bracket`
                : '8-Fighter Knockout Bracket'
              : 'Champion Survival Gauntlet'}
          </h2>
        </div>

        <div
          className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#e3eae6] dark:bg-[#1e2c27] border border-[#cfd9d4] dark:border-[#293832]"
          role="group"
          aria-label="Select tournament format"
        >
          <button
            type="button"
            onClick={() => setSubMode('bracket')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              subMode === 'bracket'
                ? 'bg-[#ffffff] dark:bg-[#16221e] text-[#131b18] dark:text-[#f2efe9] shadow-sm'
                : 'text-[#43534d] dark:text-[#c0cbc6] hover:text-[#131b18] dark:hover:text-white'
            }`}
          >
            {isCustomSquads ? '8-Squad Bracket' : '8-Fighter Bracket'}
          </button>
          <button
            type="button"
            onClick={() => setSubMode('gauntlet')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              subMode === 'gauntlet'
                ? 'bg-[#ffffff] dark:bg-[#16221e] text-[#131b18] dark:text-[#f2efe9] shadow-sm'
                : 'text-[#43534d] dark:text-[#c0cbc6] hover:text-[#131b18] dark:hover:text-white'
            }`}
          >
            Survival Gauntlet
          </button>
        </div>
      </div>

      {/* Playoff Squad Ratio Preset Bar (when Custom Squads is active) */}
      {isCustomSquads && (
        <div className="board-card rounded-2xl px-4 py-3 border border-[#cfd9d4] dark:border-[#293832] flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-[#43534d] dark:text-[#c0cbc6]">
            <strong className="font-semibold text-[#131b18] dark:text-[#f2efe9]">
              Playoff Squad Ratio ({teamASize}v{teamBSize}):
            </strong>{' '}
            Switch bracket team sizes for 2v2, 4v4, 5v5, or asymmetric playoffs.
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {TOURNAMENT_RATIO_PRESETS.map((p) => {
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
      )}

      {subMode === 'bracket' ? (
        available.length < 8 ? (
          <div className="board-card rounded-2xl p-8 border border-[#cfd9d4] dark:border-[#293832] flex flex-col items-center text-center gap-3">
            <ShieldBan className="w-8 h-8 text-[#a42c2d] dark:text-[#e05656]" aria-hidden="true" />
            <h3 className="font-headline font-bold text-lg text-[#131b18] dark:text-[#f2efe9]">
              8 Active Fighters Required for Knockout Bracket
            </h3>
            <p className="text-sm text-[#43534d] dark:text-[#c0cbc6] max-w-[52ch]">
              You currently have {available.length} unbanned fighters ({bannedIds.length} banned).
              Unban at least {8 - available.length} more character(s) to seed an 8-seed bracket, or
              switch to Survival Gauntlet.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            <div className="board-card rounded-2xl p-4 sm:p-5 border border-[#cfd9d4] dark:border-[#293832] flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleNewDraw('random')}
                  className="min-h-[40px] px-3.5 py-2 rounded-lg border border-[#cfd9d4] dark:border-[#293832] bg-[#eef2f0] dark:bg-[#1e2c27] text-[#131b18] dark:text-[#f2efe9] text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1.5 hover:border-[#28664b] cursor-pointer transition-colors"
                >
                  <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
                  Random 8 Draw
                </button>
                <button
                  type="button"
                  onClick={() => handleNewDraw('seeded')}
                  className="min-h-[40px] px-3.5 py-2 rounded-lg border border-[#cfd9d4] dark:border-[#293832] bg-[#eef2f0] dark:bg-[#1e2c27] text-[#131b18] dark:text-[#f2efe9] text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1.5 hover:border-[#28664b] cursor-pointer transition-colors"
                >
                  <Trophy className="w-3.5 h-3.5 text-[#8c5e14] dark:text-[#dfa53a]" aria-hidden="true" />
                  Top 8 Seeded
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={nextReadyIndex === -1}
                  onClick={handleStepMatch}
                  className="min-h-[40px] px-4 py-2 rounded-lg border border-[#1b4b36] bg-[#28664b] dark:bg-[#36986d] dark:border-[#36986d] text-white dark:text-[#0e1613] text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1.5 hover:opacity-90 disabled:opacity-45 cursor-pointer transition-opacity"
                >
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  {nextReadyIndex === -1 ? 'Bracket Complete' : `Resolve ${matches[nextReadyIndex].label}`}
                </button>

                <button
                  type="button"
                  disabled={nextReadyIndex === -1}
                  onClick={handleFinishBracket}
                  className="min-h-[40px] px-4 py-2 rounded-lg border border-[#dfca9e] dark:border-[#dfa53a]/40 bg-[#faf3e4] dark:bg-[#dfa53a]/15 text-[#8c5e14] dark:text-[#dfa53a] text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1.5 hover:opacity-90 disabled:opacity-45 cursor-pointer transition-opacity"
                >
                  <Swords className="w-3.5 h-3.5" aria-hidden="true" />
                  Finish Bracket
                </button>
              </div>
            </div>

            {bracketChampion && bracketChampionSquad && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="board-card rounded-2xl overflow-hidden border border-[#dfca9e] dark:border-[#dfa53a]/45"
              >
                <div className="h-1 w-full bg-[#8c5e14] dark:bg-[#dfa53a]" />
                <div className="p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-[#faf3e4] dark:bg-[#dfa53a]/15 flex items-center justify-center shrink-0">
                      <FighterSigil
                        sigil={bracketChampion.sigil}
                        color={isDark ? '#dfa53a' : '#8c5e14'}
                        size={28}
                      />
                    </div>
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-wider text-[#8c5e14] dark:text-[#dfa53a] inline-flex items-center gap-1.5">
                        <Award className="w-3.5 h-3.5" aria-hidden="true" />
                        {isCustomSquads ? 'Playoff Squad Champion Crowned' : 'Tournament Champion Crowned'}
                      </div>
                      <div className="font-headline font-bold text-2xl text-[#131b18] dark:text-[#f2efe9]">
                        {bracketChampionSquad.length > 1
                          ? `${bracketChampion.shortLabel} Squad (${bracketChampionSquad.map((m) => m.shortLabel).join(', ')})`
                          : bracketChampion.name}
                      </div>
                      <div className="text-xs text-[#43534d] dark:text-[#c0cbc6]">
                        {finalSeries && finalSeries.format !== 'single'
                          ? `${finalSeries.format.toUpperCase()} (${finalSeries.winsA}–${finalSeries.winsB}) · `
                          : ''}
                        Defeated {finalMatch.result?.loser.name} in {finalMatch.result?.rng.arenaCondition}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleNewDraw('random')}
                    className="min-h-[40px] px-4 py-2 rounded-lg border border-[#cfd9d4] dark:border-[#293832] bg-[#eef2f0] dark:bg-[#1e2c27] text-[#131b18] dark:text-[#f2efe9] text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    New Tournament
                  </button>
                </div>
              </motion.div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
              <div className="flex flex-col gap-3">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#64756f] dark:text-[#8ea098] px-1">
                  Quarterfinals (4 Matches)
                </div>
                {matches.slice(0, 4).map((m, i) => (
                  <BracketMatchCard
                    key={m.id}
                    match={m}
                    isDark={isDark}
                    onResolve={() => handleRunSpecificMatch(i)}
                    onInspect={() => {
                      if (m.squadA.length > 1 || m.squadB.length > 1) {
                        onLoadSquadsInArena(
                          m.squadA.map((c) => c.id),
                          m.squadB.map((c) => c.id)
                        );
                      } else if (m.squadA[0] && m.squadB[0]) {
                        onLoadPairInArena(m.squadA[0].id, m.squadB[0].id);
                      }
                    }}
                  />
                ))}
              </div>

              <div className="flex flex-col gap-3">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#64756f] dark:text-[#8ea098] px-1">
                  Semifinals (2 Matches)
                </div>
                <div className="flex flex-col gap-4 lg:mt-14">
                  {matches.slice(4, 6).map((m, i) => (
                    <BracketMatchCard
                      key={m.id}
                      match={m}
                      isDark={isDark}
                      onResolve={() => handleRunSpecificMatch(4 + i)}
                      onInspect={() => {
                        if (m.squadA.length > 1 || m.squadB.length > 1) {
                          onLoadSquadsInArena(
                            m.squadA.map((c) => c.id),
                            m.squadB.map((c) => c.id)
                          );
                        } else if (m.squadA[0] && m.squadB[0]) {
                          onLoadPairInArena(m.squadA[0].id, m.squadB[0].id);
                        }
                      }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#8c5e14] dark:text-[#dfa53a] px-1">
                  Grand Final
                </div>
                <div className="lg:mt-36">
                  <BracketMatchCard
                    match={matches[6]}
                    isDark={isDark}
                    onResolve={() => handleRunSpecificMatch(6)}
                    onInspect={() => {
                      const fin = matches[6];
                      if (!fin) return;
                      if (fin.squadA.length > 1 || fin.squadB.length > 1) {
                        onLoadSquadsInArena(
                          fin.squadA.map((c) => c.id),
                          fin.squadB.map((c) => c.id)
                        );
                      } else if (fin.squadA[0] && fin.squadB[0]) {
                        onLoadPairInArena(fin.squadA[0].id, fin.squadB[0].id);
                      }
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        )
      ) : available.length < 2 ? (
        <div className="board-card rounded-2xl p-8 border border-[#cfd9d4] dark:border-[#293832] flex flex-col items-center text-center gap-3">
          <ShieldBan className="w-8 h-8 text-[#a42c2d] dark:text-[#e05656]" aria-hidden="true" />
          <h3 className="font-headline font-bold text-lg text-[#131b18] dark:text-[#f2efe9]">
            At Least 2 Active Fighters Required
          </h3>
          <p className="text-sm text-[#43534d] dark:text-[#c0cbc6] max-w-[52ch]">
            Unban at least 2 characters to run the Champion Survival Gauntlet.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          <div className="board-card rounded-2xl p-5 sm:p-6 border border-[#cfd9d4] dark:border-[#293832] flex flex-col gap-5">
            <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-4 items-end">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="gauntlet-champ"
                  className="text-xs font-semibold text-[#43534d] dark:text-[#c0cbc6]"
                >
                  Select Gauntlet Champion
                </label>
                <select
                  id="gauntlet-champ"
                  value={championFighter.id}
                  onChange={(e) => handleResetGauntlet(e.target.value)}
                  className="min-h-[42px] bg-[#eef2f0] dark:bg-[#1e2c27] text-[#131b18] dark:text-[#f2efe9] border border-[#b2c1ba] dark:border-[#394d45] rounded-lg px-3 py-2 text-sm cursor-pointer"
                >
                  {available.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} (Tier {c.tier}) — {c.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="gauntlet-stance"
                  className="text-xs font-semibold text-[#43534d] dark:text-[#c0cbc6]"
                >
                  Champion Stance
                </label>
                <select
                  id="gauntlet-stance"
                  value={gauntletStance}
                  onChange={(e) => setGauntletStance(e.target.value as CombatStance)}
                  className="min-h-[42px] bg-[#eef2f0] dark:bg-[#1e2c27] text-[#131b18] dark:text-[#f2efe9] border border-[#b2c1ba] dark:border-[#394d45] rounded-lg px-3 py-2 text-sm cursor-pointer"
                >
                  <option value="balanced">Balanced (Canon Stats)</option>
                  <option value="aggressive">Aggressive (+7 Offense, +4 Mobility)</option>
                  <option value="fortified">Fortified (+8 Durability, +3 Tactics)</option>
                  <option value="tactical">Tactical (+6 Tactics, +5 Special)</option>
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={gauntletEnded}
                  onClick={handleNextGauntletBout}
                  className="min-h-[42px] px-4 py-2 rounded-lg border border-[#1b4b36] bg-[#28664b] dark:bg-[#36986d] dark:border-[#36986d] text-white dark:text-[#0e1613] text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1.5 disabled:opacity-45 cursor-pointer"
                >
                  <Swords className="w-3.5 h-3.5" aria-hidden="true" />
                  Fight Next Challenger
                </button>
                <button
                  type="button"
                  disabled={gauntletEnded}
                  onClick={handleAutoGauntlet}
                  className="min-h-[42px] px-4 py-2 rounded-lg border border-[#dfca9e] dark:border-[#dfa53a]/40 bg-[#faf3e4] dark:bg-[#dfa53a]/15 text-[#8c5e14] dark:text-[#dfa53a] text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1.5 disabled:opacity-45 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  Auto-Run Until Defeated
                </button>
                <button
                  type="button"
                  onClick={() => handleResetGauntlet()}
                  className="min-h-[42px] px-3.5 py-2 rounded-lg border border-[#cfd9d4] dark:border-[#293832] bg-[#eef2f0] dark:bg-[#1e2c27] text-[#43534d] dark:text-[#c0cbc6] text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  Reset
                </button>
              </div>
            </div>

            <div className="pt-4 border-t border-[#cfd9d4] dark:border-[#293832] grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#fbf0f0] dark:bg-[#e05656]/15 flex items-center justify-center shrink-0">
                  <FighterSigil
                    sigil={championFighter.sigil}
                    color={isDark ? '#e05656' : '#a42c2d'}
                    size={22}
                  />
                </div>
                <div>
                  <div className="text-xs text-[#64756f] dark:text-[#8ea098]">Active Champion</div>
                  <div className="font-headline font-bold text-[#131b18] dark:text-[#f2efe9]">
                    {championFighter.name}
                  </div>
                </div>
              </div>

              <div>
                <div className="text-xs text-[#64756f] dark:text-[#8ea098]">Current Run Streak</div>
                <div className="font-headline font-bold text-xl text-[#28664b] dark:text-[#36986d] tabular-nums">
                  {currentStreak} {currentStreak === 1 ? 'Victory' : 'Victories'}
                  {gauntletEnded && (
                    <span className="ml-2 text-xs font-sans font-semibold text-[#a42c2d] dark:text-[#e05656]">
                      · Defeated on Bout {gauntletBouts.length}
                    </span>
                  )}
                </div>
              </div>

              <div>
                <div className="text-xs text-[#64756f] dark:text-[#8ea098]">Session Best Streak</div>
                <div className="font-headline font-bold text-xl text-[#8c5e14] dark:text-[#dfa53a] tabular-nums">
                  {bestStreak} Consecutive Wins
                </div>
              </div>
            </div>
          </div>

          <div className="board-card rounded-2xl p-5 sm:p-6 border border-[#cfd9d4] dark:border-[#293832]">
            <div className="flex items-center justify-between gap-3 pb-3 mb-3 border-b border-[#cfd9d4] dark:border-[#293832]">
              <h3 className="font-headline font-bold text-lg text-[#131b18] dark:text-[#f2efe9]">
                Gauntlet Bout Log
              </h3>
              <span className="text-xs text-[#64756f] dark:text-[#8ea098]">
                {gauntletBouts.length} bouts fought
              </span>
            </div>

            {gauntletBouts.length === 0 ? (
              <p className="text-sm text-[#43534d] dark:text-[#c0cbc6] py-4">
                Select an unbanned Warvel champion above and press <strong>Fight Next Challenger</strong> to
                see how many challengers they can defeat consecutively.
              </p>
            ) : (
              <div className="flex flex-col divide-y divide-[#cfd9d4] dark:divide-[#293832]">
                {gauntletBouts.map((b) => {
                  const winOdds = b.survived
                    ? b.result.rng.finalProbA
                    : 100 - b.result.rng.finalProbA;
                  return (
                    <div
                      key={b.boutNumber}
                      className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono-label text-xs font-semibold text-[#64756f] dark:text-[#8ea098] tabular-nums">
                          Bout {String(b.boutNumber).padStart(2, '0')}
                        </span>
                        <span className="font-medium text-[#131b18] dark:text-[#f2efe9]">
                          vs {b.challenger.name}
                        </span>
                        <span className="text-xs text-[#64756f] dark:text-[#8ea098]">
                          · {b.result.rng.arenaCondition}
                        </span>
                      </div>

                      <div className="flex items-center gap-3 text-xs font-mono-label tabular-nums">
                        {b.series.format !== 'single' && (
                          <span className="text-[#8c5e14] dark:text-[#dfa53a] font-semibold">
                            {b.series.winsA}-{b.series.winsB}
                          </span>
                        )}
                        <span className="text-[#43534d] dark:text-[#c0cbc6]">
                          Roll {b.result.rng.decisiveRoll} ({winOdds}% odds)
                        </span>
                        <span
                          className={`font-semibold ${
                            b.survived
                              ? 'text-[#28664b] dark:text-[#36986d]'
                              : 'text-[#a42c2d] dark:text-[#e05656]'
                          }`}
                        >
                          {b.survived ? 'Survived' : `Eliminated by ${b.challenger.shortLabel}`}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

function BracketMatchCard({
  match,
  isDark,
  onResolve,
  onInspect,
}: {
  match: BracketSlotMatch;
  isDark: boolean;
  onResolve: () => void;
  onInspect: () => void;
}) {
  if (!match) return null;
  const ready = match.squadA.length > 0 && match.squadB.length > 0;
  const res = match.result;
  const series = match.series;
  const winA = series ? series.seriesWinnerSide === 'A' : res?.winnerSide === 'A';
  const winB = series ? series.seriesWinnerSide === 'B' : res?.winnerSide === 'B';

  const isUpset =
    res &&
    (res.winnerSide === 'A' ? res.rng.finalProbA : 100 - res.rng.finalProbA) < 50 &&
    !res.analysis.specialVerdict?.includes('Royal Command');

  const leadA = match.squadA[0] || null;
  const leadB = match.squadB[0] || null;

  const formatSquadTitle = (squad: Combatant[]) => {
    if (squad.length === 0) return '';
    if (squad.length === 1) return squad[0].name;
    return `${squad[0].shortLabel} Squad (${squad.slice(0, 3).map((m) => m.shortLabel).join(', ')}${squad.length > 3 ? ` +${squad.length - 3}` : ''})`;
  };

  return (
    <div className="board-card rounded-xl p-4 border border-[#cfd9d4] dark:border-[#293832] flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-[#64756f] dark:text-[#8ea098]">{match.label}</span>
        <div className="flex items-center gap-2">
          {series && series.format !== 'single' && (
            <span className="font-mono-label text-[10px] font-bold text-[#8c5e14] dark:text-[#dfa53a]">
              {series.format.toUpperCase()} {series.winsA}-{series.winsB}
            </span>
          )}
          {isUpset && (
            <span className="inline-flex items-center gap-1 font-semibold text-[#a42c2d] dark:text-[#e05656]">
              <Sparkles className="w-3 h-3" aria-hidden="true" />
              Upset
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-col divide-y divide-[#cfd9d4] dark:divide-[#293832] border-y border-[#cfd9d4] dark:border-[#293832]">
        <div
          className={`py-2 flex items-center justify-between gap-2 text-sm ${
            winA
              ? 'font-bold text-[#131b18] dark:text-[#f2efe9]'
              : res
                ? 'text-[#64756f] dark:text-[#8ea098]'
                : 'text-[#131b18] dark:text-[#f2efe9]'
          }`}
        >
          <span className="flex items-center gap-2 min-w-0 truncate">
            {leadA ? (
              <>
                <FighterSigil
                  sigil={leadA.sigil}
                  color={winA ? (isDark ? '#36986d' : '#28664b') : isDark ? '#e05656' : '#a42c2d'}
                  size={16}
                />
                <span className="truncate text-xs sm:text-sm">{formatSquadTitle(match.squadA)}</span>
              </>
            ) : (
              <span className="text-xs text-[#64756f] dark:text-[#8ea098] italic">
                Awaiting winner…
              </span>
            )}
          </span>
          {res && (
            <span className="font-mono-label text-xs tabular-nums shrink-0">
              {res.rng.finalProbA}%
            </span>
          )}
        </div>

        <div
          className={`py-2 flex items-center justify-between gap-2 text-sm ${
            winB
              ? 'font-bold text-[#131b18] dark:text-[#f2efe9]'
              : res
                ? 'text-[#64756f] dark:text-[#8ea098]'
                : 'text-[#131b18] dark:text-[#f2efe9]'
          }`}
        >
          <span className="flex items-center gap-2 min-w-0 truncate">
            {leadB ? (
              <>
                <FighterSigil
                  sigil={leadB.sigil}
                  color={winB ? (isDark ? '#36986d' : '#28664b') : isDark ? '#5398db' : '#1e5274'}
                  size={16}
                />
                <span className="truncate text-xs sm:text-sm">{formatSquadTitle(match.squadB)}</span>
              </>
            ) : (
              <span className="text-xs text-[#64756f] dark:text-[#8ea098] italic">
                Awaiting winner…
              </span>
            )}
          </span>
          {res && (
            <span className="font-mono-label text-xs tabular-nums shrink-0">
              {100 - res.rng.finalProbA}%
            </span>
          )}
        </div>
      </div>

      {res ? (
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="text-[#43534d] dark:text-[#c0cbc6] truncate">
            {res.winner.shortLabel} won · Roll {res.rng.decisiveRoll}
          </span>
          <button
            type="button"
            onClick={onInspect}
            className="text-xs font-semibold text-[#28664b] dark:text-[#36986d] hover:underline whitespace-nowrap cursor-pointer"
          >
            Load in Arena
          </button>
        </div>
      ) : ready ? (
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onResolve}
            className="min-h-[34px] px-3 py-1 rounded-lg bg-[#28664b] dark:bg-[#36986d] text-white dark:text-[#0e1613] text-xs font-semibold whitespace-nowrap cursor-pointer"
          >
            Fight Now
          </button>
          <button
            type="button"
            onClick={onInspect}
            className="text-xs font-medium text-[#43534d] dark:text-[#c0cbc6] hover:underline whitespace-nowrap cursor-pointer"
          >
            Send to Arena
          </button>
        </div>
      ) : (
        <div className="text-xs text-[#64756f] dark:text-[#8ea098] flex items-center gap-1.5">
          <Shield className="w-3.5 h-3.5" aria-hidden="true" />
          Previous round pending
        </div>
      )}
    </div>
  );
}
