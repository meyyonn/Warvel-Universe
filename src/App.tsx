import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  ArrowLeftRight,
  ArrowRight,
  Moon,
  RefreshCw,
  Scale,
  ShieldBan,
  Sun,
  Swords,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { COMBATANTS, UNPROFILED_ROSTER } from './data/warvelData';
import {
  BALANCED_HP,
  balanceCombatant,
  BALANCED_RULES,
  BALANCED_STAT_TOTAL,
} from './engine/balancedEngine';
import {
  ARENA_CONDITIONS,
  DEFAULT_MUTATORS,
  aggregateTeamCombatant,
  analyzeTeamMatchup,
  playResolveChime,
  playWheelTick,
  simulateSeries,
} from './engine/matchupEngine';
import type {
  BattleMutators,
  BattleSimulationResult,
  Combatant,
  CombatantCategory,
  CombatantRecord,
  CombatStance,
  MatchHistoryEntry,
  MatchMode,
  SeriesFormat,
  SeriesSimulationResult,
} from './types/warvel';
import { FateWheel } from './components/FateWheel';
import { TeamDraftStage } from './components/TeamDraftStage';
import { BanManager } from './components/BanManager';
import { FighterDossier } from './components/FighterDossier';
import { AttributeChart } from './components/AttributeChart';
import { BattleSimulation } from './components/BattleSimulation';
import { TelemetryPanel } from './components/TelemetryPanel';
import { RosterArchive } from './components/RosterArchive';
import { TournamentBracket } from './components/TournamentBracket';
import { MonteCarloLab } from './components/MonteCarloLab';
import { AbilityInspector } from './components/AbilityInspector';

const STORAGE_KEY = 'warvel_arena_state_v4';

type WorkspaceTab = 'arena' | 'tournament' | 'compare' | 'standings' | 'roster';

interface PersistedState {
  matchMode: MatchMode;
  fighterAId: string;
  fighterBId: string;
  teamAIds: string[];
  teamBIds: string[];
  teamASize: number;
  teamBSize: number;
  bannedIds: string[];
  mutators: BattleMutators;
  stanceA: CombatStance;
  stanceB: CombatStance;
  seriesFormat: SeriesFormat;
  forcedArenaName: string | null;
  allowMirror: boolean;
  fastMode: boolean;
  soundEnabled: boolean;
  isDark: boolean;
  favorites: string[];
  history: MatchHistoryEntry[];
  records: Record<string, CombatantRecord>;
}

function getFighterById(id: string): Combatant {
  return COMBATANTS.find((c) => c.id === id) || COMBATANTS[0];
}

function targetAngleForIndex(index: number, total: number): number {
  if (total <= 0) return -Math.PI / 2;
  const slice = (Math.PI * 2) / total;
  return -Math.PI / 2 - (index + 0.5) * slice;
}

function loadInitialState(): PersistedState {
  const validIds = new Set(COMBATANTS.map((c) => c.id));
  const defaults: PersistedState = {
    matchMode: '1v1',
    fighterAId: 'allen',
    fighterBId: 'satanstar',
    teamAIds: ['allen', 'alkefor', 'gingson', 'takame_eudoki', 'don_claire'],
    teamBIds: ['satanstar', 'titran', 'syphron', 'gigamonit', 'hazarillo'],
    teamASize: 2,
    teamBSize: 3,
    bannedIds: [],
    mutators: DEFAULT_MUTATORS,
    stanceA: 'balanced',
    stanceB: 'balanced',
    seriesFormat: 'single',
    forcedArenaName: null,
    allowMirror: false,
    fastMode: false,
    soundEnabled: true,
    isDark: true,
    favorites: ['allen', 'alkefor'],
    history: [],
    records: {},
  };

  const sanitizeTeam = (arr: unknown, fallback: string[]) => {
    if (!Array.isArray(arr) || arr.length === 0) return fallback;
    return fallback.map((defId, i) => {
      const candidate = arr[i];
      return typeof candidate === 'string' && validIds.has(candidate) ? candidate : defId;
    });
  };

  const clampSize = (n: unknown, def: number) =>
    typeof n === 'number' && Number.isFinite(n) ? Math.max(1, Math.min(5, Math.round(n))) : def;

  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ||
      window.localStorage.getItem('warvel_arena_state_v3') ||
      window.localStorage.getItem('warvel_arena_state_v2');
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      matchMode:
        parsed.matchMode === '1v1' ||
        parsed.matchMode === '2v2' ||
        parsed.matchMode === '4v4' ||
        parsed.matchMode === 'custom'
          ? parsed.matchMode
          : defaults.matchMode,
      fighterAId:
        parsed.fighterAId && validIds.has(parsed.fighterAId)
          ? parsed.fighterAId
          : defaults.fighterAId,
      fighterBId:
        parsed.fighterBId && validIds.has(parsed.fighterBId)
          ? parsed.fighterBId
          : defaults.fighterBId,
      teamAIds: sanitizeTeam(parsed.teamAIds, defaults.teamAIds),
      teamBIds: sanitizeTeam(parsed.teamBIds, defaults.teamBIds),
      teamASize: clampSize(parsed.teamASize, defaults.teamASize),
      teamBSize: clampSize(parsed.teamBSize, defaults.teamBSize),
      bannedIds: Array.isArray(parsed.bannedIds)
        ? parsed.bannedIds.filter((id): id is string => typeof id === 'string' && validIds.has(id))
        : defaults.bannedIds,
      mutators: parsed.mutators ? { ...DEFAULT_MUTATORS, ...parsed.mutators } : defaults.mutators,
      stanceA: parsed.stanceA || defaults.stanceA,
      stanceB: parsed.stanceB || defaults.stanceB,
      seriesFormat:
        parsed.seriesFormat === 'single' || parsed.seriesFormat === 'bo3' || parsed.seriesFormat === 'bo5'
          ? parsed.seriesFormat
          : defaults.seriesFormat,
      forcedArenaName:
        typeof parsed.forcedArenaName === 'string' &&
        ARENA_CONDITIONS.some((c) => c.name === parsed.forcedArenaName)
          ? parsed.forcedArenaName
          : null,
      allowMirror: typeof parsed.allowMirror === 'boolean' ? parsed.allowMirror : defaults.allowMirror,
      fastMode: typeof parsed.fastMode === 'boolean' ? parsed.fastMode : defaults.fastMode,
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : defaults.soundEnabled,
      isDark: typeof parsed.isDark === 'boolean' ? parsed.isDark : defaults.isDark,
      favorites: Array.isArray(parsed.favorites)
        ? parsed.favorites.filter((id): id is string => typeof id === 'string' && validIds.has(id))
        : defaults.favorites,
      history: Array.isArray(parsed.history) ? parsed.history : defaults.history,
      records: parsed.records && typeof parsed.records === 'object' ? parsed.records : defaults.records,
    };
  } catch {
    return defaults;
  }
}

export default function App() {
  const initial = useMemo(() => loadInitialState(), []);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('arena');
  const [matchMode, setMatchMode] = useState<MatchMode>(initial.matchMode);
  const [fighterAId, setFighterAId] = useState<string>(initial.fighterAId);
  const [fighterBId, setFighterBId] = useState<string>(initial.fighterBId);
  const [teamAIds, setTeamAIds] = useState<string[]>(initial.teamAIds);
  const [teamBIds, setTeamBIds] = useState<string[]>(initial.teamBIds);
  const [teamASize, setTeamASize] = useState<number>(initial.teamASize);
  const [teamBSize, setTeamBSize] = useState<number>(initial.teamBSize);
  const [locksA, setLocksA] = useState<boolean[]>([false, false, false, false, false]);
  const [locksB, setLocksB] = useState<boolean[]>([false, false, false, false, false]);

  const [bannedIds, setBannedIds] = useState<string[]>(initial.bannedIds);
  const [showBanManager, setShowBanManager] = useState<boolean>(false);
  const [inspectedFighterId, setInspectedFighterId] = useState<string | null>(null);
  const [mutators, setMutators] = useState<BattleMutators>(initial.mutators);

  const [stanceA, setStanceA] = useState<CombatStance>(initial.stanceA);
  const [stanceB, setStanceB] = useState<CombatStance>(initial.stanceB);
  const [seriesFormat, setSeriesFormat] = useState<SeriesFormat>(initial.seriesFormat);
  const [forcedArenaName, setForcedArenaName] = useState<string | null>(initial.forcedArenaName);

  const [lockA, setLockA] = useState<boolean>(false);
  const [lockB, setLockB] = useState<boolean>(false);
  const [allowMirror, setAllowMirror] = useState<boolean>(initial.allowMirror);
  const [fastMode, setFastMode] = useState<boolean>(initial.fastMode);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(initial.soundEnabled);
  const [isDark, setIsDark] = useState<boolean>(initial.isDark);
  const [favorites, setFavorites] = useState<string[]>(initial.favorites);

  const availableCombatants = useMemo(
    () => COMBATANTS.filter((c) => !bannedIds.includes(c.id)),
    [bannedIds]
  );

  const [spinningA, setSpinningA] = useState<boolean>(false);
  const [spinningB, setSpinningB] = useState<boolean>(false);
  const [angleA, setAngleA] = useState<number>(() => {
    const pool = COMBATANTS.filter((c) => !initial.bannedIds.includes(c.id));
    const idx = Math.max(0, pool.findIndex((c) => c.id === initial.fighterAId));
    return targetAngleForIndex(idx, Math.max(1, pool.length));
  });
  const [angleB, setAngleB] = useState<number>(() => {
    const pool = COMBATANTS.filter((c) => !initial.bannedIds.includes(c.id));
    const idx = Math.max(0, pool.findIndex((c) => c.id === initial.fighterBId));
    return targetAngleForIndex(idx, Math.max(1, pool.length));
  });
  const [statusMessage, setStatusMessage] = useState<string>(
    'Ready — configure fighters, bans, or squads, then press Run Duel.'
  );
  const [filterCategory, setFilterCategory] = useState<'all' | CombatantCategory>('all');
  const [history, setHistory] = useState<MatchHistoryEntry[]>(initial.history);
  const [records, setRecords] = useState<Record<string, CombatantRecord>>(initial.records);

  const [seriesResult, setSeriesResult] = useState<SeriesSimulationResult | null>(null);
  const [activeRoundIndex, setActiveRoundIndex] = useState<number>(0);
  const [simulationKey, setSimulationKey] = useState<number>(1);
  const [visiblePhases, setVisiblePhases] = useState<number>(0);

  const angleARef = useRef(angleA);
  const angleBRef = useRef(angleB);
  const spinningARef = useRef(spinningA);
  angleARef.current = angleA;
  angleBRef.current = angleB;
  spinningARef.current = spinningA;

  const animRef = useRef<{ A: number | null; B: number | null }>({ A: null, B: null });
  const phaseTimersRef = useRef<number[]>([]);

  // Auto-replace banned selections and keep wheel slice angles aligned with active pool size
  useEffect(() => {
    if (availableCombatants.length === 0) return;

    let nextAId = fighterAId;
    let nextBId = fighterBId;

    if (bannedIds.includes(fighterAId)) {
      const next = availableCombatants.find((c) => c.id !== fighterBId) || availableCombatants[0];
      nextAId = next.id;
      setFighterAId(nextAId);
    }
    if (bannedIds.includes(fighterBId)) {
      const next = availableCombatants.find((c) => c.id !== nextAId) || availableCombatants[0];
      nextBId = next.id;
      setFighterBId(nextBId);
    }

    if (!spinningA && !spinningB) {
      const idxA = availableCombatants.findIndex((c) => c.id === nextAId);
      const idxB = availableCombatants.findIndex((c) => c.id === nextBId);
      if (idxA >= 0) setAngleA(targetAngleForIndex(idxA, availableCombatants.length));
      if (idxB >= 0) setAngleB(targetAngleForIndex(idxB, availableCombatants.length));
    }

    setTeamAIds((prev) =>
      prev.map((id, i) =>
        bannedIds.includes(id)
          ? availableCombatants[i % availableCombatants.length].id
          : id
      )
    );
    setTeamBIds((prev) =>
      prev.map((id, i) =>
        bannedIds.includes(id)
          ? availableCombatants[(i + 1) % availableCombatants.length].id
          : id
      )
    );
  }, [availableCombatants, bannedIds, fighterAId, fighterBId, spinningA, spinningB]);

  const fighterA = useMemo(
    () => availableCombatants.find((c) => c.id === fighterAId) || availableCombatants[0] || getFighterById(fighterAId),
    [availableCombatants, fighterAId]
  );
  const fighterB = useMemo(
    () => availableCombatants.find((c) => c.id === fighterBId) || availableCombatants[Math.min(1, availableCombatants.length - 1)] || getFighterById(fighterBId),
    [availableCombatants, fighterBId]
  );

  // In Balanced Fight Mode the cards show the balanced HP, tier and stats that the fight will use
  const displayCombatants = useMemo(
    () => (mutators.balanced ? availableCombatants.map(balanceCombatant) : availableCombatants),
    [availableCombatants, mutators.balanced]
  );
  const shownFighterA = mutators.balanced ? balanceCombatant(fighterA) : fighterA;
  const shownFighterB = mutators.balanced ? balanceCombatant(fighterB) : fighterB;

  const sizeA = matchMode === '4v4' ? 4 : matchMode === '2v2' ? 2 : matchMode === 'custom' ? teamASize : 1;
  const sizeB = matchMode === '4v4' ? 4 : matchMode === '2v2' ? 2 : matchMode === 'custom' ? teamBSize : 1;

  const activeTeamA = useMemo(() => {
    if (matchMode === '1v1') return [fighterA];
    return teamAIds.slice(0, sizeA).map((id) => getFighterById(id));
  }, [fighterA, matchMode, sizeA, teamAIds]);

  const activeTeamB = useMemo(() => {
    if (matchMode === '1v1') return [fighterB];
    return teamBIds.slice(0, sizeB).map((id) => getFighterById(id));
  }, [fighterB, matchMode, sizeB, teamBIds]);

  const previewAnalysis = useMemo(
    () => analyzeTeamMatchup(activeTeamA, activeTeamB, stanceA, stanceB, mutators),
    [activeTeamA, activeTeamB, stanceA, stanceB, mutators]
  );

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  useEffect(() => {
    try {
      const payload: PersistedState = {
        matchMode,
        fighterAId,
        fighterBId,
        teamAIds,
        teamBIds,
        teamASize,
        teamBSize,
        bannedIds,
        mutators,
        stanceA,
        stanceB,
        seriesFormat,
        forcedArenaName,
        allowMirror,
        fastMode,
        soundEnabled,
        isDark,
        favorites,
        history,
        records,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }, [
    matchMode,
    fighterAId,
    fighterBId,
    teamAIds,
    teamBIds,
    teamASize,
    teamBSize,
    bannedIds,
    mutators,
    stanceA,
    stanceB,
    seriesFormat,
    forcedArenaName,
    allowMirror,
    fastMode,
    soundEnabled,
    isDark,
    favorites,
    history,
    records,
  ]);

  useEffect(() => {
    const animations = animRef.current;
    return () => {
      if (animations.A) cancelAnimationFrame(animations.A);
      if (animations.B) cancelAnimationFrame(animations.B);
      phaseTimersRef.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const clearPhaseTimers = useCallback(() => {
    phaseTimersRef.current.forEach((id) => window.clearTimeout(id));
    phaseTimersRef.current = [];
  }, []);

  const stageMatchup = useCallback(
    (message: string) => {
      clearPhaseTimers();
      setSeriesResult(null);
      setActiveRoundIndex(0);
      setVisiblePhases(0);
      setStatusMessage(message);
    },
    [clearPhaseTimers]
  );

  const recordSingleMatch = useCallback(
    (res: BattleSimulationResult, seriesLabel?: string) => {
      const winMembers = res.winnerSide === 'A' ? res.teamA : res.teamB;
      const loseMembers = res.winnerSide === 'A' ? res.teamB : res.teamA;

      setRecords((prev) => {
        const next = { ...prev };
        winMembers.forEach((m) => {
          const cur = next[m.id] || { wins: 0, losses: 0 };
          next[m.id] = { wins: cur.wins + 1, losses: cur.losses };
        });
        loseMembers.forEach((m) => {
          const cur = next[m.id] || { wins: 0, losses: 0 };
          next[m.id] = { wins: cur.wins, losses: cur.losses + 1 };
        });
        return next;
      });

      const nameA = res.teamA.map((m) => m.shortLabel).join(' + ');
      const nameB = res.teamB.map((m) => m.shortLabel).join(' + ');
      const winnerProb =
        res.winnerSide === 'A' ? res.rng.finalProbA : 100 - res.rng.finalProbA;
      const wasUpset =
        winnerProb < 50 && !res.analysis.specialVerdict?.includes('Royal Command');

      const entry: MatchHistoryEntry = {
        idA: res.teamA[0].id,
        idB: res.teamB[0].id,
        nameA,
        nameB,
        winnerId: res.winner.id,
        winnerName: res.winner.name,
        probA: res.rng.finalProbA,
        wasUpset,
        seriesLabel,
        mode: res.mode,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setHistory((prev) => [entry, ...prev].slice(0, 40));
    },
    []
  );

  const handleRunDuel = useCallback(
    (customTeamA?: Combatant[], customTeamB?: Combatant[]) => {
      if (spinningA || spinningB || availableCombatants.length === 0) return;
      setActiveTab('arena');
      clearPhaseTimers();

      const tA = customTeamA || activeTeamA;
      const tB = customTeamB || activeTeamB;
      const series = simulateSeries(tA, tB, matchMode, seriesFormat, {
        stanceA,
        stanceB,
        forcedArenaName,
        mutators,
      });

      setSeriesResult(series);
      setActiveRoundIndex(series.rounds.length - 1);
      setSimulationKey((k) => k + 1);

      const commitOutcome = () => {
        playResolveChime(soundEnabled);
        if (series.format === 'single') {
          setStatusMessage(
            `Match resolved: ${series.seriesWinner.name} defeats ${series.seriesLoser.name}`
          );
          recordSingleMatch(series.rounds[0]);
        } else {
          setStatusMessage(
            `Series resolved (${series.winsA}–${series.winsB}): ${series.seriesWinner.name} wins`
          );
          series.rounds.forEach((r, idx) => {
            recordSingleMatch(
              r,
              `${series.format === 'bo5' ? 'Bo5' : 'Bo3'} · Round ${idx + 1}`
            );
          });
        }
      };

      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const instant = fastMode || reduced;

      if (typeof document !== 'undefined') {
        window.setTimeout(() => {
          const simEl = document.getElementById('simulation');
          if (simEl) {
            const rect = simEl.getBoundingClientRect();
            if (rect.top > window.innerHeight * 0.72 || rect.top < 0) {
              simEl.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
            }
          }
        }, 40);
      }

      if (instant) {
        setVisiblePhases(4);
        commitOutcome();
      } else {
        setStatusMessage(`Duel underway (${tA.length}v${tB.length})…`);
        setVisiblePhases(1);
        [1, 2, 3].forEach((idx) => {
          const timerId = window.setTimeout(() => {
            setVisiblePhases(idx + 1);
            if (idx < 3) {
              playWheelTick(soundEnabled);
            } else {
              commitOutcome();
            }
          }, idx * 620);
          phaseTimersRef.current.push(timerId);
        });
      }
    },
    [
      activeTeamA,
      activeTeamB,
      availableCombatants.length,
      clearPhaseTimers,
      fastMode,
      forcedArenaName,
      matchMode,
      mutators,
      recordSingleMatch,
      seriesFormat,
      soundEnabled,
      spinningA,
      spinningB,
      stanceA,
      stanceB,
    ]
  );

  const pickRandomTarget = useCallback(
    (excludeId: string | null): Combatant => {
      const pool =
        !allowMirror && excludeId && availableCombatants.length > 1
          ? availableCombatants.filter((c) => c.id !== excludeId)
          : availableCombatants;
      return pool[Math.floor(Math.random() * pool.length)];
    },
    [allowMirror, availableCombatants]
  );

  const animateWheel = useCallback(
    (side: 'A' | 'B', targetFighter: Combatant, onDone: () => void) => {
      const total = availableCombatants.length;
      if (total === 0) return;
      const idx = Math.max(0, availableCombatants.findIndex((c) => c.id === targetFighter.id));
      const baseTarget = targetAngleForIndex(idx, total);
      const startAngle = side === 'A' ? angleARef.current : angleBRef.current;

      const currentTurns = Math.floor(startAngle / (Math.PI * 2));
      const extraSpins = 4 + Math.floor(Math.random() * 2);
      let endAngle = baseTarget + (currentTurns + extraSpins) * Math.PI * 2;
      while (endAngle <= startAngle + Math.PI * 4) {
        endAngle += Math.PI * 2;
      }

      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const duration = fastMode || reduced ? 60 : 1650;
      const startTime = performance.now();

      if (animRef.current[side]) {
        cancelAnimationFrame(animRef.current[side]!);
      }

      if (side === 'A') {
        spinningARef.current = true;
        setSpinningA(true);
      } else {
        setSpinningB(true);
      }

      const slice = (Math.PI * 2) / total;
      let lastSliceIdx = -1;

      const frame = (now: number) => {
        const elapsed = now - startTime;
        const t = Math.min(1, elapsed / duration);
        const eased = 1 - Math.pow(1 - t, 4);
        const cur = startAngle + (endAngle - startAngle) * eased;

        const normAngle = (((-Math.PI / 2 - cur) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        const sliceIdx = Math.floor(normAngle / slice) % total;
        if (sliceIdx !== lastSliceIdx && duration > 100) {
          lastSliceIdx = sliceIdx;
          if (side === 'A' || !spinningARef.current) {
            playWheelTick(soundEnabled);
          }
        }

        if (side === 'A') setAngleA(cur);
        else setAngleB(cur);

        if (t < 1) {
          animRef.current[side] = requestAnimationFrame(frame);
        } else {
          if (side === 'A') {
            spinningARef.current = false;
            setSpinningA(false);
            setFighterAId(targetFighter.id);
          } else {
            setSpinningB(false);
            setFighterBId(targetFighter.id);
          }
          onDone();
        }
      };

      animRef.current[side] = requestAnimationFrame(frame);
    },
    [availableCombatants, fastMode, soundEnabled]
  );

  const handleRandomizeTeam = useCallback(
    (side: 'A' | 'B') => {
      if (availableCombatants.length === 0) return;
      const locks = side === 'A' ? locksA : locksB;
      const setter = side === 'A' ? setTeamAIds : setTeamBIds;
      setter((prev) => {
        const used = new Set<string>(prev.filter((_, idx) => locks[idx]));
        return prev.map((id, idx) => {
          if (locks[idx]) return id;
          const uniquePool = availableCombatants.filter((c) => !used.has(c.id));
          const pool = uniquePool.length > 0 ? uniquePool : availableCombatants;
          const pick = pool[Math.floor(Math.random() * pool.length)].id;
          used.add(pick);
          return pick;
        });
      });
      stageMatchup(`Randomized ${side === 'A' ? 'Squad Alpha' : 'Squad Bravo'} — Press Run Duel.`);
    },
    [availableCombatants, locksA, locksB, stageMatchup]
  );

  const handleSpinBoth = useCallback(() => {
    if (spinningA || spinningB || availableCombatants.length === 0) return;
    setActiveTab('arena');

    if (matchMode !== '1v1') {
      handleRandomizeTeam('A');
      handleRandomizeTeam('B');
      return;
    }

    if (lockA && lockB) {
      setStatusMessage('Both slots are locked — unlock at least one slot to spin.');
      return;
    }

    stageMatchup('Spinning matchup wheels…');

    const targetA = lockA ? fighterA : pickRandomTarget(lockB ? fighterB.id : null);
    const targetB = lockB ? fighterB : pickRandomTarget(allowMirror ? null : targetA.id);

    let pending = (lockA ? 0 : 1) + (lockB ? 0 : 1);
    const onComplete = () => {
      pending -= 1;
      if (pending <= 0) {
        setStatusMessage(`Staged: ${targetA.name} vs ${targetB.name} — Press Run Duel to begin.`);
      }
    };

    if (!lockA) animateWheel('A', targetA, onComplete);
    if (!lockB) animateWheel('B', targetB, onComplete);
  }, [
    allowMirror,
    animateWheel,
    availableCombatants.length,
    fighterA,
    fighterB,
    handleRandomizeTeam,
    lockA,
    lockB,
    matchMode,
    pickRandomTarget,
    spinningA,
    spinningB,
    stageMatchup,
  ]);

  const handleSpinSingle = (side: 'A' | 'B') => {
    if (spinningA || spinningB || availableCombatants.length === 0) return;
    if ((side === 'A' && lockA) || (side === 'B' && lockB)) {
      setStatusMessage(`Slot ${side} is locked. Unlock it before spinning.`);
      return;
    }

    const otherId = side === 'A' ? fighterB.id : fighterA.id;
    const target = pickRandomTarget(otherId);
    stageMatchup(`Spinning Corner ${side} wheel…`);

    animateWheel(side, target, () => {
      const nextA = side === 'A' ? target : fighterA;
      const nextB = side === 'B' ? target : fighterB;
      setStatusMessage(`Staged: ${nextA.name} vs ${nextB.name} — Press Run Duel to begin.`);
    });
  };

  const handleManualSelect = (side: 'A' | 'B', id: string) => {
    if (spinningA || spinningB || availableCombatants.length === 0) return;
    const idx = Math.max(0, availableCombatants.findIndex((c) => c.id === id));
    const newAngle = targetAngleForIndex(idx, availableCombatants.length);

    if (side === 'A') {
      setFighterAId(id);
      setAngleA(newAngle);
    } else {
      setFighterBId(id);
      setAngleB(newAngle);
    }

    const fA = side === 'A' ? getFighterById(id) : fighterA;
    const fB = side === 'B' ? getFighterById(id) : fighterB;
    stageMatchup(`Staged: ${fA.name} vs ${fB.name} — Press Run Duel to begin.`);
  };

  const handleSwapCorners = useCallback(() => {
    if (spinningA || spinningB) return;
    if (matchMode !== '1v1') {
      setTeamAIds(teamBIds);
      setTeamBIds(teamAIds);
      if (matchMode === 'custom') {
        setTeamASize(teamBSize);
        setTeamBSize(teamASize);
      }
      setStanceA(stanceB);
      setStanceB(stanceA);
      stageMatchup('Swapped Squad Alpha and Squad Bravo.');
      return;
    }
    const nextA = fighterB.id;
    const nextB = fighterA.id;
    setFighterAId(nextA);
    setFighterBId(nextB);
    setStanceA(stanceB);
    setStanceB(stanceA);
    const idxA = Math.max(0, availableCombatants.findIndex((c) => c.id === nextA));
    const idxB = Math.max(0, availableCombatants.findIndex((c) => c.id === nextB));
    setAngleA(targetAngleForIndex(idxA, Math.max(1, availableCombatants.length)));
    setAngleB(targetAngleForIndex(idxB, Math.max(1, availableCombatants.length)));
    stageMatchup(`Swapped corners: ${getFighterById(nextA).name} vs ${getFighterById(nextB).name}`);
  }, [availableCombatants, fighterA.id, fighterB.id, matchMode, spinningA, spinningB, stageMatchup, stanceA, stanceB, teamAIds, teamASize, teamBIds, teamBSize]);

  const handleToggleBan = (id: string) => {
    setBannedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
    stageMatchup('Updated character ban pool.');
  };

  const handleBanMany = (ids: string[]) => {
    setBannedIds((prev) => Array.from(new Set([...prev, ...ids])));
    stageMatchup('Applied bulk ban preset.');
  };

  const handleLoadPairInArena = (idA: string, idB: string) => {
    if (spinningA || spinningB) return;
    setMatchMode('1v1');
    setActiveTab('arena');
    setFighterAId(idA);
    setFighterBId(idB);
    const idxA = Math.max(0, availableCombatants.findIndex((c) => c.id === idA));
    const idxB = Math.max(0, availableCombatants.findIndex((c) => c.id === idB));
    setAngleA(targetAngleForIndex(idxA, Math.max(1, availableCombatants.length)));
    setAngleB(targetAngleForIndex(idxB, Math.max(1, availableCombatants.length)));
    stageMatchup(`Loaded ${getFighterById(idA).name} vs ${getFighterById(idB).name} — Press Run Duel.`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAssignFromRoster = (side: 'A' | 'B', id: string) => {
    if (bannedIds.includes(id)) return;
    setMatchMode('1v1');
    handleManualSelect(side, id);
    setActiveTab('arena');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleFavorite = (id: string) => {
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleExportCsv = () => {
    const header = 'Side A,Side B,Winner,Side A Odds %,Format,Mode,Upset,Timestamp';
    const lines = history.map(
      (h) =>
        `"${h.nameA}","${h.nameB}","${h.winnerName}",${h.probA},"${h.seriesLabel || 'Single Duel'}","${h.mode || '1v1'}",${h.wasUpset ? 'Yes' : 'No'},"${h.timestamp}"`
    );
    const csv = [header, ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'warvel_battle_log.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setStatusMessage(`Exported ${history.length} match records to warvel_battle_log.csv.`);
  };

  const handleResetHistory = () => {
    setHistory([]);
    setRecords({});
    setStatusMessage('Match log and standings cleared.');
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA')
      ) {
        return;
      }
      if (e.key.toLowerCase() === 's' && !e.metaKey && !e.ctrlKey) {
        handleSpinBoth();
      } else if (e.key.toLowerCase() === 'x' && !e.metaKey && !e.ctrlKey) {
        handleSwapCorners();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSpinBoth, handleSwapCorners]);

  const isBusy = spinningA || spinningB;
  const isDuelRunning = seriesResult !== null && visiblePhases < 4;
  const isDuelResolved = seriesResult !== null && visiblePhases >= 4;
  const displayedRound =
    seriesResult?.rounds[Math.min(activeRoundIndex, Math.max(0, (seriesResult?.rounds.length || 1) - 1))];

  const probA =
    isDuelRunning && displayedRound
      ? displayedRound.rng.effectiveProbA
      : isDuelResolved && displayedRound
        ? displayedRound.rng.finalProbA
        : previewAnalysis.probA;
  const probB = 100 - probA;

  const navTabs: Array<{ id: WorkspaceTab; label: string }> = [
    { id: 'arena', label: 'Arena' },
    { id: 'tournament', label: 'Tournament' },
    { id: 'compare', label: 'Compare' },
    { id: 'standings', label: 'Standings' },
    { id: 'roster', label: 'Roster' },
  ];

  const switchTab = (tab: WorkspaceTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const compareFighterA = useMemo(
    () =>
      matchMode === '1v1'
        ? fighterA
        : aggregateTeamCombatant(activeTeamA, 'Squad Alpha', mutators, stanceA),
    [activeTeamA, fighterA, matchMode, mutators, stanceA]
  );
  const compareFighterB = useMemo(
    () =>
      matchMode === '1v1'
        ? fighterB
        : aggregateTeamCombatant(activeTeamB, 'Squad Bravo', mutators, stanceB),
    [activeTeamB, fighterB, matchMode, mutators, stanceB]
  );

  const handleToggleBalanced = () => {
    setMutators((prev) =>
      prev.balanced
        ? { ...prev, balanced: false }
        : { ...prev, balanced: true, equalized: false, noHax: false }
    );
    stageMatchup(
      mutators.balanced
        ? 'Balanced Fight Mode off. Lore rules are back. Press Run Duel.'
        : 'Balanced Fight Mode on. Stats and ability power are equal. Press Run Duel.'
    );
  };

  const mutatorList: Array<{ key: keyof BattleMutators; label: string }> = [
    { key: 'equalized', label: 'Equalized Stats' },
    { key: 'highVolatility', label: 'High Volatility' },
    { key: 'suddenDeath', label: 'Sudden Death' },
    { key: 'noHax', label: 'No Hax' },
  ];

  const ratioTag = `${activeTeamA.length}v${activeTeamB.length}`;
  const headerTitleA =
    matchMode === '1v1' ? fighterA.name : `Alpha (${activeTeamA.map((m) => m.shortLabel).join(', ')})`;
  const headerTitleB =
    matchMode === '1v1' ? fighterB.name : `Bravo (${activeTeamB.map((m) => m.shortLabel).join(', ')})`;

  return (
    <MotionConfig reducedMotion="user">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#cfd9d4] dark:border-[#293832] bg-[#ffffff]/92 dark:bg-[#0e1613]/92 backdrop-blur-md">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => switchTab('arena')}
            className="font-headline font-bold text-lg tracking-tight text-[#131b18] dark:text-[#f2efe9] whitespace-nowrap shrink-0 hover:text-[#28664b] dark:hover:text-[#36986d] transition-colors cursor-pointer"
          >
            Warvel Arena
          </button>

          <nav aria-label="Workspace navigation" className="hidden md:flex items-center gap-6 text-sm font-medium">
            {navTabs.map((t) => {
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => switchTab(t.id)}
                  className={`relative py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-[#131b18] dark:text-[#f2efe9] font-semibold'
                      : 'text-[#43534d] dark:text-[#c0cbc6] hover:text-[#131b18] dark:hover:text-white'
                  }`}
                >
                  {t.label}
                  {active && (
                    <motion.span
                      layoutId="nav-underline"
                      className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-[#28664b] dark:bg-[#36986d]"
                      transition={{ type: 'spring', stiffness: 520, damping: 38 }}
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <motion.button
            type="button"
            whileHover={{ scale: isBusy ? 1 : 1.02 }}
            whileTap={{ scale: isBusy ? 1 : 0.98 }}
            disabled={isBusy || availableCombatants.length === 0}
            onClick={handleSpinBoth}
            className="min-h-[40px] px-4 py-2 rounded-lg border border-[#1b4b36] bg-[#28664b] dark:bg-[#36986d] dark:border-[#36986d] text-white dark:text-[#0e1613] text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-2 hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-45"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isBusy ? 'animate-spin' : ''}`} aria-hidden="true" />
            {matchMode === '1v1' ? 'Spin Both Wheels' : 'Randomize Squads'}
          </motion.button>
        </div>

        <div className="md:hidden border-t border-[#cfd9d4] dark:border-[#293832] px-3 py-2 flex items-center justify-between gap-1.5 bg-[#e3eae6] dark:bg-[#16221e] overflow-x-auto">
          {navTabs.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => switchTab(t.id)}
                className={`flex-1 min-h-[36px] px-2.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#ffffff] dark:bg-[#253630] text-[#131b18] dark:text-[#f2efe9] shadow-sm'
                    : 'text-[#43534d] dark:text-[#c0cbc6]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </header>

      <main className="max-w-[1280px] mx-auto px-4 sm:px-6 py-7 sm:py-8 flex flex-col gap-6">
        {/* Global Matchup & Workspace Toolbar */}
        <section
          aria-label="Match setup and preferences"
          className="rounded-2xl px-5 py-4 bg-[#e3eae6] dark:bg-[#16221e] border border-[#cfd9d4] dark:border-[#293832] flex flex-col gap-3.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-col gap-0.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#64756f] dark:text-[#8ea098]">
                <span>{ratioTag} Matchup</span>
                <span aria-hidden="true">·</span>
                <span>{availableCombatants.length} Active / {bannedIds.length} Banned</span>
                <span aria-hidden="true" className="hidden sm:inline">·</span>
                <span className="hidden sm:inline">Shortcuts: S = Randomize · X = Swap</span>
              </div>
              <h1
                className="font-headline font-bold text-xl sm:text-2xl text-[#131b18] dark:text-[#f2efe9] leading-snug"
                style={{ textWrap: 'balance' }}
              >
                <span className="text-[#a42c2d] dark:text-[#e05656]">{headerTitleA}</span>{' '}
                <span className="text-[#64756f] dark:text-[#8ea098] font-normal text-lg">vs</span>{' '}
                <span className="text-[#1e5274] dark:text-[#5398db]">{headerTitleB}</span>
              </h1>
            </div>

            <span className="text-xs font-medium text-[#43534d] dark:text-[#c0cbc6]" aria-live="polite">
              {statusMessage}
            </span>
          </div>

          <div className="pt-3 border-t border-[#cfd9d4] dark:border-[#293832] flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                {/* Match Mode Segmented Control */}
                <div
                  className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#ffffff] dark:bg-[#1e2c27] border border-[#cfd9d4] dark:border-[#293832]"
                  role="group"
                  aria-label="Match team size mode"
                >
                  {(['1v1', '2v2', '4v4', 'custom'] as MatchMode[]).map((m) => {
                    const active = matchMode === m;
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          setMatchMode(m);
                          stageMatchup(
                            m === 'custom'
                              ? `Switched to Custom (${teamASize}v${teamBSize}) battle mode — adjust counts or pick a preset.`
                              : `Switched to ${m.toUpperCase()} battle mode — Press Run Duel.`
                          );
                        }}
                        className={`min-h-[32px] px-3 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#28664b] text-white dark:bg-[#36986d] dark:text-[#0e1613]'
                            : 'text-[#43534d] dark:text-[#c0cbc6] hover:text-[#131b18] dark:hover:text-white'
                        }`}
                      >
                        {m === 'custom' ? 'Custom' : m}
                      </button>
                    );
                  })}
                </div>

                {/* Series Format Segmented Control */}
                <div
                  className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#ffffff] dark:bg-[#1e2c27] border border-[#cfd9d4] dark:border-[#293832]"
                  role="group"
                  aria-label="Match series format"
                >
                  {(['single', 'bo3', 'bo5'] as SeriesFormat[]).map((fmt) => {
                    const active = seriesFormat === fmt;
                    const lbl = fmt === 'single' ? 'Single' : fmt === 'bo3' ? 'Bo3' : 'Bo5';
                    return (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => {
                          setSeriesFormat(fmt);
                          stageMatchup(`Series format set to ${lbl} — Press Run Duel to begin.`);
                        }}
                        className={`min-h-[32px] px-2.5 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#28664b] text-white dark:bg-[#36986d] dark:text-[#0e1613]'
                            : 'text-[#43534d] dark:text-[#c0cbc6] hover:text-[#131b18] dark:hover:text-white'
                        }`}
                      >
                        {lbl}
                      </button>
                    );
                  })}
                </div>

                {/* Arena Terrain Override Picker */}
                <select
                  aria-label="Arena terrain condition"
                  value={forcedArenaName || 'RANDOM'}
                  onChange={(e) => {
                    const val = e.target.value === 'RANDOM' ? null : e.target.value;
                    setForcedArenaName(val);
                    stageMatchup(
                      val
                        ? `Arena locked to ${val} — Press Run Duel to begin.`
                        : 'Arena set to Random RNG Draw.'
                    );
                  }}
                  className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[#cfd9d4] dark:border-[#293832] bg-[#ffffff] dark:bg-[#1e2c27] text-xs font-medium text-[#131b18] dark:text-[#f2efe9] cursor-pointer"
                >
                  <option value="RANDOM">Arena: Random RNG Draw</option>
                  {ARENA_CONDITIONS.map((cond) => (
                    <option key={cond.name} value={cond.name}>
                      Arena: {cond.name}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  aria-expanded={showBanManager}
                  onClick={() => setShowBanManager((v) => !v)}
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    showBanManager || bannedIds.length > 0
                      ? 'border-[#a42c2d] bg-[#fbf0f0] text-[#7a1e1f] dark:border-[#e05656]/55 dark:bg-[#e05656]/15 dark:text-[#f28585]'
                      : 'border-[#cfd9d4] dark:border-[#293832] bg-[#ffffff] dark:bg-[#1e2c27] text-[#131b18] dark:text-[#f2efe9]'
                  }`}
                >
                  <ShieldBan className="w-3.5 h-3.5" aria-hidden="true" />
                  Ban Characters ({bannedIds.length})
                </button>

              </div>

              <div className="flex flex-wrap items-center gap-2">
                {matchMode === '1v1' && (
                  <button
                    type="button"
                    aria-pressed={allowMirror}
                    onClick={() => setAllowMirror((v) => !v)}
                    className={`min-h-[40px] px-3 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      allowMirror
                        ? 'border-[#dfca9e] bg-[#faf3e4] text-[#8c5e14] dark:border-[#dfa53a]/40 dark:bg-[#dfa53a]/15 dark:text-[#dfa53a]'
                        : 'border-[#cfd9d4] dark:border-[#293832] bg-[#ffffff] dark:bg-[#1e2c27] text-[#43534d] dark:text-[#c0cbc6]'
                    }`}
                  >
                    Mirror: {allowMirror ? 'On' : 'Off'}
                  </button>
                )}

                <button
                  type="button"
                  aria-pressed={fastMode}
                  onClick={() => setFastMode((v) => !v)}
                  className={`min-h-[40px] px-3 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    fastMode
                      ? 'border-[#dfca9e] bg-[#faf3e4] text-[#8c5e14] dark:border-[#dfa53a]/40 dark:bg-[#dfa53a]/15 dark:text-[#dfa53a]'
                      : 'border-[#cfd9d4] dark:border-[#293832] bg-[#ffffff] dark:bg-[#1e2c27] text-[#43534d] dark:text-[#c0cbc6]'
                  }`}
                >
                  Instant: {fastMode ? 'On' : 'Off'}
                </button>

                <button
                  type="button"
                  aria-pressed={soundEnabled}
                  onClick={() => setSoundEnabled((v) => !v)}
                  className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[#cfd9d4] dark:border-[#293832] bg-[#ffffff] dark:bg-[#1e2c27] text-[#43534d] dark:text-[#c0cbc6] text-xs font-medium whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {soundEnabled ? (
                    <Volume2 className="w-3.5 h-3.5 text-[#28664b] dark:text-[#36986d]" aria-hidden="true" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  Sound
                </button>

                <button
                  type="button"
                  aria-pressed={isDark}
                  onClick={() => setIsDark((v) => !v)}
                  className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[#cfd9d4] dark:border-[#293832] bg-[#ffffff] dark:bg-[#1e2c27] text-[#131b18] dark:text-[#f2efe9] text-xs font-medium whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {isDark ? (
                    <Sun className="w-3.5 h-3.5 text-[#dfa53a]" aria-hidden="true" />
                  ) : (
                    <Moon className="w-3.5 h-3.5 text-[#1e5274]" aria-hidden="true" />
                  )}
                  {isDark ? 'Light Theme' : 'Dark Tabletop'}
                </button>
              </div>
            </div>

            {/* Balanced Fight Mode */}
            <div
              className={`flex flex-col gap-2 rounded-xl border px-3.5 py-3 transition-colors ${
                mutators.balanced
                  ? 'border-[#28664b]/60 dark:border-[#36986d]/60 bg-[#28664b]/8 dark:bg-[#36986d]/10'
                  : 'border-[#cfd9d4] dark:border-[#293832]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Scale className="w-4 h-4 text-[#28664b] dark:text-[#36986d] shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#131b18] dark:text-[#f2efe9]">
                      Balanced Fight Mode
                    </div>
                    <p className="text-xs text-[#43534d] dark:text-[#c0cbc6]">
                      Fair fights: equal HP, equal stat budget and equal ability power. Lore does not decide the winner.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={mutators.balanced}
                  onClick={handleToggleBalanced}
                  className={`min-h-[36px] px-4 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                    mutators.balanced
                      ? 'border-[#1b4b36] bg-[#28664b] text-white dark:bg-[#36986d] dark:border-[#36986d] dark:text-[#0e1613]'
                      : 'border-[#cfd9d4] dark:border-[#293832] bg-[#ffffff] dark:bg-[#1e2c27] text-[#131b18] dark:text-[#f2efe9]'
                  }`}
                >
                  {mutators.balanced ? 'Balanced: ON' : 'Balanced: OFF'}
                </button>
              </div>
              {mutators.balanced && (
                <ul className="text-xs text-[#43534d] dark:text-[#c0cbc6] grid gap-1 sm:grid-cols-2 list-disc pl-5">
                  <li>
                    {BALANCED_HP} HP and {BALANCED_STAT_TOTAL} stat points for every fighter
                  </li>
                  {BALANCED_RULES.slice(1).map((rule) => (
                    <li key={rule}>{rule}</li>
                  ))}
                </ul>
              )}
            </div>

            {/* Arena Mutators Row */}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#cfd9d4] dark:border-[#293832]">
              <span className="text-xs font-semibold text-[#43534d] dark:text-[#c0cbc6] mr-1">
                Mutators:
              </span>
              {mutatorList.map((m) => {
                const lockedByBalanced = mutators.balanced && (m.key === 'equalized' || m.key === 'noHax');
                const active = mutators[m.key] && !lockedByBalanced;
                return (
                  <button
                    key={m.key}
                    type="button"
                    aria-pressed={active}
                    disabled={lockedByBalanced}
                    title={lockedByBalanced ? 'Already built into Balanced Fight Mode' : undefined}
                    onClick={() => {
                      setMutators((prev) => ({ ...prev, [m.key]: !prev[m.key] }));
                      stageMatchup(`Toggled ${m.label} mutator — Press Run Duel.`);
                    }}
                    className={`min-h-[34px] px-3 py-1 rounded-lg border text-xs font-medium whitespace-nowrap transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                      active
                        ? 'border-[#1b4b36] bg-[#28664b] text-white dark:bg-[#36986d] dark:border-[#36986d] dark:text-[#0e1613]'
                        : 'border-[#cfd9d4] dark:border-[#293832] bg-[#ffffff] dark:bg-[#1e2c27] text-[#43534d] dark:text-[#c0cbc6]'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Expandable Unlimited Ban Manager */}
        {showBanManager && (
          <BanManager
            combatants={COMBATANTS}
            bannedIds={bannedIds}
            isDark={isDark}
            onToggleBan={handleToggleBan}
            onBanMany={handleBanMany}
            onClearBans={() => {
              setBannedIds([]);
              stageMatchup('Cleared all character bans.');
            }}
          />
        )}

        {/* Active Workspace View */}
        <AnimatePresence mode="wait">
          {activeTab === 'arena' && (
            <motion.div
              key="tab-arena"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col gap-7"
            >
              {availableCombatants.length === 0 ? (
                <div className="board-card rounded-2xl p-8 border border-[#cfd9d4] dark:border-[#293832] flex flex-col items-center text-center gap-3">
                  <ShieldBan className="w-8 h-8 text-[#a42c2d] dark:text-[#e05656]" aria-hidden="true" />
                  <h2 className="font-headline font-bold text-xl text-[#131b18] dark:text-[#f2efe9]">
                    All Fighters Are Currently Banned
                  </h2>
                  <p className="text-sm text-[#43534d] dark:text-[#c0cbc6] max-w-[52ch]">
                    Clear bans or unban at least one combatant to spin wheels, assemble squads, and
                    run duels.
                  </p>
                  <button
                    type="button"
                    onClick={() => setBannedIds([])}
                    className="min-h-[40px] px-4 py-2 rounded-lg bg-[#28664b] dark:bg-[#36986d] text-white dark:text-[#0e1613] text-xs font-semibold cursor-pointer"
                  >
                    Clear All Bans
                  </button>
                </div>
              ) : (
                <>
                  <section id="wheels" aria-label="Matchup Selection Stage">
                    {matchMode === '1v1' ? (
                      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_252px_minmax(0,1fr)] gap-5 items-stretch">
                        <FateWheel
                          side="A"
                          combatants={displayCombatants}
                          selectedFighter={shownFighterA}
                          stance={stanceA}
                          angle={angleA}
                          locked={lockA}
                          spinning={spinningA}
                          disabled={isBusy}
                          isDark={isDark}
                          onToggleLock={() => setLockA((v) => !v)}
                          onSpinSingle={() => handleSpinSingle('A')}
                          onManualSelect={(id) => handleManualSelect('A', id)}
                          onStanceChange={(s) => {
                            setStanceA(s);
                            stageMatchup(`Corner A stance changed to ${s}.`);
                          }}
                        />

                        <div className="board-card rounded-2xl overflow-hidden border border-[#cfd9d4] dark:border-[#293832] flex flex-col">
                          <div className="h-1 w-full bg-[#8c5e14] dark:bg-[#dfa53a]" />
                          <div className="p-5 flex-1 flex flex-col items-center justify-between gap-4 text-center">
                            <div className="flex items-center justify-between w-full text-xs font-semibold uppercase tracking-wider text-[#64756f] dark:text-[#8ea098]">
                              <span>Match Control</span>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={handleSwapCorners}
                                title="Swap Corner A and Corner B (Shortcut: X)"
                                className="p-1.5 rounded-lg hover:bg-[#eef2f0] dark:hover:bg-[#1e2c27] text-[#43534d] dark:text-[#c0cbc6] cursor-pointer disabled:opacity-45"
                                aria-label="Swap Corner A and Corner B"
                              >
                                <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </div>

                            <div className="relative flex items-center justify-center w-22 h-22">
                              <motion.div
                                animate={{ rotate: isBusy || isDuelRunning ? 360 : 0 }}
                                transition={{
                                  repeat: isBusy || isDuelRunning ? Infinity : 0,
                                  duration: 1.6,
                                  ease: 'linear',
                                }}
                                className="absolute inset-0 rounded-full border border-dashed border-[#b2c1ba] dark:border-[#394d45]"
                              />
                              <motion.div
                                animate={{ scale: isBusy || isDuelRunning ? [1, 1.07, 1] : 1 }}
                                transition={{ repeat: isBusy || isDuelRunning ? Infinity : 0, duration: 0.7 }}
                                className="w-15 h-15 rounded-full bg-[#faf3e4] dark:bg-[#dfa53a]/15 border border-[#dfca9e] dark:border-[#dfa53a]/40 flex items-center justify-center shadow-sm"
                              >
                                <span className="font-headline font-bold text-lg text-[#8c5e14] dark:text-[#dfa53a]">
                                  VS
                                </span>
                              </motion.div>
                            </div>

                            <div className="w-full flex flex-col gap-2">
                              <div className="flex items-center justify-between font-mono-label text-xs tabular-nums">
                                <span className="text-[#a42c2d] dark:text-[#e05656] font-semibold">
                                  {probA}%
                                </span>
                                <span className="font-sans text-[11px] text-[#64756f] dark:text-[#8ea098]">
                                  {isDuelRunning ? 'Arena Odds' : isDuelResolved ? 'Climax Odds' : 'Projected'}
                                </span>
                                <span className="text-[#1e5274] dark:text-[#5398db] font-semibold">
                                  {probB}%
                                </span>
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
                              {previewAnalysis.loreConnection && (
                                <div className="mt-1 pt-2 border-t border-[#cfd9d4] dark:border-[#293832] text-xs font-medium text-[#8c5e14] dark:text-[#dfa53a] leading-snug">
                                  {previewAnalysis.loreConnection.title}
                                </div>
                              )}
                            </div>

                            <div className="w-full flex flex-col gap-2">
                              <motion.button
                                type="button"
                                whileHover={{ scale: isBusy || isDuelRunning ? 1 : 1.02 }}
                                whileTap={{ scale: isBusy || isDuelRunning ? 1 : 0.98 }}
                                disabled={isBusy || isDuelRunning}
                                onClick={() => handleRunDuel()}
                                className={`w-full min-h-[44px] px-4 py-2 rounded-lg border text-xs font-semibold whitespace-nowrap inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-45 ${
                                  isDuelResolved
                                    ? 'border-[#b2c1ba] dark:border-[#394d45] bg-[#eef2f0] dark:bg-[#1e2c27] text-[#131b18] dark:text-[#f2efe9]'
                                    : 'border-[#1b4b36] bg-[#28664b] dark:bg-[#36986d] dark:border-[#36986d] text-white dark:text-[#0e1613]'
                                }`}
                              >
                                <Swords className="w-3.5 h-3.5" aria-hidden="true" />
                                {isDuelRunning
                                  ? 'Clashing…'
                                  : isDuelResolved
                                    ? 'Run Duel Again'
                                    : seriesFormat === 'single'
                                      ? 'Run Duel'
                                      : `Run ${seriesFormat.toUpperCase()}`}
                              </motion.button>

                              <motion.button
                                type="button"
                                whileHover={{ scale: isBusy ? 1 : 1.02 }}
                                whileTap={{ scale: isBusy ? 1 : 0.98 }}
                                disabled={isBusy}
                                onClick={handleSpinBoth}
                                className="w-full min-h-[40px] px-4 py-2 rounded-lg border border-[#cfd9d4] dark:border-[#293832] bg-[#ffffff] dark:bg-[#1e2c27] text-[#131b18] dark:text-[#f2efe9] text-xs font-semibold whitespace-nowrap inline-flex items-center justify-center gap-2 hover:bg-[#eef2f0] dark:hover:bg-[#253630] transition-colors cursor-pointer disabled:opacity-45"
                              >
                                <RefreshCw className={`w-3.5 h-3.5 ${isBusy ? 'animate-spin' : ''}`} aria-hidden="true" />
                                Spin Both
                              </motion.button>

                              <button
                                type="button"
                                onClick={() => switchTab('compare')}
                                className="pt-1 text-xs font-semibold text-[#28664b] dark:text-[#36986d] hover:underline inline-flex items-center justify-center gap-1 cursor-pointer"
                              >
                                Inspect Profiles &amp; Stats
                                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        </div>

                        <FateWheel
                          side="B"
                          combatants={displayCombatants}
                          selectedFighter={shownFighterB}
                          stance={stanceB}
                          angle={angleB}
                          locked={lockB}
                          spinning={spinningB}
                          disabled={isBusy}
                          isDark={isDark}
                          onToggleLock={() => setLockB((v) => !v)}
                          onSpinSingle={() => handleSpinSingle('B')}
                          onManualSelect={(id) => handleManualSelect('B', id)}
                          onStanceChange={(s) => {
                            setStanceB(s);
                            stageMatchup(`Corner B stance changed to ${s}.`);
                          }}
                        />
                      </div>
                    ) : (
                      <TeamDraftStage
                        mode={matchMode}
                        teamASize={teamASize}
                        teamBSize={teamBSize}
                        availableCombatants={displayCombatants}
                        teamA={mutators.balanced ? activeTeamA.map(balanceCombatant) : activeTeamA}
                        teamB={mutators.balanced ? activeTeamB.map(balanceCombatant) : activeTeamB}
                        locksA={locksA}
                        locksB={locksB}
                        stanceA={stanceA}
                        stanceB={stanceB}
                        previewAnalysis={previewAnalysis}
                        probA={probA}
                        isDuelRunning={isDuelRunning}
                        isDuelResolved={isDuelResolved}
                        isDark={isDark}
                        onChangeSlot={(side, idx, id) => {
                          const setter = side === 'A' ? setTeamAIds : setTeamBIds;
                          setter((prev) => prev.map((cur, i) => (i === idx ? id : cur)));
                          stageMatchup(`Updated ${side === 'A' ? 'Alpha' : 'Bravo'} slot ${idx + 1}.`);
                        }}
                        onToggleSlotLock={(side, idx) => {
                          const setter = side === 'A' ? setLocksA : setLocksB;
                          setter((prev) => prev.map((cur, i) => (i === idx ? !cur : cur)));
                        }}
                        onChangeTeamSize={(side, size) => {
                          const clamped = Math.max(1, Math.min(5, size));
                          if (side === 'A') setTeamASize(clamped);
                          else setTeamBSize(clamped);
                          stageMatchup(
                            `Squad ${side === 'A' ? 'Alpha' : 'Bravo'} set to ${clamped} fighter${clamped > 1 ? 's' : ''}.`
                          );
                        }}
                        onApplyMatchRatio={(sA, sB) => {
                          setTeamASize(Math.max(1, Math.min(5, sA)));
                          setTeamBSize(Math.max(1, Math.min(5, sB)));
                          stageMatchup(`Custom ratio set to ${sA}v${sB} — Press Run Duel.`);
                        }}
                        onRandomizeTeam={handleRandomizeTeam}
                        onRandomizeBoth={handleSpinBoth}
                        onSwapTeams={handleSwapCorners}
                        onStanceChange={(side, s) => {
                          if (side === 'A') setStanceA(s);
                          else setStanceB(s);
                          stageMatchup(`Squad ${side === 'A' ? 'Alpha' : 'Bravo'} stance set to ${s}.`);
                        }}
                        onRunDuel={() => handleRunDuel()}
                      />
                    )}
                  </section>

                  <BattleSimulation
                    matchMode={matchMode}
                    teamA={mutators.balanced ? activeTeamA.map(balanceCombatant) : activeTeamA}
                    teamB={mutators.balanced ? activeTeamB.map(balanceCombatant) : activeTeamB}
                    previewProbA={previewAnalysis.probA}
                    seriesFormat={seriesFormat}
                    seriesResult={seriesResult}
                    activeRoundIndex={activeRoundIndex}
                    simulationKey={simulationKey}
                    visiblePhases={visiblePhases}
                    isBusy={isBusy}
                    isDark={isDark}
                    onSelectRound={setActiveRoundIndex}
                    onRunDuel={() => handleRunDuel()}
                  />
                </>
              )}
            </motion.div>
          )}

          {activeTab === 'tournament' && (
            <motion.div
              key="tab-tournament"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            >
              <TournamentBracket
                combatants={COMBATANTS}
                bannedIds={bannedIds}
                forcedArenaName={forcedArenaName}
                mutators={mutators}
                isDark={isDark}
                onRecordMatch={recordSingleMatch}
                onLoadPairInArena={handleLoadPairInArena}
              />
            </motion.div>
          )}

          {activeTab === 'compare' && (
            <motion.div
              key="tab-compare"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col gap-6"
            >
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#28664b] dark:text-[#36986d]">
                    Side-by-Side Comparison ({ratioTag})
                  </span>
                  <h2 className="font-headline font-bold text-2xl sm:text-3xl text-[#131b18] dark:text-[#f2efe9]">
                    Fighter Folios, Pentagon Stats &amp; Simulation Lab
                  </h2>
                </div>

                <button
                  type="button"
                  disabled={isBusy || availableCombatants.length === 0}
                  onClick={() => handleRunDuel()}
                  className="min-h-[42px] px-5 py-2 rounded-lg border border-[#1b4b36] bg-[#28664b] dark:bg-[#36986d] dark:border-[#36986d] text-white dark:text-[#0e1613] text-xs font-semibold whitespace-nowrap inline-flex items-center gap-2 hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-45"
                >
                  <Swords className="w-3.5 h-3.5" aria-hidden="true" />
                  Run Duel in Arena
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
                <FighterDossier
                  side="A"
                  fighter={fighterA}
                  stance={stanceA}
                  mutators={mutators}
                  isFavorite={favorites.includes(fighterA.id)}
                  isDark={isDark}
                  onToggleFavorite={handleToggleFavorite}
                />
                <FighterDossier
                  side="B"
                  fighter={fighterB}
                  stance={stanceB}
                  mutators={mutators}
                  isFavorite={favorites.includes(fighterB.id)}
                  isDark={isDark}
                  onToggleFavorite={handleToggleFavorite}
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] gap-5 items-stretch">
                <div className="board-card rounded-2xl p-6 border border-[#cfd9d4] dark:border-[#293832] flex flex-col justify-between gap-4">
                  <div className="flex flex-col gap-0.5 pb-3 border-b border-[#cfd9d4] dark:border-[#293832]">
                    <span className="text-xs font-medium text-[#64756f] dark:text-[#8ea098]">
                      5-Axis Pentagon Overlay
                    </span>
                    <h3 className="font-headline font-bold text-lg text-[#131b18] dark:text-[#f2efe9]">
                      {compareFighterA.shortLabel} vs {compareFighterB.shortLabel}
                    </h3>
                  </div>
                  <div className="min-h-[260px] flex items-center justify-center">
                    <AttributeChart
                      fighterA={compareFighterA}
                      fighterB={compareFighterB}
                      isDark={isDark}
                    />
                  </div>
                </div>

                <div className="board-card rounded-2xl p-6 border border-[#cfd9d4] dark:border-[#293832] flex flex-col gap-4">
                  <div className="flex flex-col gap-0.5 pb-3 border-b border-[#cfd9d4] dark:border-[#293832]">
                    <span className="text-xs font-medium text-[#64756f] dark:text-[#8ea098]">
                      Tactical Breakdown
                    </span>
                    <h3 className="font-headline font-bold text-lg text-[#131b18] dark:text-[#f2efe9]">
                      Matchup Interactions &amp; Counters
                    </h3>
                  </div>

                  {previewAnalysis.loreConnection && (
                    <div className="p-4 rounded-xl bg-[#faf3e4] dark:bg-[#dfa53a]/10 border border-[#dfca9e] dark:border-[#dfa53a]/30">
                      <div className="text-xs font-semibold uppercase tracking-wider text-[#8c5e14] dark:text-[#dfa53a] mb-1">
                        {previewAnalysis.loreConnection.title}
                      </div>
                      <p className="text-sm text-[#131b18] dark:text-[#f2efe9] leading-relaxed">
                        {previewAnalysis.loreConnection.body}
                      </p>
                    </div>
                  )}

                  <div className="flex flex-col gap-3">
                    {previewAnalysis.interactions.map((inter) => (
                      <div
                        key={inter.title}
                        className="p-3.5 rounded-xl bg-[#eef2f0] dark:bg-[#1e2c27] border border-[#cfd9d4] dark:border-[#293832]"
                      >
                        <div className="text-xs font-semibold text-[#131b18] dark:text-[#f2efe9] mb-1">
                          {inter.title}
                        </div>
                        <p className="text-xs text-[#43534d] dark:text-[#c0cbc6] leading-relaxed">
                          {inter.body}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <MonteCarloLab
                matchMode={matchMode}
                teamA={activeTeamA}
                teamB={activeTeamB}
                stanceA={stanceA}
                stanceB={stanceB}
                forcedArenaName={forcedArenaName}
                mutators={mutators}
              />
            </motion.div>
          )}

          {activeTab === 'standings' && (
            <motion.div
              key="tab-standings"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            >
              <TelemetryPanel
                combatants={COMBATANTS}
                history={history}
                records={records}
                onLoadRivalry={handleLoadPairInArena}
                onExportCsv={handleExportCsv}
                onResetHistory={handleResetHistory}
              />
            </motion.div>
          )}

          {activeTab === 'roster' && (
            <motion.div
              key="tab-roster"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            >
              <RosterArchive
                combatants={COMBATANTS}
                unprofiled={UNPROFILED_ROSTER}
                fighterAId={fighterA.id}
                fighterBId={fighterB.id}
                bannedIds={bannedIds}
                favorites={favorites}
                filterCategory={filterCategory}
                isDark={isDark}
                onFilterChange={setFilterCategory}
                onToggleFavorite={handleToggleFavorite}
                onToggleBan={handleToggleBan}
                onInspectFighter={(id) => setInspectedFighterId(id)}
                onAssignCorner={handleAssignFromRoster}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {inspectedFighterId && (
        <AbilityInspector
          initialFighterId={inspectedFighterId}
          bannedIds={bannedIds}
          isDark={isDark}
          onClose={() => setInspectedFighterId(null)}
          onAssignCorner={handleAssignFromRoster}
        />
      )}

      <footer className="max-w-[1280px] mx-auto px-4 sm:px-6 pb-10 pt-4 border-t border-[#cfd9d4] dark:border-[#293832] flex flex-wrap items-center justify-between gap-4 text-xs text-[#64756f] dark:text-[#8ea098]">
        <span>
          Warvel Arena · {COMBATANTS.length} Profiled Combatants &amp; {UNPROFILED_ROSTER.length}{' '}
          Visual Roster Archives
        </span>
        <span>
          Supports 1v1, 2v2, 4v4, Custom (1v5, 2v3, 4v2), Roster Kit Viewer, Ultimate Cutscenes &amp; Animated Fight Theater
        </span>
      </footer>
    </MotionConfig>
  );
}
