import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Flame, Infinity as InfinityIcon, Pause, Play, RotateCcw, Shield, Sparkles, Target, Zap } from 'lucide-react';
import {
  COMBATANTS,
  ROLE_META,
  createTrainingDummy,
  getCombatantForMode,
  type DummyProfilePreset,
} from '../data/warvelData';
import { simulateDummyTest } from '../engine/matchupEngine';
import type {
  ArenaSettings,
  BalanceMode,
  BattleSimulationResult,
  CombatStance,
  FightKeyframeEvent,
} from '../types/warvel';
import { AnimatedFightStage } from './AnimatedFightStage';
import { FighterSigil } from './FighterSigil';

interface TrainingDummyLabProps {
  selectedFighterId: string;
  balanceMode: BalanceMode;
  isDark: boolean;
  settings: ArenaSettings;
  onSelectFighter: (id: string) => void;
  onChangeBalanceMode: (mode: BalanceMode) => void;
  onToggleCutscenes: () => void;
}

interface CumulativeStats {
  totalDamage: number;
  peakHit: number;
  hitsLogged: number;
  ultTriggers: number;
  blefiareCount: number;
  rngLogs: string[];
}

const PRESET_OPTIONS: Array<{
  id: DummyProfilePreset;
  label: string;
  desc: string;
}> = [
  {
    id: 'standard',
    label: 'Standard Target',
    desc: '60 Def · Balanced practice post',
  },
  {
    id: 'armored',
    label: 'Heavy Tank Dummy',
    desc: '92 Def · Tests armor bypass & shred',
  },
  {
    id: 'thermal',
    label: 'Infernal Flame Target',
    desc: 'Emits ambient heat for Fifiare & Coldsnap tests',
  },
];

const STANCE_OPTIONS: Array<{ id: CombatStance; label: string }> = [
  { id: 'balanced', label: 'Balanced' },
  { id: 'aggressive', label: 'Aggressive' },
  { id: 'fortified', label: 'Fortified' },
  { id: 'tactical', label: 'Tactical' },
];

export function TrainingDummyLab({
  selectedFighterId,
  balanceMode,
  isDark,
  settings,
  onSelectFighter,
  onChangeBalanceMode,
  onToggleCutscenes,
}: TrainingDummyLabProps) {
  const [stance, setStance] = useState<CombatStance>('balanced');
  const [preset, setPreset] = useState<DummyProfilePreset>('standard');
  const [mirrorTargetId, setMirrorTargetId] = useState<string>('fifiare');
  const [isEndlessLoop, setIsEndlessLoop] = useState<boolean>(true);
  const [lastModeLabel, setLastModeLabel] = useState<string>('Endless Auto-Assault');
  const [simKey, setSimKey] = useState<number>(1);
  const [simulation, setSimulation] = useState<BattleSimulationResult | null>(null);
  const [liveEvents, setLiveEvents] = useState<FightKeyframeEvent[]>([]);
  const [cumulative, setCumulative] = useState<CumulativeStats>({
    totalDamage: 0,
    peakHit: 0,
    hitsLogged: 0,
    ultTriggers: 0,
    blefiareCount: 0,
    rngLogs: [],
  });

  const ultChargeRef = useRef<number>(0);
  const basicComboRef = useRef<number>(0);

  const rawFighter = useMemo(
    () => COMBATANTS.find((c) => c.id === selectedFighterId) || COMBATANTS[0],
    [selectedFighterId]
  );

  const activeFighter = useMemo(
    () => getCombatantForMode(rawFighter, balanceMode),
    [rawFighter, balanceMode]
  );

  const mirrorCandidates = useMemo(
    () => COMBATANTS.filter((c) => c.id !== 'morphing'),
    []
  );

  const mirrorReference = useMemo(
    () => mirrorCandidates.find((c) => c.id === mirrorTargetId) || mirrorCandidates[0] || null,
    [mirrorCandidates, mirrorTargetId]
  );

  const dummyCombatant = useMemo(() => createTrainingDummy(preset), [preset]);
  const dummyTeamA = useMemo(() => [activeFighter], [activeFighter]);
  const dummyTeamB = useMemo(() => [dummyCombatant], [dummyCombatant]);

  const startFreshAssault = useCallback(
    (forcedSlot: 'auto' | 'attack' | 'charged' | 'ultimate', resetStats: boolean, endless: boolean) => {
      if (resetStats) {
        ultChargeRef.current = 0;
        basicComboRef.current = 0;
      }

      const res = simulateDummyTest(rawFighter, {
        stance,
        balanceMode,
        preset,
        forcedSlot,
        mirrorReference: rawFighter.id === 'morphing' ? mirrorReference : null,
        startUltCharge: forcedSlot === 'auto' ? ultChargeRef.current : 0,
        startBasicCombo: forcedSlot === 'auto' ? basicComboRef.current : 0,
        turnCount: forcedSlot === 'auto' ? 12 : 1,
      });

      if (forcedSlot === 'auto') {
        ultChargeRef.current = res.endUltCharge;
        basicComboRef.current = res.endBasicCombo;
      }

      const label =
        forcedSlot === 'auto'
          ? endless
            ? 'Endless Auto-Assault'
            : 'Full Kit Combo (12 Moves)'
          : forcedSlot === 'attack'
            ? `Basic: ${activeFighter.kit[1]?.name || 'Attack'}`
            : forcedSlot === 'charged'
              ? `Charged: ${activeFighter.kit[2]?.name || 'Charged'}`
              : `Ultimate: ${activeFighter.kit[3]?.name || 'Ultimate'}`;

      setIsEndlessLoop(endless);
      setLastModeLabel(label);
      setSimulation(res.simulation);
      setSimKey((k) => k + 1);

      if (resetStats) {
        setLiveEvents([]);
        setCumulative({
          totalDamage: 0,
          peakHit: 0,
          hitsLogged: 0,
          ultTriggers: 0,
          blefiareCount: 0,
          rngLogs: [],
        });
      }
    },
    [
      activeFighter.kit,
      balanceMode,
      mirrorReference,
      preset,
      rawFighter,
      stance,
    ]
  );

  // Initialize continuous assault whenever fighter, ruleset, stance, preset, or mirror target changes
  useEffect(() => {
    ultChargeRef.current = 0;
    basicComboRef.current = 0;
    const res = simulateDummyTest(rawFighter, {
      stance,
      balanceMode,
      preset,
      forcedSlot: 'auto',
      mirrorReference: rawFighter.id === 'morphing' ? mirrorReference : null,
      startUltCharge: 0,
      startBasicCombo: 0,
      turnCount: 12,
    });
    ultChargeRef.current = res.endUltCharge;
    basicComboRef.current = res.endBasicCombo;
    setIsEndlessLoop(true);
    setLastModeLabel('Endless Auto-Assault');
    setSimulation(res.simulation);
    setSimKey((k) => k + 1);
    setLiveEvents([]);
    setCumulative({
      totalDamage: 0,
      peakHit: 0,
      hitsLogged: 0,
      ultTriggers: 0,
      blefiareCount: 0,
      rngLogs: [],
    });
  }, [rawFighter, balanceMode, preset, stance, mirrorReference]);

  // Append next wave seamlessly whenever Endless Assault reaches the end of the queued wave
  const handleRequestNextWave = useCallback(() => {
    const res = simulateDummyTest(rawFighter, {
      stance,
      balanceMode,
      preset,
      forcedSlot: 'auto',
      mirrorReference: rawFighter.id === 'morphing' ? mirrorReference : null,
      startUltCharge: ultChargeRef.current,
      startBasicCombo: basicComboRef.current,
      turnCount: 12,
    });
    ultChargeRef.current = res.endUltCharge;
    basicComboRef.current = res.endBasicCombo;
    return res.simulation.events;
  }, [balanceMode, mirrorReference, preset, rawFighter, stance]);

  // Update telemetry & hit log in real time as each strike lands on the Training Dummy
  const handleEventLanded = useCallback((ev: FightKeyframeEvent) => {
    const dmg = ev.damageVal ?? ev.damagePct;
    setCumulative((prev) => ({
      totalDamage: prev.totalDamage + dmg,
      peakHit: Math.max(prev.peakHit, dmg),
      hitsLogged: prev.hitsLogged + 1,
      ultTriggers: prev.ultTriggers + (ev.isUltimate ? 1 : 0),
      blefiareCount: prev.blefiareCount + (ev.isBlefiare ? 1 : 0),
      rngLogs: ev.rngOutcome ? [...prev.rngLogs, ev.rngOutcome].slice(-8) : prev.rngLogs,
    }));
    setLiveEvents((prev) => [ev, ...prev].slice(0, 24));
  }, []);

  const roleInfo = ROLE_META[activeFighter.role];
  const avgDamage =
    cumulative.hitsLogged > 0 ? Math.round(cumulative.totalDamage / cumulative.hitsLogged) : 0;

  return (
    <div className="flex flex-col gap-6">
      {/* Header & Controls Card */}
      <section
        aria-label="Training Dummy Sandbox Configuration"
        className="board-card rounded-2xl p-5 sm:p-6 border border-[#cfd9d4] dark:border-[#293832] flex flex-col gap-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#cfd9d4] dark:border-[#293832]">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#28664b] dark:text-[#36986d]">
              Dedicated Practice Arena · Endless Combat Target
            </span>
            <h2 className="font-headline font-bold text-2xl sm:text-3xl text-[#131b18] dark:text-[#f2efe9]">
              Training Dummy Sandbox
            </h2>
            <p className="text-xs sm:text-sm text-[#43534d] dark:text-[#c0cbc6] max-w-2xl">
              Your selected fighter attacks the Dummy indefinitely using full basic, charged, and Ultimate loops. The Dummy never attacks, never dies, and stays excluded from the Spin Wheel and Tournament.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Quick Lore vs Balanced switch inside Sandbox */}
            <div
              className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#eef2f0] dark:bg-[#16221e] border border-[#cfd9d4] dark:border-[#293832]"
              role="group"
              aria-label="Dummy sandbox ruleset"
            >
              {(
                [
                  { id: 'lore' as BalanceMode, label: 'Lore Canon' },
                  { id: 'balanced' as BalanceMode, label: 'Balanced Fight' },
                ]
              ).map((bm) => {
                const active = balanceMode === bm.id;
                return (
                  <button
                    key={bm.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChangeBalanceMode(bm.id)}
                    className={`min-h-[30px] px-2.5 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                      active
                        ? bm.id === 'balanced'
                          ? 'bg-[#8c5e14] text-white dark:bg-[#dfa53a] dark:text-[#0e1613]'
                          : 'bg-[#28664b] text-white dark:bg-[#36986d] dark:text-[#0e1613]'
                        : 'text-[#43534d] dark:text-[#c0cbc6] hover:text-[#131b18] dark:hover:text-white'
                    }`}
                  >
                    {bm.label}
                  </button>
                );
              })}
            </div>

            <span className="px-3 py-1.5 rounded-lg border border-[#b9d6c8] bg-[#ecf4f0] text-[#1b4b36] dark:border-[#36986d]/40 dark:bg-[#36986d]/15 dark:text-[#56b88e] text-xs font-semibold inline-flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5" aria-hidden="true" />
              ∞ Unbreakable · 0 Retaliation
            </span>
          </div>
        </div>

        {/* Character Selector Strip */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#131b18] dark:text-[#f2efe9]">
              1. Pick Character to Test ({COMBATANTS.length} Fighters)
            </span>
            <span className="text-xs text-[#64756f] dark:text-[#8ea098]">
              Active Ruleset:{' '}
              <strong className="text-[#131b18] dark:text-[#f2efe9]">
                {balanceMode === 'balanced' ? 'Balanced Fight' : 'Lore Canon'}
              </strong>
            </span>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-8 gap-2">
            {COMBATANTS.map((c) => {
              const active = c.id === activeFighter.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSelectFighter(c.id)}
                  aria-pressed={active}
                  className={`px-2.5 py-2 rounded-xl border text-left transition-all flex items-center gap-2 cursor-pointer ${
                    active
                      ? 'border-[#28664b] bg-[#ecf4f0] dark:border-[#36986d] dark:bg-[#36986d]/20 shadow-sm'
                      : 'border-[#cfd9d4] dark:border-[#293832] bg-[#ffffff] dark:bg-[#1e2c27] hover:border-[#28664b]/50 dark:hover:border-[#36986d]/50'
                  }`}
                >
                  <div className="w-7 h-7 rounded-lg bg-[#eef2f0] dark:bg-[#16221e] flex items-center justify-center shrink-0">
                    <FighterSigil
                      sigil={c.sigil}
                      color={active ? (isDark ? '#56b88e' : '#28664b') : isDark ? '#c0cbc6' : '#43534d'}
                      size={16}
                    />
                  </div>
                  <div className="min-w-0 flex flex-col">
                    <span className="text-xs font-bold text-[#131b18] dark:text-[#f2efe9] truncate">
                      {c.shortLabel}
                    </span>
                    <span className="text-[10px] text-[#64756f] dark:text-[#8ea098] truncate">
                      {ROLE_META[c.role].label}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Preset, Stance, & Optional Morphing Target */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="dummy-preset-select"
              className="text-xs font-semibold text-[#131b18] dark:text-[#f2efe9]"
            >
              2. Dummy Armor &amp; Heat Preset
            </label>
            <select
              id="dummy-preset-select"
              value={preset}
              onChange={(e) => setPreset(e.target.value as DummyProfilePreset)}
              className="min-h-[38px] px-3 rounded-lg bg-[#ffffff] dark:bg-[#1e2c27] border border-[#cfd9d4] dark:border-[#293832] text-xs font-medium text-[#131b18] dark:text-[#f2efe9] cursor-pointer"
            >
              {PRESET_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label} — {opt.desc}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-[#131b18] dark:text-[#f2efe9]">
              3. Fighter Stance
            </span>
            <div
              className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#eef2f0] dark:bg-[#16221e] border border-[#cfd9d4] dark:border-[#293832]"
              role="group"
              aria-label="Test fighter stance"
            >
              {STANCE_OPTIONS.map((opt) => {
                const active = stance === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setStance(opt.id)}
                    className={`flex-1 min-h-[30px] px-2.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#28664b] text-white dark:bg-[#36986d] dark:text-[#0e1613]'
                        : 'text-[#43534d] dark:text-[#c0cbc6] hover:text-[#131b18] dark:hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {rawFighter.id === 'morphing' ? (
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="morphing-mirror-select"
                className="text-xs font-semibold text-[#7a1e1f] dark:text-[#f28585]"
              >
                Morphing Copy Target (Signature Test)
              </label>
              <select
                id="morphing-mirror-select"
                value={mirrorTargetId}
                onChange={(e) => setMirrorTargetId(e.target.value)}
                className="min-h-[38px] px-3 rounded-lg bg-[#ffffff] dark:bg-[#1e2c27] border border-[#28664b] dark:border-[#36986d] text-xs font-semibold text-[#131b18] dark:text-[#f2efe9] cursor-pointer"
              >
                {mirrorCandidates.map((m) => (
                  <option key={m.id} value={m.id}>
                    Copy {m.name} ({ROLE_META[m.role].label})
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-[#eef2f0] dark:bg-[#16221e] border border-[#cfd9d4] dark:border-[#293832] flex items-center justify-between gap-3">
              <div className="flex flex-col gap-0.5 min-w-0">
                <span className="text-xs font-bold text-[#131b18] dark:text-[#f2efe9] truncate">
                  {activeFighter.name}
                </span>
                <span className="text-[11px] text-[#64756f] dark:text-[#8ea098] truncate">
                  {roleInfo.label} · {activeFighter.maxHp} HP · Charged Every {activeFighter.chargedEvery} Hits
                </span>
              </div>
              <span className={`px-2 py-0.5 rounded-md border text-[10px] font-bold shrink-0 ${roleInfo.badgeCls}`}>
                {roleInfo.label}
              </span>
            </div>
          )}
        </div>

        {/* Interactive Test Action Bar */}
        <div className="pt-3 border-t border-[#cfd9d4] dark:border-[#293832] flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={isEndlessLoop}
              onClick={() => {
                if (isEndlessLoop) {
                  setIsEndlessLoop(false);
                  setLastModeLabel('Finishing Current Wave');
                } else {
                  startFreshAssault('auto', false, true);
                }
              }}
              className={`min-h-[40px] px-4 py-2 rounded-lg border text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                isEndlessLoop
                  ? 'border-[#1b4b36] bg-[#28664b] dark:bg-[#36986d] dark:border-[#36986d] text-white dark:text-[#0e1613]'
                  : 'border-[#cfd9d4] dark:border-[#293832] bg-[#ffffff] dark:bg-[#1e2c27] text-[#131b18] dark:text-[#f2efe9] hover:border-[#28664b]'
              }`}
            >
              {isEndlessLoop ? (
                <>
                  <InfinityIcon className="w-3.5 h-3.5" aria-hidden="true" />
                  Endless Assault: Active
                  <Pause className="w-3 h-3 opacity-80" aria-hidden="true" />
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  Resume Endless Assault
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => startFreshAssault('attack', false, false)}
              className="min-h-[40px] px-3.5 py-2 rounded-lg border border-[#cfd9d4] dark:border-[#293832] bg-[#ffffff] dark:bg-[#1e2c27] text-xs font-semibold text-[#131b18] dark:text-[#f2efe9] inline-flex items-center gap-1.5 hover:border-[#28664b] dark:hover:border-[#36986d] transition-colors cursor-pointer"
            >
              <Target className="w-3.5 h-3.5" aria-hidden="true" />
              Basic Attack
            </button>
            <button
              type="button"
              onClick={() => startFreshAssault('charged', false, false)}
              className="min-h-[40px] px-3.5 py-2 rounded-lg border border-[#dfca9e] dark:border-[#dfa53a]/45 bg-[#faf3e4] dark:bg-[#dfa53a]/15 text-xs font-semibold text-[#8c5e14] dark:text-[#dfa53a] inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5" aria-hidden="true" />
              Charged Move
            </button>
            <button
              type="button"
              onClick={() => startFreshAssault('ultimate', false, false)}
              className="min-h-[40px] px-4 py-2 rounded-lg border border-[#7a1e1f] bg-[#a42c2d] text-white dark:bg-[#e05656] dark:border-[#e05656] dark:text-[#0e1613] text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              Unleash Ultimate
            </button>
          </div>

          <button
            type="button"
            onClick={() => startFreshAssault('auto', true, true)}
            className="min-h-[40px] px-3.5 py-2 rounded-lg border border-[#cfd9d4] dark:border-[#293832] bg-[#eef2f0] dark:bg-[#16221e] text-xs font-semibold text-[#43534d] dark:text-[#c0cbc6] inline-flex items-center gap-1.5 hover:text-[#131b18] dark:hover:text-white transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset &amp; Restart Endless
          </button>
        </div>
      </section>

      {/* Live Sandbox Canvas */}
      <AnimatedFightStage
        teamA={dummyTeamA}
        teamB={dummyTeamB}
        simulation={simulation}
        visiblePhases={4}
        simulationKey={simKey}
        isDark={isDark}
        cutscenesEnabled={settings.cutscenesEnabled}
        screenShakeEnabled={settings.screenShakeEnabled}
        showFloatingDamage={settings.showFloatingDamage}
        combatSfxEnabled={settings.combatSfxEnabled}
        soundEnabled={settings.soundEnabled}
        soundVolume={settings.soundVolume}
        defaultSpeed={settings.defaultSpeed}
        stageBackdrop={settings.stageBackdrop}
        dummyMode
        continuousLoop={isEndlessLoop}
        onRequestNextWave={handleRequestNextWave}
        onEventLanded={handleEventLanded}
        onToggleCutscenes={onToggleCutscenes}
      />

      {/* Cumulative Telemetry Bar */}
      <section
        aria-label="Training Dummy Cumulative Damage Telemetry"
        className="grid grid-cols-2 sm:grid-cols-4 gap-3.5"
      >
        <div className="board-card rounded-2xl p-4 border border-[#cfd9d4] dark:border-[#293832] flex flex-col gap-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64756f] dark:text-[#8ea098]">
            Cumulative Damage
          </span>
          <span className="font-headline font-bold text-2xl text-[#131b18] dark:text-[#f2efe9] tabular-nums">
            {cumulative.totalDamage.toLocaleString()}
          </span>
          <span className="text-[11px] text-[#43534d] dark:text-[#c0cbc6] tabular-nums">
            {cumulative.hitsLogged} live landed strikes
          </span>
        </div>

        <div className="board-card rounded-2xl p-4 border border-[#cfd9d4] dark:border-[#293832] flex flex-col gap-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64756f] dark:text-[#8ea098]">
            Peak Single Hit
          </span>
          <span className="font-headline font-bold text-2xl text-[#a42c2d] dark:text-[#e05656] tabular-nums">
            {cumulative.peakHit.toLocaleString()}
          </span>
          <span className="text-[11px] text-[#43534d] dark:text-[#c0cbc6] truncate">
            {lastModeLabel}
          </span>
        </div>

        <div className="board-card rounded-2xl p-4 border border-[#cfd9d4] dark:border-[#293832] flex flex-col gap-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64756f] dark:text-[#8ea098]">
            Avg Damage / Hit
          </span>
          <span className="font-headline font-bold text-2xl text-[#28664b] dark:text-[#36986d] tabular-nums">
            {avgDamage.toLocaleString()}
          </span>
          <span className="text-[11px] text-[#43534d] dark:text-[#c0cbc6]">
            vs {dummyCombatant.stats.defense} Dummy Armor
          </span>
        </div>

        <div className="board-card rounded-2xl p-4 border border-[#cfd9d4] dark:border-[#293832] flex flex-col gap-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64756f] dark:text-[#8ea098]">
            Ultimates &amp; Procs
          </span>
          <span className="font-headline font-bold text-2xl text-[#1e5274] dark:text-[#5398db] tabular-nums">
            {cumulative.ultTriggers}
          </span>
          <span className="text-[11px] text-[#43534d] dark:text-[#c0cbc6] inline-flex items-center gap-1">
            {cumulative.blefiareCount > 0 && (
              <>
                <Flame className="w-3 h-3 text-[#38bdf8]" aria-hidden="true" />
                {cumulative.blefiareCount} Blefiare
              </>
            )}
            {cumulative.blefiareCount === 0 && cumulative.rngLogs.length > 0 && (
              <span>{cumulative.rngLogs.length} Watch/Coin RNG rolls</span>
            )}
            {cumulative.blefiareCount === 0 && cumulative.rngLogs.length === 0 && (
              <span>Dummy status: 100% Intact</span>
            )}
          </span>
        </div>
      </section>

      {/* Kit Slots & Live Hit-by-Hit Telemetry Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] gap-5 items-start">
        <section
          aria-label="Active Fighter Kit Test Triggers"
          className="board-card rounded-2xl p-5 border border-[#cfd9d4] dark:border-[#293832] flex flex-col gap-3.5"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#cfd9d4] dark:border-[#293832]">
            <div className="flex flex-col">
              <span className="text-xs font-medium text-[#64756f] dark:text-[#8ea098]">
                Kit Ability Reference
              </span>
              <h3 className="font-headline font-bold text-lg text-[#131b18] dark:text-[#f2efe9]">
                {activeFighter.name} Abilities
              </h3>
            </div>
            <span className="text-xs font-semibold text-[#28664b] dark:text-[#36986d]">
              {balanceMode === 'balanced' ? 'Balanced Kit' : 'Lore Kit'}
            </span>
          </div>

          <div className="flex flex-col gap-2.5">
            {activeFighter.kit.map((skill) => {
              const slotTone =
                skill.slot === 'ultimate'
                  ? 'text-[#a42c2d] dark:text-[#f28585]'
                  : skill.slot === 'charged'
                    ? 'text-[#8c5e14] dark:text-[#dfa53a]'
                    : skill.slot === 'passive'
                      ? 'text-[#28664b] dark:text-[#56b88e]'
                      : 'text-[#1e5274] dark:text-[#85bbf0]';

              return (
                <div
                  key={skill.id}
                  className="p-3.5 rounded-xl bg-[#eef2f0] dark:bg-[#1e2c27] border border-[#cfd9d4] dark:border-[#293832] flex flex-col gap-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-col">
                      <span className={`font-mono-label text-[10px] font-bold uppercase ${slotTone}`}>
                        {skill.slot === 'charged'
                          ? `CHARGED · ${activeFighter.chargedEvery} HITS`
                          : skill.slot.toUpperCase()}
                      </span>
                      <span className="text-sm font-bold text-[#131b18] dark:text-[#f2efe9]">
                        {skill.name}
                      </span>
                    </div>
                    {skill.slot !== 'passive' && (
                      <button
                        type="button"
                        onClick={() =>
                          startFreshAssault(skill.slot as 'attack' | 'charged' | 'ultimate', false, false)
                        }
                        className="px-2.5 py-1 rounded-md border border-[#cfd9d4] dark:border-[#293832] bg-[#ffffff] dark:bg-[#16221e] text-[11px] font-semibold text-[#131b18] dark:text-[#f2efe9] hover:border-[#28664b] dark:hover:border-[#36986d] cursor-pointer shrink-0"
                      >
                        Test Move
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-[#43534d] dark:text-[#c0cbc6] leading-relaxed">
                    {skill.summary}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Live Event Log */}
        <section
          aria-label="Latest Dummy Impact Breakdown"
          className="board-card rounded-2xl p-5 border border-[#cfd9d4] dark:border-[#293832] flex flex-col gap-3.5"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#cfd9d4] dark:border-[#293832]">
            <div className="flex flex-col">
              <span className="text-xs font-medium text-[#64756f] dark:text-[#8ea098]">
                Live Impact Stream · {lastModeLabel}
              </span>
              <h3 className="font-headline font-bold text-lg text-[#131b18] dark:text-[#f2efe9]">
                Hit &amp; Ability Breakdown
              </h3>
            </div>
            <span className="text-xs font-semibold text-[#28664b] dark:text-[#36986d] tabular-nums">
              {cumulative.hitsLogged} landed
            </span>
          </div>

          <div className="flex flex-col gap-2 max-h-[540px] overflow-y-auto pr-1">
            {liveEvents.length === 0 ? (
              <div className="p-4 rounded-xl bg-[#eef2f0] dark:bg-[#1e2c27] border border-[#cfd9d4] dark:border-[#293832] text-xs text-[#64756f] dark:text-[#8ea098]">
                Striking Dummy… hits appear here in real time as attacks land.
              </div>
            ) : (
              liveEvents.map((ev, idx) => (
                <div
                  key={`${ev.abilityId}-${cumulative.hitsLogged - idx}`}
                  className="p-3 rounded-xl bg-[#eef2f0] dark:bg-[#1e2c27] border border-[#cfd9d4] dark:border-[#293832] flex items-start justify-between gap-3"
                >
                  <div className="flex flex-col gap-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-[#131b18] dark:text-[#f2efe9]">
                        #{cumulative.hitsLogged - idx} · {ev.moveLabel}
                      </span>
                      {ev.statusTag && (
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                            ev.isBlefiare
                              ? 'bg-[#e0f2fe] text-[#0369a1] dark:bg-[#38bdf8]/20 dark:text-[#38bdf8]'
                              : ev.isUltimate
                                ? 'bg-[#fbf0f0] text-[#7a1e1f] dark:bg-[#e05656]/20 dark:text-[#f28585]'
                                : 'bg-[#ffffff] text-[#28664b] dark:bg-[#16221e] dark:text-[#56b88e]'
                          }`}
                        >
                          {ev.statusTag}
                        </span>
                      )}
                    </div>
                    {ev.loreReaction && (
                      <p className="text-xs text-[#43534d] dark:text-[#c0cbc6] leading-relaxed">
                        {ev.loreReaction}
                      </p>
                    )}
                    {ev.rngOutcome && (
                      <span className="text-[11px] font-medium text-[#8c5e14] dark:text-[#dfa53a]">
                        RNG Outcome: {ev.rngOutcome}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col items-end shrink-0 tabular-nums">
                    <span className="text-sm font-bold text-[#a42c2d] dark:text-[#e05656]">
                      -{ev.damageVal ?? ev.damagePct} DMG
                    </span>
                    <span className="text-[10px] text-[#64756f] dark:text-[#8ea098]">
                      Ult {ev.ultChargeAfter}%
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
