import { useEffect, useRef, useState } from 'react';
import { Clapperboard, Pause, Play, RotateCcw } from 'lucide-react';
import { ROLE_META } from '../data/warvelData';
import { playCutsceneSfx, playStrikeSfx } from '../engine/matchupEngine';
import type {
  BattleSimulationResult,
  Combatant,
  FightKeyframeEvent,
  SigilType,
  StageBackdrop,
  StageSpeed,
} from '../types/warvel';
import { FighterSigil } from './FighterSigil';

interface AnimatedFightStageProps {
  teamA: Combatant[];
  teamB: Combatant[];
  simulation: BattleSimulationResult | null;
  visiblePhases: number;
  simulationKey: number;
  isDark: boolean;
  cutscenesEnabled: boolean;
  screenShakeEnabled: boolean;
  showFloatingDamage: boolean;
  combatSfxEnabled: boolean;
  soundEnabled: boolean;
  soundVolume: number;
  defaultSpeed: StageSpeed;
  stageBackdrop: StageBackdrop;
  dummyMode?: boolean;
  continuousLoop?: boolean;
  onRequestNextWave?: () => FightKeyframeEvent[];
  onEventLanded?: (ev: FightKeyframeEvent) => void;
  onToggleCutscenes: () => void;
}

interface UltimateCutsceneState {
  attacker: Combatant;
  abilityName: string;
  line: string;
  side: 'A' | 'B';
  aura: string;
}

interface FighterRig {
  side: 'A' | 'B';
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  displayHp: number;
  burnHp: number;
  hpVal: number;
  maxHp: number;
  flash: number;
  scale: number;
  tilt: number;
  spinAngle: number;
  spinVel: number;
  hoverOffset: number;
  alpha: number;
  dashTimer: number;
  dashTargetX: number;
  dashTargetY: number;
  trail: Array<{ x: number; y: number; alpha: number; tilt: number }>;
  orbitPhase: number;
  isBlended: boolean;
  hideSeekTimer: number;
  glitchTimer: number;
  isGiant: boolean;
  isBanished: boolean;
  shieldTimer: number;
  repairArmsTimer: number;
  smokeAuraTimer: number;
  blefiareTimer: number;
  dodgeAfterimageTimer: number;
  mimicSigil?: SigilType;
  mimicColor?: string;
  mimicTimer: number;
  statusTag?: string;
  statusTimer: number;
  ultCharge: number;
  basicStack: number;
  chargedEvery: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  decay: number;
  color: string;
  size: number;
  glow?: boolean;
  gravity?: number;
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  color: string;
  lineWidth: number;
  ellipseRatio?: number;
}

interface SlashArc {
  x: number;
  y: number;
  angle: number;
  length: number;
  life: number;
  color: string;
  width: number;
  iaidoLine?: boolean;
}

interface BeamEffect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  life: number;
  color: string;
  coreColor: string;
  width: number;
  jagged?: boolean;
  whipMode?: 'shock' | 'fire' | 'cold';
}

interface ScanCone {
  x: number;
  y: number;
  dir: number;
  life: number;
  color: string;
  radius: number;
}

interface HoloMine {
  x: number;
  y: number;
  life: number;
  color: string;
  size: number;
}

interface SigilVfx {
  type:
    | 'chess_pillar'
    | 'toxic_pool'
    | 'smoke_cloud'
    | 'banish_pillar'
    | 'rift_shard'
    | 'decoy'
    | 'loop_ring'
    | 'gravity_well'
    | 'heal_aura'
    | 'watch_dial'
    | 'pocket_portal'
    | 'pentagram_hell'
    | 'solar_aura'
    | 'thermal_halo'
    | 'speaker_ring'
    | 'weapon_slash';
  x: number;
  y: number;
  life: number;
  color: string;
  size: number;
  sigil?: SigilType;
  label?: string;
  dir?: number;
}

interface Projectile {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  progress: number;
  speed: number;
  arcHeight: number;
  color: string;
  kind: 'meteor' | 'coin' | 'bullet' | 'orb' | 'sword' | 'dagger';
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  isCrit: boolean;
  isFinisher?: boolean;
}

interface GroundCrater {
  x: number;
  y: number;
  radius: number;
  alpha: number;
  color: string;
}

const ATTACKER_SELF_TAGS = new Set([
  'BLEND',
  'HIDE & SEEK',
  'SPOTTED',
  'UNTOUCHABLE',
  'PALM HEAL',
  'POWER-UP',
  'WATCH REGEN',
  'WATCH SHIELD',
  'PAIN RESIST',
  'INVISIBLE',
  'CURSE CURE',
  'RNG ROLL',
  'RNG WEAPON',
  'ONE-HIT WEAPON',
  'FORCE FIELD',
  'BASTION +35',
  'REPAIR SUIT',
  'REGEN + ADAPT',
  'NANO-PATCH',
  'BIO-REGEN',
  'SMOKE VEIL',
  'SMOKE SWORDS',
  'FINAL SLASH',
  'FLIGHT',
  '100K FLARE',
  'FLAME FLIGHT',
  'BLEFIARE',
  'MIMIC',
  'EXPOSED',
  'IMPERSONATE',
  'COPIED FORM',
  'COPIED SKILL',
  'PERFECT MIRROR',
  'COIN FLIP',
  'HELLFIRE',
  'SOUL WARP',
  'HELL TROOPS',
  'DETONATION',
  'HEAT VISION',
  'ARMORED ROLL',
  'BAG LUBEG',
  'MYSTICAL GUNS',
  'ONE SWORD',
  '100K BPM',
  'FOOT THRUST',
  'SORCERY',
  'CHECKMATE',
  'CHECKMATE SHIELD',
  'ROYAL SEAL',
  'AUTHORITY',
  'SCANNED',
  'SHOCK WHIP',
  'COLDSNAP WHIP',
  'INCINERATE WHIP',
  'HOLO TRAP',
  'RULE BREAK',
  'LOGIC VOID',
  'PLOT DEFIED',
  'NO-HAX STRIKE',
  'ZERO COLLAPSE',
]);

function drawCanvasSigil(
  ctx: CanvasRenderingContext2D,
  sigil: SigilType,
  cx: number,
  cy: number,
  radius: number,
  color: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const r = radius * 0.56;

  ctx.beginPath();
  if (sigil === 'solar' || sigil === 'hellstar') {
    const spikes = sigil === 'hellstar' ? 5 : 8;
    for (let i = 0; i < spikes * 2; i++) {
      const ang = (i * Math.PI) / spikes - Math.PI / 2;
      const dist = i % 2 === 0 ? r : r * 0.44;
      const px = Math.cos(ang) * dist;
      const py = Math.sin(ang) * dist;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  } else if (sigil === 'guardian' || sigil === 'chess') {
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.85, -r * 0.45);
    ctx.lineTo(r * 0.72, r * 0.48);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.72, r * 0.48);
    ctx.lineTo(-r * 0.85, -r * 0.45);
    ctx.closePath();
    ctx.stroke();
  } else if (sigil === 'blade' || sigil === 'sonic') {
    ctx.moveTo(r * 0.55, -r);
    ctx.lineTo(-r * 0.2, 0);
    ctx.lineTo(r * 0.35, 0);
    ctx.lineTo(-r * 0.55, r);
    ctx.stroke();
  } else if (sigil === 'eye') {
    ctx.moveTo(-r, 0);
    ctx.quadraticCurveTo(0, -r * 0.85, r, 0);
    ctx.quadraticCurveTo(0, r * 0.85, -r, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (sigil === 'paradox') {
    ctx.moveTo(-r * 0.7, -r * 0.7);
    ctx.lineTo(r * 0.7, r * 0.7);
    ctx.moveTo(r * 0.7, -r * 0.7);
    ctx.lineTo(-r * 0.7, r * 0.7);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2);
    ctx.stroke();
  } else if (sigil === 'morph') {
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.72, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.72, 0);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.55);
    ctx.lineTo(0, r * 0.55);
    ctx.stroke();
  } else if (sigil === 'flame') {
    ctx.moveTo(0, -r);
    ctx.bezierCurveTo(r * 0.9, -r * 0.25, r * 0.85, r * 0.85, 0, r);
    ctx.bezierCurveTo(-r * 0.85, r * 0.85, -r * 0.9, -r * 0.25, 0, -r);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, r * 0.28, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (sigil === 'dummy') {
    ctx.arc(0, -r * 0.12, r * 0.65, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -r * 0.12, r * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, r * 0.54);
    ctx.lineTo(0, r);
    ctx.moveTo(-r * 0.45, r);
    ctx.lineTo(r * 0.45, r);
    ctx.stroke();
  } else {
    ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.45, 0);
    ctx.lineTo(r * 0.45, 0);
    ctx.moveTo(0, -r * 0.45);
    ctx.lineTo(0, r * 0.45);
    ctx.stroke();
  }
  ctx.restore();
}

function getSigilAuraColor(sigil: SigilType, fallback: string, isBlefiare = false): string {
  if (sigil === 'flame' && isBlefiare) return '#38bdf8';
  switch (sigil) {
    case 'solar':
      return '#f59e0b';
    case 'hellstar':
      return '#ef4444';
    case 'chess':
      return '#eab308';
    case 'paradox':
      return '#a855f7';
    case 'pistols':
      return '#f43f5e';
    case 'eye':
      return '#f97316';
    case 'roulette':
      return '#fbbf24';
    case 'hazard':
      return '#84cc16';
    case 'holo':
      return '#06b6d4';
    case 'sonic':
      return '#38bdf8';
    case 'helix':
      return '#10b981';
    case 'blade':
      return '#34d399';
    case 'guardian':
      return '#d97706';
    case 'morph':
      return '#e879f9';
    case 'flame':
      return '#f97316';
    case 'dummy':
      return '#94a3b8';
    default:
      return fallback;
  }
}

export function AnimatedFightStage({
  teamA,
  teamB,
  simulation,
  visiblePhases,
  simulationKey,
  isDark,
  cutscenesEnabled,
  screenShakeEnabled,
  showFloatingDamage,
  combatSfxEnabled,
  soundEnabled,
  soundVolume,
  defaultSpeed,
  stageBackdrop,
  dummyMode = false,
  continuousLoop = false,
  onRequestNextWave,
  onEventLanded,
  onToggleCutscenes,
}: AnimatedFightStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [speed, setSpeed] = useState<StageSpeed>(defaultSpeed);
  const [replayNonce, setReplayNonce] = useState<number>(0);
  const [activeCaption, setActiveCaption] = useState<string>(
    dummyMode
      ? 'Training Dummy engaged — indefinite combo assault underway.'
      : 'Fighters poised on the proving ground — press Run Duel to unleash.'
  );
  const [activeCutscene, setActiveCutscene] = useState<UltimateCutsceneState | null>(null);

  const teamARef = useRef(teamA);
  const teamBRef = useRef(teamB);
  const speedRef = useRef(speed);
  const isPlayingRef = useRef(isPlaying);
  const visiblePhasesRef = useRef(visiblePhases);
  const isDarkRef = useRef(isDark);
  const cutscenesEnabledRef = useRef(cutscenesEnabled);
  const screenShakeRef = useRef(screenShakeEnabled);
  const floatingDamageRef = useRef(showFloatingDamage);
  const combatSfxRef = useRef(soundEnabled && combatSfxEnabled);
  const soundVolumeRef = useRef(soundVolume);
  const stageBackdropRef = useRef(stageBackdrop);
  const dummyModeRef = useRef(dummyMode);
  const continuousLoopRef = useRef(continuousLoop);
  const onRequestNextWaveRef = useRef(onRequestNextWave);
  const onEventLandedRef = useRef(onEventLanded);
  const lastCaptionRef = useRef('');
  const skipCutsceneRef = useRef(false);

  teamARef.current = teamA;
  teamBRef.current = teamB;
  speedRef.current = speed;
  isPlayingRef.current = isPlaying;
  visiblePhasesRef.current = visiblePhases;
  isDarkRef.current = isDark;
  cutscenesEnabledRef.current = cutscenesEnabled;
  screenShakeRef.current = screenShakeEnabled;
  floatingDamageRef.current = showFloatingDamage;
  combatSfxRef.current = soundEnabled && combatSfxEnabled;
  soundVolumeRef.current = soundVolume;
  stageBackdropRef.current = stageBackdrop;
  dummyModeRef.current = dummyMode;
  continuousLoopRef.current = continuousLoop;
  onRequestNextWaveRef.current = onRequestNextWave;
  onEventLandedRef.current = onEventLanded;

  const teamSig = `${teamA.map((c) => c.id).join(',')}|${teamB.map((c) => c.id).join(',')}`;

  useEffect(() => {
    setSpeed(defaultSpeed);
  }, [defaultSpeed]);

  useEffect(() => {
    if (!cutscenesEnabled) {
      skipCutsceneRef.current = true;
      setActiveCutscene(null);
    }
  }, [cutscenesEnabled]);

  const updateCaption = (next: string) => {
    if (lastCaptionRef.current !== next) {
      lastCaptionRef.current = next;
      setActiveCaption(next);
    }
  };

  useEffect(() => {
    setIsPlaying(true);
    setActiveCutscene(null);
    skipCutsceneRef.current = false;
    if (!simulation) {
      const msg = 'Fighters poised on the proving ground — press Run Duel to unleash.';
      lastCaptionRef.current = msg;
      setActiveCaption(msg);
    } else {
      const msg = `${simulation.rng.arenaCondition}: Duelists unleash signature abilities!`;
      lastCaptionRef.current = msg;
      setActiveCaption(msg);
    }
  }, [simulationKey, simulation, replayNonce]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = 880;
    const height = 380;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;

    const teamA = teamARef.current;
    const teamB = teamBRef.current;
    const countA = Math.max(1, teamA.length);
    const countB = Math.max(1, teamB.length);

    const getBasePos = (side: 'A' | 'B', idx: number, total: number) => {
      const cy = height / 2 + 22;
      if (total <= 1) {
        return { x: side === 'A' ? 215 : width - 215, y: cy };
      }
      if (total === 2) {
        return { x: side === 'A' ? 185 : width - 185, y: cy + (idx === 0 ? -56 : 56) };
      }
      if (total === 3) {
        if (idx === 0) {
          return { x: side === 'A' ? 252 : width - 252, y: cy };
        }
        return { x: side === 'A' ? 142 : width - 142, y: cy + (idx === 1 ? -64 : 64) };
      }
      if (total === 4) {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        return {
          x: side === 'A' ? 140 + col * 102 : width - 140 - col * 102,
          y: cy + (row === 0 ? -54 : 54),
        };
      }
      if (idx < 2) {
        return {
          x: side === 'A' ? 250 : width - 250,
          y: cy + (idx === 0 ? -54 : 54),
        };
      }
      return {
        x: side === 'A' ? 136 : width - 136,
        y: cy + (idx - 3) * 90,
      };
    };

    const createRig = (f: Combatant, side: 'A' | 'B', idx: number, total: number): FighterRig => {
      const p = getBasePos(side, idx, total);
      return {
        side,
        homeX: p.x,
        homeY: p.y,
        x: p.x,
        y: p.y,
        vx: 0,
        vy: 0,
        hp: 100,
        displayHp: 100,
        burnHp: 100,
        hpVal: f.maxHp,
        maxHp: f.maxHp,
        flash: 0,
        scale: 1,
        tilt: 0,
        spinAngle: 0,
        spinVel: 0,
        hoverOffset: 0,
        alpha: 1,
        dashTimer: 0,
        dashTargetX: p.x,
        dashTargetY: p.y,
        trail: [],
        orbitPhase: idx * 1.6 + (side === 'B' ? 2.1 : 0),
        isBlended: false,
        hideSeekTimer: 0,
        glitchTimer: 0,
        isGiant: false,
        isBanished: false,
        shieldTimer: 0,
        repairArmsTimer: 0,
        smokeAuraTimer: 0,
        blefiareTimer: 0,
        dodgeAfterimageTimer: 0,
        mimicTimer: 0,
        statusTimer: 0,
        ultCharge: 0,
        basicStack: 0,
        chargedEvery: f.chargedEvery || 2,
      };
    };

    const rigsA: FighterRig[] = teamA.map((f, idx) => createRig(f, 'A', idx, countA));
    const rigsB: FighterRig[] = teamB.map((f, idx) => createRig(f, 'B', idx, countB));

    const ambientMotes = Array.from({ length: 34 }, (_, i) => ({
      x: (i * 97) % width,
      y: (i * 53) % height,
      r: 1 + (i % 3) * 0.9,
      spd: 12 + (i % 5) * 9,
      phase: i * 0.7,
    }));

    const particles: Particle[] = [];
    const shockwaves: Shockwave[] = [];
    const slashes: SlashArc[] = [];
    const beams: BeamEffect[] = [];
    const scanCones: ScanCone[] = [];
    const holoMines: HoloMine[] = [];
    const sigilVfx: SigilVfx[] = [];
    const projectiles: Projectile[] = [];
    const floatTexts: FloatingText[] = [];
    const craters: GroundCrater[] = [];

    const eventsQueue: FightKeyframeEvent[] = [...(simulation?.events || [])];
    const eventInterval = dummyModeRef.current
      ? 0.34
      : eventsQueue.length > 0
        ? Math.max(0.2, Math.min(0.3, 2.55 / eventsQueue.length))
        : 0.26;

    let eventCursor = 0;
    let strikeSeq = 0;
    let clock = 0;
    let cutsceneTimer = 0;
    let cutsceneShownForIdx = -1;
    let shake = 0;
    let hitStop = 0;
    let impactFlash = 0;
    let invertFlash = 0;
    let camZoom = 1;
    let camFocusX = width / 2;
    let camFocusY = height / 2;
    let comboSide: 'A' | 'B' | null = null;
    let comboCount = 0;
    let comboFade = 0;
    let lastTime = performance.now();
    let rafId = 0;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const spawnBurst = (
      x: number,
      y: number,
      color: string,
      count: number,
      speedMax = 6.2,
      gravity = 0.08
    ) => {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 1.4 + Math.random() * speedMax;
        particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.8,
          life: 1,
          decay: 1.45 + Math.random() * 0.85,
          color,
          size: 2 + Math.random() * 3.8,
          glow: true,
          gravity,
        });
      }
    };

    const triggerSignatureStrike = (
      ev: FightKeyframeEvent,
      atkRig: FighterRig,
      defRig: FighterRig,
      defFighter: Combatant,
      isA: boolean,
      isFinisher: boolean
    ) => {
      const variant = strikeSeq % 3;
      strikeSeq += 1;

      const sideColor = isA
        ? isDarkRef.current
          ? '#e05656'
          : '#a42c2d'
        : isDarkRef.current
          ? '#5398db'
          : '#1e5274';
      const defColor = !isA
        ? isDarkRef.current
          ? '#e05656'
          : '#a42c2d'
        : isDarkRef.current
          ? '#5398db'
          : '#1e5274';
      const auraColor = getSigilAuraColor(
        ev.copiedSigil || ev.sigil,
        sideColor,
        Boolean(ev.isBlefiare || atkRig.blefiareTimer > 0)
      );
      const dir = isA ? 1 : -1;
      const abId = ev.abilityId || '';

      if (comboSide === ev.attackerSide) {
        comboCount += 1;
      } else {
        comboSide = ev.attackerSide;
        comboCount = 1;
      }
      comboFade = 1.8;

      if (!dummyModeRef.current) {
        if (ev.targetHpAfterPct !== undefined) defRig.hp = ev.targetHpAfterPct;
        if (ev.targetHpVal !== undefined) defRig.hpVal = ev.targetHpVal;
      } else {
        defRig.hp = 100;
        defRig.hpVal = defRig.maxHp;
      }
      if (ev.targetMaxHp !== undefined) defRig.maxHp = ev.targetMaxHp;
      if (ev.attackerHpAfterPct !== undefined) atkRig.hp = ev.attackerHpAfterPct;
      if (ev.attackerHpVal !== undefined) atkRig.hpVal = ev.attackerHpVal;
      if (ev.attackerMaxHp !== undefined) atkRig.maxHp = ev.attackerMaxHp;
      if (ev.ultChargeAfter !== undefined) atkRig.ultCharge = ev.ultChargeAfter;
      if (ev.targetUltChargeAfter !== undefined) defRig.ultCharge = ev.targetUltChargeAfter;
      if (ev.basicStackAfter !== undefined) atkRig.basicStack = ev.basicStackAfter;
      if (ev.chargedEvery !== undefined) atkRig.chargedEvery = ev.chargedEvery;

      const isUlt = Boolean(ev.isUltimate);
      if (isUlt) {
        shockwaves.push({
          x: atkRig.x,
          y: atkRig.y,
          radius: 14,
          maxRadius: 155,
          life: 1.15,
          color: auraColor,
          lineWidth: 4.5,
        });
        spawnBurst(atkRig.x, atkRig.y, auraColor, 26, 7.2, 0.04);
      }

      if (ev.statusTag) {
        if (ATTACKER_SELF_TAGS.has(ev.statusTag)) {
          atkRig.statusTag = ev.statusTag;
          atkRig.statusTimer = 1.35;
        } else {
          defRig.statusTag = ev.statusTag;
          defRig.statusTimer = 1.35;
        }
      }

      if (ev.healPct && ev.healPct > 0) {
        sigilVfx.push({
          type: 'heal_aura',
          x: atkRig.x,
          y: atkRig.y,
          life: 1.25,
          color: '#34d399',
          size: 40,
        });
        spawnBurst(atkRig.x, atkRig.y, '#34d399', 15, 4, -0.06);
        floatTexts.push({
          x: atkRig.x,
          y: atkRig.y - 40,
          vy: -28,
          text: `+${ev.healPct}% HP`,
          color: '#34d399',
          life: 1.25,
          isCrit: true,
        });
      }

      // Defender special reaction VFX
      if (ev.dodged) {
        defRig.dodgeAfterimageTimer = 0.85;
        defRig.vx = -dir * (variant === 1 ? 10 : 7.5);
        defRig.vy = variant === 2 ? -14 : -9;
        defRig.tilt = -dir * 0.28;
        sigilVfx.push({
          type: 'decoy',
          x: defRig.x,
          y: defRig.y,
          life: 0.78,
          color: defFighter.id === 'don_claire' ? '#f43f5e' : '#38bdf8',
          size: 28,
          sigil: defFighter.sigil,
        });
      } else if (ev.statusTag === 'ABSORBED' || ev.statusTag === 'ABSORBED HEAT') {
        sigilVfx.push({
          type: 'solar_aura',
          x: defRig.x,
          y: defRig.y,
          life: 1.0,
          color: ev.statusTag === 'ABSORBED HEAT' ? '#f97316' : '#fbbf24',
          size: 46,
        });
      } else if (
        ev.statusTag === 'ADAPTED' ||
        ev.statusTag === 'UNTOUCHABLE' ||
        ev.statusTag === 'FORCE IMMUNE' ||
        ev.statusTag === 'SUIT GUARD' ||
        ev.statusTag === 'SOUND IMMUNE'
      ) {
        defRig.shieldTimer = 1.25;
      }

      const emitMimickedVfx = (targetSigil: SigilType) => {
        if (targetSigil === 'flame' || targetSigil === 'hellstar') {
          for (let m = 0; m < 4; m++) {
            projectiles.push({
              x0: atkRig.x,
              y0: atkRig.y - 16 + m * 5,
              x1: defRig.x + (Math.random() - 0.5) * 24,
              y1: defRig.y + (Math.random() - 0.5) * 18,
              progress: 0,
              speed: 6.5 + m * 0.5,
              arcHeight: 24,
              color: targetSigil === 'flame' ? '#f97316' : '#ef4444',
              kind: 'meteor',
            });
          }
        } else if (targetSigil === 'solar' || targetSigil === 'sonic' || targetSigil === 'holo') {
          beams.push({
            x0: atkRig.x,
            y0: atkRig.y - 6,
            x1: defRig.x,
            y1: defRig.y,
            life: 0.9,
            color: auraColor,
            coreColor: '#ffffff',
            width: 11,
            jagged: targetSigil === 'holo',
            whipMode: targetSigil === 'holo' ? 'shock' : undefined,
          });
        } else if (targetSigil === 'pistols' || targetSigil === 'roulette') {
          for (let b = 0; b < 5; b++) {
            projectiles.push({
              x0: atkRig.x,
              y0: atkRig.y + (b - 2) * 7,
              x1: defRig.x,
              y1: defRig.y + (Math.random() - 0.5) * 18,
              progress: 0,
              speed: 9.8,
              arcHeight: 8,
              color: auraColor,
              kind: targetSigil === 'roulette' ? 'coin' : 'bullet',
            });
          }
        } else {
          slashes.push(
            { x: defRig.x, y: defRig.y, angle: -0.55, length: 155, life: 1, color: auraColor, width: 6 },
            { x: defRig.x, y: defRig.y, angle: 0.55, length: 135, life: 0.9, color: '#ffffff', width: 3.5 }
          );
        }
      };

      // --- Ability-Specific Multi-Variant Choreography ---
      if (abId.startsWith('alk_')) {
        if (abId.includes('ult')) {
          atkRig.hoverOffset = -24;
          sigilVfx.push({
            type: 'chess_pillar',
            x: defRig.x,
            y: defRig.y,
            life: 1.3,
            color: '#fbbf24',
            size: 102,
          });
          [-1, 1].forEach((sideY) => {
            beams.push({
              x0: atkRig.x,
              y0: atkRig.y + sideY * 50,
              x1: defRig.x,
              y1: defRig.y,
              life: 0.95,
              color: '#eab308',
              coreColor: '#fef9c3',
              width: 10,
            });
          });
        } else if (abId.includes('chess')) {
          // Knight L-Step Dash + Rook Pillar Smash
          atkRig.dashTimer = 0.28;
          atkRig.dashTargetX = defRig.x - dir * 56;
          atkRig.dashTargetY = defRig.y - 34;
          sigilVfx.push({
            type: 'chess_pillar',
            x: defRig.x,
            y: defRig.y,
            life: 1.15,
            color: '#eab308',
            size: 68,
          });
        } else if (variant === 0) {
          for (let i = 0; i < 4; i++) {
            projectiles.push({
              x0: atkRig.x,
              y0: atkRig.y + (i - 1.5) * 14,
              x1: defRig.x,
              y1: defRig.y + (i - 1.5) * 6,
              progress: 0,
              speed: 6.8 + i * 0.4,
              arcHeight: 14,
              color: '#eab308',
              kind: 'orb',
            });
          }
        } else if (variant === 1) {
          atkRig.dashTimer = 0.22;
          atkRig.dashTargetX = defRig.x - dir * 72;
          atkRig.dashTargetY = defRig.y + 24;
          beams.push({
            x0: atkRig.x,
            y0: atkRig.y,
            x1: defRig.x,
            y1: defRig.y,
            life: 0.78,
            color: '#facc15',
            coreColor: '#ffffff',
            width: 8,
          });
        } else {
          sigilVfx.push({
            type: 'chess_pillar',
            x: defRig.x,
            y: defRig.y,
            life: 0.95,
            color: '#eab308',
            size: 54,
          });
        }
        shockwaves.push({
          x: defRig.x,
          y: defRig.y + 22,
          radius: 12,
          maxRadius: 112,
          life: 1,
          color: '#fde047',
          lineWidth: 2.8,
          ellipseRatio: 0.36,
        });
      } else if (abId.startsWith('allen_') || abId.startsWith('aln_')) {
        if (abId.includes('vision')) {
          atkRig.hoverOffset = -28;
          [-6, 6].forEach((off) => {
            beams.push({
              x0: atkRig.x + dir * 12,
              y0: atkRig.y - 24 + off,
              x1: defRig.x,
              y1: defRig.y + off * 0.7,
              life: 0.95,
              color: '#f59e0b',
              coreColor: '#fef3c7',
              width: 8,
            });
          });
          spawnBurst(defRig.x, defRig.y, '#fbbf24', 14, 4.5, 0.04);
        } else if (abId.includes('ult')) {
          atkRig.hoverOffset = -32;
          atkRig.scale = 1.44;
          sigilVfx.push({
            type: 'solar_aura',
            x: atkRig.x,
            y: atkRig.y - 24,
            life: 1.0,
            color: '#fbbf24',
            size: 58,
          });
          for (let s = 0; s < 3; s++) {
            shockwaves.push({
              x: defRig.x,
              y: defRig.y,
              radius: 12 + s * 18,
              maxRadius: 210 + s * 25,
              life: 1.15 - s * 0.1,
              color: s === 0 ? '#fef08a' : '#f59e0b',
              lineWidth: 6 - s,
            });
          }
          beams.push({
            x0: atkRig.x,
            y0: atkRig.y - 26,
            x1: defRig.x,
            y1: defRig.y,
            life: 1.05,
            color: '#f59e0b',
            coreColor: '#ffffff',
            width: 24,
          });
        } else if (variant === 0) {
          atkRig.dashTimer = 0.24;
          atkRig.dashTargetX = defRig.x - dir * 32;
          atkRig.dashTargetY = defRig.y;
          atkRig.scale = 1.28;
        } else if (variant === 1) {
          for (let p = 0; p < 3; p++) {
            projectiles.push({
              x0: atkRig.x + dir * 10,
              y0: atkRig.y - 12 + p * 12,
              x1: defRig.x,
              y1: defRig.y,
              progress: 0,
              speed: 7.5 + p * 0.6,
              arcHeight: 10,
              color: '#f59e0b',
              kind: 'orb',
            });
          }
        } else {
          atkRig.hoverOffset = -36;
          atkRig.dashTimer = 0.25;
          atkRig.dashTargetX = defRig.x - dir * 36;
          atkRig.dashTargetY = defRig.y - 14;
          slashes.push({ x: defRig.x, y: defRig.y, angle: -0.9, length: 135, life: 0.9, color: '#fbbf24', width: 6 });
        }
      } else if (abId.startsWith('fifi_')) {
        const blueMode = Boolean(ev.isBlefiare || atkRig.blefiareTimer > 0);
        const fireColor = blueMode ? '#38bdf8' : '#f97316';
        const coreFire = blueMode ? '#e0f2fe' : '#fef08a';
        if (ev.isBlefiare) {
          atkRig.blefiareTimer = 3.6;
          atkRig.scale = 1.48;
          atkRig.hoverOffset = -30;
          sigilVfx.push({
            type: 'thermal_halo',
            x: defRig.x,
            y: defRig.y + 18,
            life: 1.4,
            color: '#38bdf8',
            size: 86,
          });
          for (let r = 0; r < 3; r++) {
            shockwaves.push({
              x: defRig.x,
              y: defRig.y,
              radius: 14 + r * 22,
              maxRadius: 225 + r * 30,
              life: 1.2 - r * 0.12,
              color: r % 2 === 0 ? '#38bdf8' : '#e0f2fe',
              lineWidth: 6.5,
            });
          }
          spawnBurst(defRig.x, defRig.y, '#38bdf8', 38, 9.5, 0.03);
          spawnBurst(defRig.x, defRig.y, '#e0f2fe', 20, 6.5, 0.02);
        } else if (abId.includes('flight')) {
          atkRig.hoverOffset = -36;
          atkRig.dashTimer = 0.26;
          atkRig.dashTargetX = defRig.x - dir * 44;
          atkRig.dashTargetY = defRig.y - 20;
          for (let m = 0; m < 5; m++) {
            projectiles.push({
              x0: atkRig.x,
              y0: atkRig.y - 20,
              x1: defRig.x + (Math.random() - 0.5) * 32,
              y1: defRig.y + (Math.random() - 0.5) * 20,
              progress: 0,
              speed: 6.4 + m * 0.5,
              arcHeight: 30,
              color: fireColor,
              kind: 'meteor',
            });
          }
          spawnBurst(defRig.x, defRig.y, fireColor, 22, 6.8, 0.05);
        } else if (variant === 0) {
          // Selective >100,000°C Thermal Distortion Halo strictly under target!
          sigilVfx.push({
            type: 'thermal_halo',
            x: defRig.x,
            y: defRig.y + 18,
            life: 1.15,
            color: fireColor,
            size: 62,
          });
          spawnBurst(defRig.x, defRig.y + 10, coreFire, 18, 5, -0.1);
        } else if (variant === 1) {
          beams.push({
            x0: atkRig.x + dir * 12,
            y0: atkRig.y - 6,
            x1: defRig.x,
            y1: defRig.y,
            life: 0.9,
            color: fireColor,
            coreColor: coreFire,
            width: 12,
            whipMode: 'fire',
          });
        } else {
          for (let m = 0; m < 3; m++) {
            projectiles.push({
              x0: atkRig.x,
              y0: atkRig.y - 10,
              x1: defRig.x,
              y1: defRig.y + (m - 1) * 10,
              progress: 0,
              speed: 7.5 + m * 0.6,
              arcHeight: 18,
              color: fireColor,
              kind: 'meteor',
            });
          }
        }
      } else if (abId.startsWith('az_')) {
        atkRig.glitchTimer = 0.9;
        sigilVfx.push({
          type: 'decoy',
          x: atkRig.x,
          y: atkRig.y,
          life: 0.72,
          color: '#22d3ee',
          size: 28,
          sigil: 'paradox',
        });
        atkRig.dashTimer = 0.16;
        atkRig.dashTargetX = defRig.x - dir * 34;
        atkRig.dashTargetY = defRig.y + (variant === 1 ? -26 : 0);
        for (let sh = 0; sh < (isUlt ? 7 : 4); sh++) {
          sigilVfx.push({
            type: 'rift_shard',
            x: defRig.x + (Math.random() - 0.5) * 95,
            y: defRig.y + (Math.random() - 0.5) * 70,
            life: 1.05,
            color: sh % 2 === 0 ? '#a855f7' : '#22d3ee',
            size: 28 + Math.random() * 26,
          });
        }
        if (isUlt) {
          invertFlash = 1;
          slashes.push(
            { x: defRig.x, y: defRig.y, angle: -0.78, length: 225, life: 1.05, color: '#c084fc', width: 7.5 },
            { x: defRig.x, y: defRig.y, angle: 0.78, length: 225, life: 1.05, color: '#22d3ee', width: 6.5 },
            { x: defRig.x, y: defRig.y, angle: 0, length: 260, life: 1.0, color: '#ffffff', width: 4, iaidoLine: true }
          );
        } else if (variant === 0) {
          slashes.push(
            { x: defRig.x, y: defRig.y, angle: -0.75, length: 185, life: 1, color: '#c084fc', width: 6 },
            { x: defRig.x, y: defRig.y, angle: 0.75, length: 185, life: 1, color: '#22d3ee', width: 5.5 }
          );
        } else if (variant === 1) {
          beams.push({
            x0: atkRig.x,
            y0: atkRig.y,
            x1: defRig.x,
            y1: defRig.y,
            life: 0.85,
            color: '#a855f7',
            coreColor: '#22d3ee',
            width: 12,
            jagged: true,
          });
        } else {
          slashes.push({
            x: defRig.x,
            y: defRig.y,
            angle: 1.48,
            length: 195,
            life: 1,
            color: '#e879f9',
            width: 6.5,
          });
        }
      } else if (abId.startsWith('dc_')) {
        if (abId.includes('blend')) {
          const isHidden = ev.statusTag === 'HIDE & SEEK' || ev.statusTag === 'BLEND';
          atkRig.isBlended = isHidden;
          if (isHidden) {
            atkRig.hideSeekTimer = 2.4;
            atkRig.alpha = 0.22;
          } else {
            atkRig.hideSeekTimer = 0;
            atkRig.alpha = 0.9;
          }
          atkRig.dashTimer = 0.22;
          // Ambush angle flips behind vs flank based on variant!
          atkRig.dashTargetX = Math.max(
            60,
            Math.min(width - 60, variant === 0 ? defRig.x + dir * 72 : defRig.x - dir * 74)
          );
          atkRig.dashTargetY = defRig.y + (variant === 1 ? -34 : 18);
          for (let b = 0; b < 3; b++) {
            projectiles.push({
              x0: atkRig.x,
              y0: atkRig.y + (b - 1) * 8,
              x1: defRig.x,
              y1: defRig.y,
              progress: 0,
              speed: 10.5,
              arcHeight: 2,
              color: '#fda4af',
              kind: 'bullet',
            });
          }
        } else if (abId.includes('bag') || abId.includes('lubeg')) {
          // Bag Lubeg opens pocket portals around hands/feet of flank!
          const portalPositions =
            variant === 0
              ? [{ x: defRig.x - dir * 44, y: defRig.y + 22 }]
              : variant === 1
                ? [
                    { x: defRig.x - dir * 48, y: defRig.y - 24 },
                    { x: defRig.x + dir * 40, y: defRig.y + 18 },
                  ]
                : [{ x: atkRig.x + dir * 24, y: atkRig.y + 18 }];
          portalPositions.forEach((pp) => {
            sigilVfx.push({
              type: 'pocket_portal',
              x: pp.x,
              y: pp.y,
              life: 1.05,
              color: '#f43f5e',
              size: 28,
            });
            projectiles.push({
              x0: pp.x,
              y0: pp.y,
              x1: defRig.x,
              y1: defRig.y,
              progress: 0,
              speed: 9.8,
              arcHeight: 4,
              color: '#fb7185',
              kind: variant === 1 ? 'dagger' : 'bullet',
            });
          });
          slashes.push({ x: defRig.x, y: defRig.y, angle: 0.4, length: 130, life: 0.95, color: '#fda4af', width: 5.5 });
        } else {
          // Two Mystical Guns non-phaseable infinite barrage
          atkRig.vx = -dir * 3.8;
          for (let b = 0; b < 7; b++) {
            projectiles.push({
              x0: atkRig.x + dir * 12,
              y0: atkRig.y + (b % 2 === 0 ? -11 : 11),
              x1: defRig.x + (Math.random() - 0.5) * 16,
              y1: defRig.y + (Math.random() - 0.5) * 20,
              progress: 0,
              speed: 10.2 + b * 0.45,
              arcHeight: 2,
              color: b % 2 === 0 ? '#fb7185' : '#fde047',
              kind: 'bullet',
            });
          }
          shockwaves.push({
            x: atkRig.x + dir * 26,
            y: atkRig.y,
            radius: 6,
            maxRadius: 46,
            life: 0.75,
            color: '#f43f5e',
            lineWidth: 3,
          });
        }
      } else if (abId.startsWith('giga_') || abId.startsWith('gig_')) {
        scanCones.push({
          x: atkRig.x,
          y: atkRig.y,
          dir,
          life: 0.9,
          color: '#f97316',
          radius: 195,
        });
        defRig.isBlended = false;
        defRig.hideSeekTimer = 0;
        if (abId.includes('domain')) {
          sigilVfx.push({
            type: 'gravity_well',
            x: defRig.x,
            y: defRig.y + 24,
            life: 1.5,
            color: '#f97316',
            size: 82,
          });
          defRig.vy = 5.5;
        } else if (isUlt) {
          atkRig.dashTimer = 0.24;
          atkRig.dashTargetX = defRig.x - dir * 32;
          atkRig.dashTargetY = defRig.y;
          atkRig.scale = 1.48;
          for (let r = 0; r < 3; r++) {
            shockwaves.push({
              x: defRig.x,
              y: defRig.y + 18,
              radius: 14 + r * 20,
              maxRadius: 185 + r * 42,
              life: 1.05 - r * 0.14,
              color: r === 0 ? '#f97316' : '#fb923c',
              lineWidth: 5.5,
              ellipseRatio: 0.34,
            });
          }
        } else if (variant === 0) {
          atkRig.dashTimer = 0.24;
          atkRig.dashTargetX = defRig.x - dir * 34;
          atkRig.dashTargetY = defRig.y;
          atkRig.scale = 1.38;
        } else if (variant === 1) {
          atkRig.hoverOffset = -34;
          atkRig.dashTimer = 0.28;
          atkRig.dashTargetX = defRig.x - dir * 24;
          atkRig.dashTargetY = defRig.y - 8;
          shockwaves.push({
            x: defRig.x,
            y: defRig.y + 22,
            radius: 12,
            maxRadius: 145,
            life: 0.95,
            color: '#fb923c',
            lineWidth: 4.5,
            ellipseRatio: 0.35,
          });
        } else {
          atkRig.dashTimer = 0.2;
          atkRig.dashTargetX = defRig.x - dir * 38;
          atkRig.dashTargetY = defRig.y;
          slashes.push(
            { x: defRig.x, y: defRig.y, angle: -0.25, length: 140, life: 0.85, color: '#f97316', width: 7 },
            { x: defRig.x, y: defRig.y, angle: 0.25, length: 140, life: 0.85, color: '#fed7aa', width: 4 }
          );
        }
      } else if (abId.startsWith('ging_') || abId.startsWith('gin_')) {
        sigilVfx.push({
          type: 'watch_dial',
          x: atkRig.x,
          y: atkRig.y - 32,
          life: 1.05,
          color: '#fbbf24',
          size: 22,
        });
        const coinPalette = ['#f97316', '#38bdf8', '#fbbf24', '#34d399'];
        for (let c = 0; c < 4; c++) {
          projectiles.push({
            x0: atkRig.x,
            y0: atkRig.y,
            x1: defRig.x + (Math.random() - 0.5) * 28,
            y1: defRig.y + (Math.random() - 0.5) * 26,
            progress: 0,
            speed: 6.4 + c * 0.5,
            arcHeight: 42 - c * 8,
            color: coinPalette[(c + variant) % coinPalette.length],
            kind: 'coin',
          });
        }
        if (abId.includes('ult') || ev.statusTag === 'ONE-HIT WEAPON' || ev.statusTag === 'RNG WEAPON') {
          atkRig.dashTimer = 0.22;
          atkRig.dashTargetX = defRig.x - dir * 40;
          atkRig.dashTargetY = defRig.y;
          sigilVfx.push({
            type: 'weapon_slash',
            x: defRig.x,
            y: defRig.y,
            life: 1.05,
            color: '#fde047',
            size: 95,
            label: ev.moveLabel,
            dir,
          });
          if (ev.moveLabel.toLowerCase().includes('sniper')) {
            beams.push({
              x0: atkRig.x,
              y0: atkRig.y,
              x1: defRig.x,
              y1: defRig.y,
              life: 0.85,
              color: '#f59e0b',
              coreColor: '#ffffff',
              width: 9,
            });
          } else {
            slashes.push({ x: defRig.x, y: defRig.y, angle: -0.45, length: 215, life: 1.05, color: '#fde047', width: 8 });
          }
        }
      } else if (abId.startsWith('haz_')) {
        if (abId.includes('jump') || abId.includes('slam')) {
          atkRig.hoverOffset = -64;
          atkRig.dashTimer = 0.3;
          atkRig.dashTargetX = defRig.x - dir * 24;
          atkRig.dashTargetY = defRig.y - 10;
          shockwaves.push({
            x: defRig.x,
            y: defRig.y + 20,
            radius: 14,
            maxRadius: 118,
            life: 0.9,
            color: '#84cc16',
            lineWidth: 4,
            ellipseRatio: 0.36,
          });
        } else if (abId.includes('roll')) {
          atkRig.spinVel = dir * 34;
          atkRig.dashTimer = 0.32;
          atkRig.dashTargetX = defRig.x - dir * 18;
          atkRig.dashTargetY = defRig.y;
          atkRig.scale = 1.24;
          spawnBurst(defRig.x, defRig.y, '#a3e635', 16, 6.2, 0.14);
        } else {
          atkRig.dashTimer = 0.24;
          atkRig.dashTargetX = defRig.x - dir * 32;
          atkRig.dashTargetY = defRig.y;
          sigilVfx.push({
            type: 'toxic_pool',
            x: defRig.x,
            y: defRig.y + 24,
            life: 1.65,
            color: '#84cc16',
            size: 68,
          });
          spawnBurst(defRig.x, defRig.y, '#84cc16', 18, 5.4, 0.16);
        }
      } else if (abId.startsWith('morph_') || abId.startsWith('mrp_')) {
        const mimicTargetSigil = ev.copiedSigil || defFighter.sigil;
        atkRig.mimicSigil = mimicTargetSigil;
        atkRig.mimicColor = defColor;
        atkRig.mimicTimer = 1.9;
        atkRig.dashTimer = 0.25;
        atkRig.dashTargetX = Math.max(
          60,
          Math.min(width - 60, variant === 2 ? defRig.x + dir * 52 : defRig.x - dir * 48)
        );
        atkRig.dashTargetY = defRig.y + (variant === 1 ? -18 : 8);
        sigilVfx.push({
          type: 'decoy',
          x: defRig.x - dir * 56,
          y: defRig.y - 14,
          life: 1.05,
          color: '#e879f9',
          size: 26,
          sigil: mimicTargetSigil,
        });
        emitMimickedVfx(mimicTargetSigil);
      } else if (abId.startsWith('sat_')) {
        atkRig.isGiant = true;
        atkRig.hoverOffset = -24;
        atkRig.scale = 1.42;
        if (abId.includes('hell')) {
          const count = variant === 0 ? 5 : 4;
          for (let m = 0; m < count; m++) {
            projectiles.push({
              x0: defRig.x - dir * (100 + m * 38),
              y0: -20,
              x1: defRig.x + (Math.random() - 0.5) * 34,
              y1: defRig.y + (Math.random() - 0.5) * 20,
              progress: 0,
              speed: 5.8 + m * 0.65,
              arcHeight: 14,
              color: '#ef4444',
              kind: 'meteor',
            });
          }
        } else if (abId.includes('reality') || abId.includes('warp')) {
          for (let sh = 0; sh < 5; sh++) {
            sigilVfx.push({
              type: 'rift_shard',
              x: defRig.x + (Math.random() - 0.5) * 80,
              y: defRig.y + (Math.random() - 0.5) * 60,
              life: 1.05,
              color: '#ef4444',
              size: 30 + Math.random() * 20,
            });
          }
          beams.push({
            x0: atkRig.x,
            y0: atkRig.y - 18,
            x1: defRig.x,
            y1: defRig.y,
            life: 0.88,
            color: '#dc2626',
            coreColor: '#fca5a5',
            width: 14,
            jagged: true,
          });
        } else {
          sigilVfx.push({
            type: 'pentagram_hell',
            x: defRig.x,
            y: defRig.y + 10,
            life: 1.5,
            color: '#ef4444',
            size: 74,
          });
          sigilVfx.push({
            type: 'loop_ring',
            x: defRig.x,
            y: defRig.y,
            life: 1.5,
            color: '#ef4444',
            size: 58,
          });
          sigilVfx.push({
            type: 'decoy',
            x: defRig.x - dir * 60,
            y: defRig.y - 18,
            life: 0.95,
            color: '#991b1b',
            size: 24,
            sigil: 'hellstar',
          });
        }
      } else if (abId.startsWith('sliv_') || abId.startsWith('slv_')) {
        if (abId.includes('scan')) {
          scanCones.push({
            x: atkRig.x,
            y: atkRig.y,
            dir,
            life: 1.05,
            color: '#06b6d4',
            radius: Math.max(240, Math.abs(defRig.x - atkRig.x) + 64),
          });
          defRig.isBlended = false;
          defRig.hideSeekTimer = 0;
          holoMines.push({
            x: defRig.x + (variant - 1) * 26,
            y: defRig.y + 22,
            life: 1.35,
            color: '#06b6d4',
            size: 18,
          });
        } else if (abId.includes('whip')) {
          atkRig.hoverOffset = -22;
          const isCold = ev.statusTag === 'COLDSNAP WHIP';
          const isFireWhip = ev.statusTag === 'INCINERATE WHIP';
          beams.push({
            x0: atkRig.x,
            y0: atkRig.y - 14,
            x1: defRig.x,
            y1: defRig.y,
            life: 0.95,
            color: isCold ? '#7dd3fc' : isFireWhip ? '#f97316' : '#38bdf8',
            coreColor: isFireWhip ? '#fef08a' : '#cffafe',
            width: 8,
            whipMode: isCold ? 'cold' : isFireWhip ? 'fire' : 'shock',
          });
        } else {
          for (let h = 0; h < 4; h++) {
            holoMines.push({
              x: defRig.x + (h - 1.5) * 28,
              y: defRig.y + 22,
              life: 1.05,
              color: '#06b6d4',
              size: 22,
            });
          }
          shockwaves.push({
            x: defRig.x,
            y: defRig.y,
            radius: 12,
            maxRadius: 132,
            life: 1,
            color: '#22d3ee',
            lineWidth: 4.5,
          });
        }
      } else if (abId.startsWith('sw_') || abId.startsWith('snd_')) {
        atkRig.hoverOffset = abId.includes('dive') || abId.includes('flight') ? -38 : -16;
        sigilVfx.push({
          type: 'speaker_ring',
          x: atkRig.x,
          y: atkRig.y + atkRig.hoverOffset * 0.4,
          life: 0.9,
          color: '#38bdf8',
          size: 46,
        });
        const waves = abId.includes('ult') ? 5 : 3;
        for (let w = 0; w < waves; w++) {
          shockwaves.push({
            x: atkRig.x + dir * (24 + w * 22),
            y: atkRig.y - 18,
            radius: 16 + w * 14,
            maxRadius: abId.includes('ult') ? 280 : 185,
            life: 1 - w * 0.11,
            color: w % 2 === 0 ? '#38bdf8' : '#e0f2fe',
            lineWidth: 3.8,
          });
        }
        beams.push({
          x0: atkRig.x,
          y0: atkRig.y - 16,
          x1: defRig.x,
          y1: defRig.y + (variant - 1) * 10,
          life: 0.88,
          color: '#38bdf8',
          coreColor: '#ffffff',
          width: abId.includes('ult') ? 18 : 10,
        });
      } else if (abId.startsWith('sy_') || abId.startsWith('syp_')) {
        atkRig.dashTimer = 0.25;
        atkRig.dashTargetX = defRig.x - dir * 32;
        atkRig.dashTargetY = defRig.y;
        if (abId.includes('suit') || abId.includes('ult')) {
          atkRig.repairArmsTimer = 1.85;
          atkRig.shieldTimer = 1.25;
        }
        if (variant === 0) {
          slashes.push(
            { x: defRig.x, y: defRig.y, angle: 0.6, length: 145, life: 1, color: '#34d399', width: 5.5 },
            { x: defRig.x, y: defRig.y, angle: -0.5, length: 125, life: 1, color: '#d1fae5', width: 3.8 }
          );
        } else if (variant === 1) {
          beams.push({
            x0: atkRig.x,
            y0: atkRig.y,
            x1: defRig.x,
            y1: defRig.y,
            life: 0.78,
            color: '#10b981',
            coreColor: '#a7f3d0',
            width: 9,
          });
        } else {
          slashes.push({ x: defRig.x, y: defRig.y, angle: 0.05, length: 160, life: 1, color: '#34d399', width: 7 });
        }
      } else if (abId.startsWith('tak_')) {
        atkRig.smokeAuraTimer = 1.55;
        sigilVfx.push({
          type: 'smoke_cloud',
          x: defRig.x,
          y: defRig.y,
          life: 1.25,
          color: '#34d399',
          size: abId.includes('ult') ? 82 : 54,
        });
        if (abId.includes('swords') || abId.includes('smoke_bal')) {
          atkRig.hoverOffset = -28;
          for (let s = 0; s < 4; s++) {
            projectiles.push({
              x0: atkRig.x,
              y0: atkRig.y - 24 + s * 14,
              x1: defRig.x,
              y1: defRig.y + (s - 1.5) * 10,
              progress: 0,
              speed: 8.8 + s * 0.4,
              arcHeight: 6,
              color: '#34d399',
              kind: 'sword',
            });
          }
        } else if (abId.includes('ult')) {
          atkRig.dashTimer = 0.2;
          atkRig.dashTargetX = Math.max(60, Math.min(width - 60, defRig.x + dir * 56));
          atkRig.dashTargetY = defRig.y;
          slashes.push(
            { x: defRig.x, y: defRig.y, angle: -0.25, length: 290, life: 1.15, color: '#ecfdf5', width: 6, iaidoLine: true },
            { x: defRig.x, y: defRig.y, angle: 0.72, length: 175, life: 1, color: '#34d399', width: 5.5 }
          );
        } else {
          atkRig.dashTimer = 0.22;
          atkRig.dashTargetX = defRig.x - dir * 36;
          atkRig.dashTargetY = defRig.y + (variant === 1 ? -18 : 0);
          slashes.push({
            x: defRig.x,
            y: defRig.y,
            angle: variant === 0 ? -0.55 : variant === 1 ? 0.55 : 0.05,
            length: 140,
            life: 1,
            color: '#34d399',
            width: 5,
          });
        }
      } else if (abId.startsWith('tit_')) {
        atkRig.isGiant = true;
        atkRig.scale = 1.44;
        if (abId.includes('field')) {
          atkRig.shieldTimer = 1.75;
          shockwaves.push({
            x: atkRig.x,
            y: atkRig.y,
            radius: 18,
            maxRadius: 118,
            life: 1,
            color: '#fbbf24',
            lineWidth: 4.5,
          });
        } else if (abId.includes('ult')) {
          sigilVfx.push({
            type: 'banish_pillar',
            x: defRig.x,
            y: defRig.y,
            life: 1.5,
            color: '#fbbf24',
            size: 108,
          });
          if (ev.statusTag === 'BANISHED' && !dummyModeRef.current) {
            defRig.isBanished = true;
            defRig.vy = -9;
          }
        } else {
          atkRig.dashTimer = 0.26;
          atkRig.dashTargetX = defRig.x - dir * 44;
          atkRig.dashTargetY = defRig.y;
          shockwaves.push({
            x: defRig.x,
            y: defRig.y,
            radius: 16,
            maxRadius: 145,
            life: 1,
            color: '#d97706',
            lineWidth: 5,
          });
        }
      }

      const negated =
        Boolean(ev.dodged) ||
        ev.damagePct === 0 ||
        ev.statusTag === 'UNTOUCHABLE' ||
        ev.statusTag === 'FORCE IMMUNE';
      if (!negated) {
        defRig.flash = 1;
        defRig.vx = dir * (isFinisher ? 11.5 : ev.isCrit ? 7.5 : 4.2);
        defRig.vy = defRig.isBanished ? -10 : isFinisher ? -6 : ev.isCrit ? -4 : -2;
        defRig.tilt = dir * (ev.isCrit ? 0.44 : 0.22);
        defRig.scale = 0.85;
      }

      if (!ev.dodged) {
        shockwaves.push({
          x: defRig.x,
          y: defRig.y,
          radius: 10,
          maxRadius: isFinisher ? 170 : ev.isCrit ? 110 : 66,
          life: 1,
          color: ev.isCrit ? '#dfa53a' : auraColor,
          lineWidth: isFinisher ? 5.5 : ev.isCrit ? 4 : 2.5,
        });

        spawnBurst(
          defRig.x,
          defRig.y,
          ev.isCrit ? '#dfa53a' : auraColor,
          isFinisher ? 34 : ev.isCrit ? 22 : 14,
          isFinisher ? 8.4 : 5.6
        );
      }

      if ((ev.isCrit || isFinisher || isUlt) && !ev.dodged) {
        craters.push({
          x: defRig.x,
          y: defRig.homeY + 26,
          radius: isFinisher || isUlt ? 54 : 36,
          alpha: 0.78,
          color: auraColor,
        });
        if (craters.length > 8) craters.shift();

        hitStop = isFinisher || isUlt ? 0.12 : 0.045;
        if (screenShakeRef.current) {
          shake = isFinisher || isUlt ? 16 : 8.5;
          camZoom = isFinisher || isUlt ? 1.16 : 1.07;
          camFocusX = (atkRig.x + defRig.x) / 2;
          camFocusY = (atkRig.y + defRig.y) / 2;
          if (isFinisher || isUlt) impactFlash = 1;
        }
      } else if (screenShakeRef.current && !ev.dodged) {
        shake = Math.max(shake, 3.2);
      }

      if (combatSfxRef.current) {
        const vol = soundVolumeRef.current;
        if (ev.dodged || negated) {
          playStrikeSfx(true, 'block', vol);
        } else if (isUlt || isFinisher) {
          playStrikeSfx(true, 'ultimate', vol);
        } else if (ev.healPct && ev.healPct > 0) {
          playStrikeSfx(true, 'heal', vol);
        } else if (ev.isCrit) {
          playStrikeSfx(true, 'crit', vol);
        } else {
          playStrikeSfx(true, 'hit', vol);
        }
      }

      const rawNum =
        dummyModeRef.current && ev.damageVal !== undefined
          ? `-${ev.damageVal}`
          : `-${ev.damagePct}%`;

      const dmgTxt = ev.dodged
        ? defFighter.id === 'don_claire'
          ? 'UNSEEN!'
          : 'DODGED!'
        : ev.statusTag === 'BANISHED'
          ? 'BANISHED!'
          : ev.statusTag === 'ONE-HIT KILL'
            ? 'ONE-HIT KILL!'
            : negated
              ? ev.statusTag || '0 DMG'
              : isFinisher && !dummyModeRef.current
                ? `FINISHER ${rawNum}!`
                : `${ev.isCrit ? 'CRIT ' : ''}${rawNum}`;

      if (floatingDamageRef.current) {
        floatTexts.push({
          x: defRig.x + (Math.random() - 0.5) * 18,
          y: defRig.y - 38,
          vy: -32,
          text: dmgTxt,
          color: ev.dodged
            ? '#38bdf8'
            : ev.statusTag === 'BANISHED' || (isFinisher && !dummyModeRef.current)
              ? '#fef08a'
              : negated
                ? '#38bdf8'
                : ev.isCrit
                  ? '#dfa53a'
                  : isDarkRef.current
                    ? '#f2efe9'
                    : '#131b18',
          life: isFinisher ? 1.5 : 1.15,
          isCrit: ev.isCrit || isFinisher || Boolean(ev.dodged),
          isFinisher: isFinisher && !ev.dodged && !dummyModeRef.current,
        });
      }

      if (onEventLandedRef.current) {
        onEventLandedRef.current(ev);
      }
    };

    const drawArenaEnvironment = (arenaName: string, dark: boolean, nowSec: number) => {
      const backdrop = stageBackdropRef.current;
      const isInfernal = backdrop === 'crimson' || (backdrop === 'auto' && arenaName.includes('Infernal'));
      const isRift = backdrop === 'obsidian' || (backdrop === 'auto' && arenaName.includes('Rift'));
      const isGalgala = backdrop === 'auto' && arenaName.includes('Galgala');

      const grad = ctx.createLinearGradient(0, 0, 0, height);
      if (isInfernal) {
        grad.addColorStop(0, dark ? '#1f1011' : '#f4e6e4');
        grad.addColorStop(1, dark ? '#2f1515' : '#e6ccc8');
      } else if (isRift) {
        grad.addColorStop(0, dark ? '#161124' : '#ece9f5');
        grad.addColorStop(1, dark ? '#1c1833' : '#dad4ec');
      } else if (isGalgala) {
        grad.addColorStop(0, dark ? '#0b121b' : '#e5edf4');
        grad.addColorStop(1, dark ? '#12202d' : '#cfdce8');
      } else {
        grad.addColorStop(0, dark ? '#101a16' : '#ecf1ee');
        grad.addColorStop(1, dark ? '#192922' : '#d8e3dc');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      ambientMotes.forEach((m) => {
        const py = isInfernal
          ? (((m.y - nowSec * m.spd * 1.4) % height) + height) % height
          : (((m.y + Math.sin(nowSec + m.phase) * 10) % height) + height) % height;
        const px = (((m.x + nowSec * m.spd * 0.45) % width) + width) % width;
        ctx.fillStyle = isInfernal
          ? 'rgba(249,115,22,0.35)'
          : isRift
            ? 'rgba(168,85,247,0.3)'
            : dark
              ? 'rgba(223,165,58,0.22)'
              : 'rgba(40,102,75,0.18)';
        ctx.beginPath();
        ctx.arc(px, py, m.r, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.save();
      if (arenaName.includes('Chessboard')) {
        ctx.strokeStyle = dark ? 'rgba(223,165,58,0.18)' : 'rgba(140,94,20,0.2)';
        ctx.lineWidth = 1;
        for (let r = 0; r <= 6; r++) {
          const y = 135 + r * 34;
          ctx.beginPath();
          ctx.moveTo(70, y);
          ctx.lineTo(width - 70, y);
          ctx.stroke();
        }
        for (let c = -5; c <= 5; c++) {
          ctx.beginPath();
          ctx.moveTo(width / 2 + c * 46, 135);
          ctx.lineTo(width / 2 + c * 74, height - 28);
          ctx.stroke();
        }
      } else if (arenaName.includes('Rift')) {
        ctx.strokeStyle = dark ? 'rgba(192,132,252,0.28)' : 'rgba(126,34,206,0.22)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(width * 0.25, 45);
        ctx.lineTo(width * 0.42, 140);
        ctx.lineTo(width * 0.36, 220);
        ctx.lineTo(width * 0.55, height - 40);
        ctx.stroke();
      } else if (arenaName.includes('Bunker')) {
        ctx.strokeStyle = dark ? 'rgba(148,163,184,0.15)' : 'rgba(71,85,105,0.18)';
        ctx.lineWidth = 2;
        for (let x = 80; x < width; x += 140) {
          ctx.strokeRect(x, 48, 86, height - 96);
        }
      } else {
        ctx.strokeStyle = dark ? 'rgba(223,165,58,0.18)' : 'rgba(67,83,77,0.18)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(width / 2, height / 2 + 24, 330, 128, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = dark ? 'rgba(54,152,109,0.22)' : 'rgba(40,102,75,0.18)';
        ctx.lineWidth = 1.25;
        ctx.setLineDash([7, 7]);
        ctx.beginPath();
        ctx.ellipse(width / 2, height / 2 + 24, 240, 88, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();

      ctx.strokeStyle = dark ? 'rgba(192,203,198,0.14)' : 'rgba(67,83,77,0.16)';
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(width / 2, 54);
      ctx.lineTo(width / 2, height - 24);
      ctx.stroke();
      ctx.setLineDash([]);
    };

    const renderFrame = (now: number) => {
      const dark = isDarkRef.current;
      const currentPhases = visiblePhasesRef.current;
      const dtRaw = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const nowSec = now * 0.001;

      const effectiveDt = isPlayingRef.current ? dtRaw * speedRef.current : 0;

      if (cutsceneTimer > 0) {
        if (skipCutsceneRef.current) {
          cutsceneTimer = 0;
          skipCutsceneRef.current = false;
        } else if (isPlayingRef.current) {
          cutsceneTimer = Math.max(0, cutsceneTimer - dtRaw);
        }
        if (cutsceneTimer <= 0) {
          setActiveCutscene(null);
        }
      }

      let simDt = cutsceneTimer > 0 ? 0 : effectiveDt;
      if (hitStop > 0 && isPlayingRef.current && cutsceneTimer <= 0) {
        hitStop = Math.max(0, hitStop - dtRaw);
        simDt = effectiveDt * 0.08;
      }
      clock += simDt;

      // In Endless Dummy mode, seamlessly fetch the next combo wave when the queue is exhausted
      if (
        dummyModeRef.current &&
        continuousLoopRef.current &&
        simulation &&
        eventCursor >= eventsQueue.length &&
        onRequestNextWaveRef.current
      ) {
        const nextBatch = onRequestNextWaveRef.current();
        if (nextBatch && nextBatch.length > 0) {
          eventsQueue.push(...nextBatch);
        }
      }

      if (simulation && isPlayingRef.current && cutsceneTimer <= 0 && eventCursor < eventsQueue.length) {
        const nextEv = eventsQueue[eventCursor];
        const allowedPhase = Math.max(1, currentPhases);
        if (nextEv.phaseIndex < allowedPhase && clock >= (eventCursor + 0.25) * eventInterval) {
          const isA = nextEv.attackerSide === 'A';
          const atkIdx = Math.min(nextEv.attackerIdx, (isA ? countA : countB) - 1);
          const defIdx = Math.min(nextEv.targetIdx, (isA ? countB : countA) - 1);
          const atkRig = isA ? rigsA[atkIdx] : rigsB[atkIdx];
          const defRig = isA ? rigsB[defIdx] : rigsA[defIdx];
          const atkFighter = isA ? teamA[atkIdx] : teamB[atkIdx];
          const defFighter = isA ? teamB[defIdx] : teamA[defIdx];

          if (
            nextEv.isUltimate &&
            cutscenesEnabledRef.current &&
            cutsceneShownForIdx !== eventCursor &&
            !reducedMotion
          ) {
            cutsceneShownForIdx = eventCursor;
            cutsceneTimer = speedRef.current === 2 ? 0.65 : 1.08;
            skipCutsceneRef.current = false;
            playCutsceneSfx(combatSfxRef.current, soundVolumeRef.current);
            const sideColor = isA
              ? isDarkRef.current
                ? '#e05656'
                : '#a42c2d'
              : isDarkRef.current
                ? '#5398db'
                : '#1e5274';
            setActiveCutscene({
              attacker: atkFighter,
              abilityName: nextEv.moveLabel,
              line: nextEv.ultCutsceneLine || `${atkFighter.shortLabel} unleashes an Ultimate strike!`,
              side: nextEv.attackerSide,
              aura: getSigilAuraColor(nextEv.sigil, sideColor, Boolean(nextEv.isBlefiare)),
            });
            updateCaption(`ULTIMATE CUTSCENE · ${atkFighter.name}: "${nextEv.moveLabel}"`);
          } else {
            const isLastEvent = !continuousLoopRef.current && eventCursor === eventsQueue.length - 1;
            triggerSignatureStrike(nextEv, atkRig, defRig, defFighter, isA, isLastEvent);

            const slotTag = nextEv.abilitySlot ? `[${nextEv.abilitySlot.toUpperCase()}] ` : '';
            const reactTag = nextEv.loreReaction ? ` · ${nextEv.loreReaction}` : '';
            const dmgSummary = nextEv.dodged
              ? 'DODGED'
              : nextEv.statusTag === 'BANISHED'
                ? 'BANISHED'
                : nextEv.damagePct === 0
                  ? 'BLOCKED'
                  : dummyModeRef.current && nextEv.damageVal !== undefined
                    ? `-${nextEv.damageVal} DMG`
                    : `-${nextEv.damagePct}%`;
            updateCaption(
              `${nextEv.attackerName} uses ${slotTag}${nextEv.moveLabel} on ${nextEv.targetName} (${dmgSummary}${nextEv.healPct ? ` · +${nextEv.healPct}% HP` : ''})${reactTag}`
            );
            eventCursor += 1;
          }
        }
      }

      if (simulation && currentPhases >= 4 && eventCursor >= eventsQueue.length && !continuousLoopRef.current) {
        if (!dummyModeRef.current) {
          if (simulation.winnerSide === 'A') {
            rigsB.forEach((r) => {
              r.hp = 0;
              r.hpVal = 0;
            });
          } else {
            rigsA.forEach((r) => {
              r.hp = 0;
              r.hpVal = 0;
            });
          }
          updateCaption(`Victory Sealed: ${simulation.winner.name} dominates ${simulation.rng.arenaCondition}!`);
        } else {
          updateCaption(`Sandbox Sequence Complete — ${teamA[0]?.shortLabel || 'Fighter'} kit tested; Dummy remains unbroken.`);
        }
      }

      const updateRig = (rig: FighterRig, fighter: Combatant) => {
        if (Math.hypot(rig.vx, rig.vy) > 2.2 || rig.dashTimer > 0) {
          rig.trail.push({ x: rig.x, y: rig.y, alpha: 0.55, tilt: rig.tilt });
          if (rig.trail.length > 8) rig.trail.shift();
        }
        for (let i = rig.trail.length - 1; i >= 0; i--) {
          rig.trail[i].alpha -= dtRaw * 2.8;
          if (rig.trail[i].alpha <= 0) rig.trail.splice(i, 1);
        }

        if (rig.dashTimer > 0) {
          rig.dashTimer = Math.max(0, rig.dashTimer - simDt);
          rig.x += (rig.dashTargetX - rig.x) * Math.min(1, simDt * 24);
          rig.y += (rig.dashTargetY - rig.y) * Math.min(1, simDt * 24);
        } else {
          rig.x += rig.vx * (simDt * 60);
          rig.y += rig.vy * (simDt * 60);
          rig.vx *= Math.pow(0.84, simDt * 60);
          rig.vy *= Math.pow(0.84, simDt * 60);

          const targetY = rig.isBanished
            ? -90
            : rig.hp <= 0
              ? rig.homeY + 14
              : rig.homeY + rig.hoverOffset;
          const targetX = rig.isBanished
            ? rig.homeX + (rig.side === 'A' ? -120 : 120)
            : rig.hp <= 0
              ? rig.homeX + (rig.side === 'A' ? -24 : 24)
              : rig.homeX;
          rig.x += (targetX - rig.x) * Math.min(1, simDt * 8.5);
          rig.y += (targetY - rig.y) * Math.min(1, simDt * 8.5);
        }

        rig.spinAngle += rig.spinVel * simDt;
        rig.spinVel *= Math.pow(0.9, simDt * 60);
        if (Math.abs(rig.spinVel) < 0.25) {
          rig.spinAngle *= Math.pow(0.82, simDt * 60);
        }
        rig.hoverOffset += (0 - rig.hoverOffset) * Math.min(1, dtRaw * 2.4);

        rig.hp = Math.max(0, Math.min(100, rig.hp));
        rig.displayHp += (rig.hp - rig.displayHp) * Math.min(1, dtRaw * 14);
        rig.burnHp += (rig.hp - rig.burnHp) * Math.min(1, dtRaw * 3.2);
        rig.flash = Math.max(0, rig.flash - dtRaw * 4);
        const targetScale = rig.isGiant ? 1.24 : 1;
        rig.scale += (targetScale - rig.scale) * Math.min(1, dtRaw * 8);
        rig.tilt += (0 - rig.tilt) * Math.min(1, dtRaw * 10);

        rig.hideSeekTimer = Math.max(0, rig.hideSeekTimer - dtRaw);
        if (rig.hideSeekTimer <= 0 && rig.isBlended) {
          rig.isBlended = false;
        }
        rig.glitchTimer = Math.max(0, rig.glitchTimer - dtRaw);

        const targetAlpha = rig.isBanished ? 0.08 : rig.isBlended || rig.hideSeekTimer > 0 ? 0.24 : 1;
        rig.alpha += (targetAlpha - rig.alpha) * Math.min(1, dtRaw * 5);

        rig.shieldTimer = Math.max(0, rig.shieldTimer - dtRaw);
        rig.repairArmsTimer = Math.max(0, rig.repairArmsTimer - dtRaw);
        rig.smokeAuraTimer = Math.max(0, rig.smokeAuraTimer - dtRaw);
        rig.blefiareTimer = Math.max(0, rig.blefiareTimer - dtRaw);
        rig.dodgeAfterimageTimer = Math.max(0, rig.dodgeAfterimageTimer - dtRaw);
        rig.mimicTimer = Math.max(0, rig.mimicTimer - dtRaw);
        rig.statusTimer = Math.max(0, rig.statusTimer - dtRaw);
        if (rig.mimicTimer <= 0) {
          rig.mimicSigil = undefined;
          rig.mimicColor = undefined;
        }
        rig.orbitPhase += dtRaw * (Math.max(25, fighter.stats.mobility) * 0.032);
      };

      teamA.forEach((f, i) => updateRig(rigsA[i], f));
      teamB.forEach((f, i) => updateRig(rigsB[i], f));

      shake = Math.max(0, shake - dtRaw * 28);
      impactFlash = Math.max(0, impactFlash - dtRaw * 4.5);
      invertFlash = Math.max(0, invertFlash - dtRaw * 3.5);
      comboFade = Math.max(0, comboFade - dtRaw);
      camZoom += (1 - camZoom) * Math.min(1, dtRaw * 5.2);
      camFocusX += (width / 2 - camFocusX) * Math.min(1, dtRaw * 4.5);
      camFocusY += (height / 2 - camFocusY) * Math.min(1, dtRaw * 4.5);

      for (let i = projectiles.length - 1; i >= 0; i--) {
        projectiles[i].progress += simDt * projectiles[i].speed;
        if (projectiles[i].progress >= 1) projectiles.splice(i, 1);
      }
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * (simDt * 60);
        p.y += p.vy * (simDt * 60);
        p.vy += (p.gravity ?? 0.08) * (simDt * 60);
        p.life -= simDt * p.decay;
        if (p.life <= 0) particles.splice(i, 1);
      }
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const s = shockwaves[i];
        s.radius += (s.maxRadius - s.radius) * Math.min(1, simDt * 12);
        s.life -= simDt * 2.4;
        if (s.life <= 0) shockwaves.splice(i, 1);
      }
      for (let i = slashes.length - 1; i >= 0; i--) {
        slashes[i].life -= simDt * 3.4;
        if (slashes[i].life <= 0) slashes.splice(i, 1);
      }
      for (let i = beams.length - 1; i >= 0; i--) {
        beams[i].life -= simDt * 3.2;
        if (beams[i].life <= 0) beams.splice(i, 1);
      }
      for (let i = scanCones.length - 1; i >= 0; i--) {
        scanCones[i].life -= simDt * 1.9;
        if (scanCones[i].life <= 0) scanCones.splice(i, 1);
      }
      for (let i = holoMines.length - 1; i >= 0; i--) {
        holoMines[i].life -= simDt * 1.5;
        if (holoMines[i].life <= 0) holoMines.splice(i, 1);
      }
      for (let i = sigilVfx.length - 1; i >= 0; i--) {
        sigilVfx[i].life -= simDt * 1.35;
        if (sigilVfx[i].life <= 0) sigilVfx.splice(i, 1);
      }
      for (let i = floatTexts.length - 1; i >= 0; i--) {
        const f = floatTexts[i];
        f.y += f.vy * simDt;
        f.life -= simDt * 1.05;
        if (f.life <= 0) floatTexts.splice(i, 1);
      }
      for (let i = craters.length - 1; i >= 0; i--) {
        craters[i].alpha -= dtRaw * 0.08;
        if (craters[i].alpha <= 0) craters.splice(i, 1);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const shakeX = shake > 0 ? (Math.random() - 0.5) * shake : 0;
      const shakeY = shake > 0 ? (Math.random() - 0.5) * shake : 0;

      ctx.save();
      ctx.translate(width / 2 + shakeX, height / 2 + shakeY);
      ctx.scale(camZoom, camZoom);
      ctx.translate(-camFocusX, -camFocusY);

      drawArenaEnvironment(simulation?.rng.arenaCondition || 'Proving Ground', dark, nowSec);

      craters.forEach((cr) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, cr.alpha);
        ctx.strokeStyle = cr.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(cr.x, cr.y, cr.radius, cr.radius * 0.32, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });

      scanCones.forEach((sc) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, sc.life * 0.32);
        ctx.fillStyle = sc.color;
        ctx.beginPath();
        ctx.moveTo(sc.x, sc.y);
        const baseAng = sc.dir > 0 ? 0 : Math.PI;
        ctx.arc(sc.x, sc.y, sc.radius, baseAng - 0.42, baseAng + 0.42);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = sc.color;
        ctx.globalAlpha = Math.max(0, sc.life * 0.75);
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      });

      holoMines.forEach((hm) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, hm.life * 0.85);
        ctx.strokeStyle = hm.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(hm.x, hm.y, hm.size, hm.size * 0.45, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#cffafe';
        ctx.beginPath();
        ctx.arc(hm.x, hm.y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      sigilVfx.forEach((vx) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, vx.life));
        if (vx.type === 'toxic_pool' || vx.type === 'gravity_well') {
          ctx.fillStyle = vx.color;
          ctx.globalAlpha = Math.max(0, vx.life * 0.32);
          ctx.beginPath();
          ctx.ellipse(vx.x, vx.y, vx.size, vx.size * 0.34, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = vx.color;
          ctx.globalAlpha = Math.max(0, vx.life * 0.75);
          ctx.lineWidth = 2;
          ctx.stroke();
          if (vx.type === 'gravity_well') {
            ctx.beginPath();
            ctx.ellipse(vx.x, vx.y - 16, vx.size * 0.72, vx.size * 0.24, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
        } else if (vx.type === 'thermal_halo') {
          ctx.strokeStyle = vx.color;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(vx.x, vx.y, vx.size, vx.size * 0.36, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = vx.color;
          ctx.globalAlpha = Math.max(0, vx.life * 0.26);
          ctx.fill();
        } else if (vx.type === 'solar_aura') {
          for (let r = 0; r < 2; r++) {
            const rad = vx.size * (0.4 + vx.life * 0.6) * (r === 0 ? 1 : 0.65);
            ctx.strokeStyle = vx.color;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(vx.x, vx.y, rad, nowSec * 5 + r, nowSec * 5 + r + Math.PI * 1.4);
            ctx.stroke();
          }
        } else if (vx.type === 'speaker_ring') {
          ctx.strokeStyle = vx.color;
          ctx.lineWidth = 2;
          const nodes = 16;
          for (let n = 0; n < nodes; n++) {
            const ang = (n * Math.PI * 2) / nodes + nowSec * 3;
            const px = vx.x + Math.cos(ang) * vx.size;
            const py = vx.y + Math.sin(ang) * vx.size * 0.75;
            ctx.fillStyle = n % 2 === 0 ? '#38bdf8' : '#e0f2fe';
            ctx.beginPath();
            ctx.arc(px, py, 3, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (vx.type === 'pocket_portal') {
          ctx.strokeStyle = vx.color;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.ellipse(vx.x, vx.y, vx.size * 0.55, vx.size * 0.9, 0.3, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = 'rgba(244,63,94,0.28)';
          ctx.fill();
        } else if (vx.type === 'pentagram_hell') {
          ctx.strokeStyle = vx.color;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(vx.x, vx.y, vx.size, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          for (let p = 0; p < 5; p++) {
            const ang = ((p * 2) % 5) * ((Math.PI * 2) / 5) - Math.PI / 2 + nowSec;
            const px = vx.x + Math.cos(ang) * vx.size * 0.92;
            const py = vx.y + Math.sin(ang) * vx.size * 0.92;
            if (p === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.stroke();
        } else if (vx.type === 'weapon_slash') {
          const wLabel = (vx.label || '').toLowerCase();
          const d = vx.dir || 1;
          ctx.strokeStyle = vx.color;
          ctx.fillStyle = vx.color;
          ctx.lineWidth = 3.5;
          if (wLabel.includes('scythe')) {
            ctx.beginPath();
            ctx.arc(vx.x, vx.y, vx.size * 0.85, -1.2, 1.4);
            ctx.stroke();
          } else if (wLabel.includes('spear')) {
            ctx.beginPath();
            ctx.moveTo(vx.x - d * vx.size, vx.y + 14);
            ctx.lineTo(vx.x + d * vx.size, vx.y - 14);
            ctx.stroke();
          } else {
            ctx.beginPath();
            ctx.arc(vx.x, vx.y, 26, 0, Math.PI * 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(vx.x - 34, vx.y);
            ctx.lineTo(vx.x + 34, vx.y);
            ctx.moveTo(vx.x, vx.y - 34);
            ctx.lineTo(vx.x, vx.y + 34);
            ctx.stroke();
          }
        } else if (vx.type === 'chess_pillar' || vx.type === 'banish_pillar') {
          const g = ctx.createLinearGradient(vx.x, vx.y - 200, vx.x, vx.y + 30);
          g.addColorStop(0, 'transparent');
          g.addColorStop(0.5, vx.color);
          g.addColorStop(1, 'transparent');
          ctx.fillStyle = g;
          ctx.globalAlpha = Math.max(0, vx.life * 0.45);
          ctx.fillRect(vx.x - vx.size * 0.45, vx.y - 200, vx.size * 0.9, 230);
        } else if (vx.type === 'smoke_cloud') {
          for (let k = 0; k < 5; k++) {
            const ox = Math.cos(k * 1.2 + vx.life) * vx.size * 0.45;
            const oy = Math.sin(k * 1.7) * vx.size * 0.3;
            ctx.fillStyle = dark ? 'rgba(16,185,129,0.25)' : 'rgba(16,185,129,0.28)';
            ctx.beginPath();
            ctx.arc(vx.x + ox, vx.y + oy, vx.size * 0.42, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (vx.type === 'rift_shard') {
          ctx.strokeStyle = vx.color;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(vx.x, vx.y - vx.size * 0.6);
          ctx.lineTo(vx.x + vx.size * 0.35, vx.y);
          ctx.lineTo(vx.x, vx.y + vx.size * 0.6);
          ctx.lineTo(vx.x - vx.size * 0.35, vx.y);
          ctx.closePath();
          ctx.stroke();
        } else if (vx.type === 'loop_ring') {
          ctx.strokeStyle = vx.color;
          ctx.lineWidth = 3;
          ctx.setLineDash([10, 6]);
          ctx.beginPath();
          ctx.arc(vx.x, vx.y, vx.size, nowSec * 4, nowSec * 4 + Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        } else if (vx.type === 'heal_aura') {
          ctx.strokeStyle = vx.color;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(vx.x, vx.y, vx.size * (1.2 - vx.life * 0.25), 0, Math.PI * 2);
          ctx.stroke();
        } else if (vx.type === 'watch_dial') {
          ctx.strokeStyle = vx.color;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(vx.x, vx.y, vx.size, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(vx.x, vx.y);
          ctx.lineTo(vx.x + Math.cos(nowSec * 22) * vx.size * 0.78, vx.y + Math.sin(nowSec * 22) * vx.size * 0.78);
          ctx.stroke();
        } else if (vx.type === 'decoy' && vx.sigil) {
          ctx.strokeStyle = vx.color;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(vx.x, vx.y, vx.size, 0, Math.PI * 2);
          ctx.stroke();
          drawCanvasSigil(ctx, vx.sigil, vx.x, vx.y, vx.size, vx.color);
        }
        ctx.restore();
      });

      const drawFighter = (fighter: Combatant, rig: FighterRig, total: number) => {
        const isDummy = fighter.id === 'training_dummy';
        const bob = isDummy ? 0 : rig.hp > 0 ? Math.sin(nowSec * 3.4 + rig.orbitPhase) * 3.5 : 0;
        const fx = rig.x;
        const fy = rig.y + bob;
        const isA = rig.side === 'A';
        const isDown = !isDummy && rig.hp <= 0;
        const isBlefiareActive = rig.blefiareTimer > 0;
        const basePrimary = isDummy
          ? dark
            ? '#94a3b8'
            : '#475569'
          : isBlefiareActive
            ? '#38bdf8'
            : isA
              ? dark
                ? '#e05656'
                : '#a42c2d'
              : dark
                ? '#5398db'
                : '#1e5274';
        const primary = rig.mimicColor || basePrimary;
        const activeSigil = rig.mimicSigil || fighter.sigil;
        const aura = getSigilAuraColor(activeSigil, primary, isBlefiareActive);
        const baseRadius = total >= 5 ? 18 : total >= 3 ? 21 : total === 2 ? 25 : 31;

        rig.trail.forEach((tr) => {
          ctx.save();
          ctx.globalAlpha = Math.max(0, tr.alpha * (rig.dodgeAfterimageTimer > 0 ? 0.65 : 0.4));
          ctx.beginPath();
          ctx.arc(tr.x, tr.y, baseRadius * 0.9, 0, Math.PI * 2);
          ctx.fillStyle = rig.dodgeAfterimageTimer > 0 ? '#38bdf8' : aura;
          ctx.fill();
          ctx.restore();
        });

        // Anti-Zero RGB Glitch Clones
        if (!isDown && rig.glitchTimer > 0) {
          [
            { dx: -7, dy: 2, col: '#22d3ee' },
            { dx: 7, dy: -2, col: '#f43f5e' },
          ].forEach((cl) => {
            ctx.save();
            ctx.globalAlpha = 0.45 * rig.glitchTimer;
            ctx.strokeStyle = cl.col;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(fx + cl.dx, fy + cl.dy, baseRadius, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          });
        }

        // Don Claire Blend + Hide & Seek Shimmer Rings
        if (!isDown && (rig.isBlended || rig.hideSeekTimer > 0)) {
          ctx.save();
          ctx.strokeStyle = '#fda4af';
          ctx.globalAlpha = 0.35 + Math.sin(nowSec * 9) * 0.15;
          ctx.setLineDash([4, 5]);
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(fx, fy, baseRadius * 1.38, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }

        ctx.fillStyle = dark ? 'rgba(0,0,0,0.42)' : 'rgba(19,27,24,0.14)';
        ctx.beginPath();
        ctx.ellipse(fx, rig.homeY + 34, baseRadius * 0.92, 7.5, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(rig.tilt + rig.spinAngle);
        ctx.scale(rig.scale, rig.scale);
        ctx.globalAlpha = isDown ? 0.35 : rig.dodgeAfterimageTimer > 0 ? 0.68 : rig.alpha;

        if (!isDown && rig.repairArmsTimer > 0) {
          ctx.save();
          ctx.strokeStyle = '#34d399';
          ctx.lineWidth = 3;
          [-1, 1].forEach((s) => {
            ctx.beginPath();
            ctx.moveTo(0, -4);
            ctx.lineTo(s * (baseRadius + 16), -18);
            ctx.lineTo(s * (baseRadius + 10), -30);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(0, 6);
            ctx.lineTo(s * (baseRadius + 18), 10);
            ctx.lineTo(s * (baseRadius + 12), 24);
            ctx.stroke();
          });
          ctx.restore();
        }

        if (!isDown && rig.smokeAuraTimer > 0) {
          ctx.save();
          ctx.fillStyle = 'rgba(16,185,129,0.24)';
          for (let k = 0; k < 4; k++) {
            const ang = nowSec * 5 + (k * Math.PI) / 2;
            ctx.beginPath();
            ctx.arc(Math.cos(ang) * baseRadius * 0.9, Math.sin(ang) * baseRadius * 0.7, 13, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        if (!isDown && isBlefiareActive) {
          ctx.save();
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 3;
          ctx.globalAlpha = 0.78;
          ctx.beginPath();
          ctx.arc(0, 0, baseRadius * 1.46 + Math.sin(nowSec * 12) * 3, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        if (!isDown && !isDummy) {
          const haloPulse = 1 + Math.sin(nowSec * 5 + rig.orbitPhase) * 0.08;
          ctx.strokeStyle = aura;
          ctx.globalAlpha = 0.28 * rig.alpha;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, baseRadius * 1.28 * haloPulse, 0, Math.PI * 2);
          ctx.stroke();

          for (let n = 0; n < 3; n++) {
            const ang = rig.orbitPhase + (n * Math.PI * 2) / 3;
            const ox = Math.cos(ang) * (baseRadius * 1.32);
            const oy = Math.sin(ang) * (baseRadius * 0.65);
            ctx.fillStyle = aura;
            ctx.globalAlpha = 0.72 * rig.alpha;
            ctx.beginPath();
            ctx.arc(ox, oy, 2.8, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = rig.alpha;
        }

        if (!isDown && rig.shieldTimer > 0) {
          ctx.strokeStyle = fighter.id === 'syphron' ? '#34d399' : '#fbbf24';
          ctx.lineWidth = 2.5;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.arc(0, 0, baseRadius * 1.48, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        ctx.beginPath();
        ctx.arc(0, 0, baseRadius, 0, Math.PI * 2);
        ctx.fillStyle = rig.flash > 0.2 ? '#fef08a' : dark ? '#16221e' : '#ffffff';
        ctx.fill();
        ctx.lineWidth = 3.2;
        ctx.strokeStyle = primary;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(0, 0, baseRadius - 4.5, 0, Math.PI * 2);
        ctx.lineWidth = 1;
        ctx.strokeStyle = aura;
        ctx.stroke();

        drawCanvasSigil(ctx, activeSigil, 0, 0, baseRadius, rig.flash > 0.2 ? '#131b18' : primary);

        if (
          !dummyModeRef.current &&
          !continuousLoopRef.current &&
          simulation &&
          currentPhases >= 4 &&
          eventCursor >= eventsQueue.length &&
          simulation.winnerSide === rig.side
        ) {
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(0, 0, baseRadius + 9, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();

        ctx.save();
        ctx.globalAlpha = isDown ? 0.45 : 1;
        ctx.font = '700 11px "Manrope", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = dark ? '#f2efe9' : '#131b18';
        ctx.fillText(isBlefiareActive ? 'Blefiare (Fifiare)' : fighter.shortLabel, fx, fy - baseRadius - 24);

        const barW = total >= 5 ? 54 : total >= 3 ? 62 : 78;
        const barH = 5.5;
        const bx = fx - barW / 2;
        const by = fy - baseRadius - 18;
        ctx.fillStyle = dark ? '#293832' : '#cfd9d4';
        ctx.fillRect(bx, by, barW, barH);
        if (isDummy) {
          ctx.fillStyle = '#36986d';
          ctx.fillRect(bx, by, barW, barH);
        } else {
          ctx.fillStyle = '#fbbf24';
          ctx.fillRect(bx, by, (barW * Math.max(0, Math.min(100, rig.burnHp))) / 100, barH);
          ctx.fillStyle = rig.displayHp > 45 ? '#36986d' : rig.displayHp > 20 ? '#dfa53a' : '#e05656';
          ctx.fillRect(bx, by, (barW * Math.max(0, Math.min(100, rig.displayHp))) / 100, barH);
        }

        const ultY = by + barH + 2;
        ctx.fillStyle = dark ? '#1a2722' : '#e3eae6';
        ctx.fillRect(bx, ultY, barW, 3);
        ctx.fillStyle = isBlefiareActive ? '#38bdf8' : rig.ultCharge >= 100 ? '#f59e0b' : '#eab308';
        ctx.fillRect(bx, ultY, (barW * Math.max(0, Math.min(100, isDummy ? 0 : rig.ultCharge))) / 100, 3);

        if (!isDummy) {
          const pipsCount = Math.max(1, rig.chargedEvery);
          const pipGap = 6;
          const pipStartX = fx - ((pipsCount - 1) * pipGap) / 2;
          const pipY = fy + baseRadius + 6;
          for (let p = 0; p < pipsCount; p++) {
            const lit = p < rig.basicStack;
            ctx.beginPath();
            ctx.arc(pipStartX + p * pipGap, pipY, 2.2, 0, Math.PI * 2);
            ctx.fillStyle = lit ? '#38bdf8' : dark ? '#394d45' : '#b2c1ba';
            ctx.fill();
          }
        }

        ctx.font = '600 9px "IBM Plex Mono", monospace';
        ctx.fillStyle = dark ? '#c0cbc6' : '#43534d';
        const roleTag = isDummy ? 'TARGET' : ROLE_META[fighter.role].label.toUpperCase();
        ctx.fillText(
          isDummy ? 'DUMMY · ∞ UNBREAKABLE' : `${roleTag} · ${Math.max(0, Math.round(rig.hpVal))}/${rig.maxHp}`,
          fx,
          fy + baseRadius + 18
        );

        if (rig.statusTag && rig.statusTimer > 0) {
          ctx.globalAlpha = Math.min(1, rig.statusTimer);
          ctx.font = '800 9px "IBM Plex Mono", monospace';
          ctx.fillStyle =
            rig.statusTag === 'DODGED' || rig.statusTag === 'BLEFIARE' || rig.statusTag === 'HIDE & SEEK'
              ? '#38bdf8'
              : '#fbbf24';
          ctx.fillText(`[${rig.statusTag}]`, fx, fy - baseRadius - 36);
        }
        ctx.restore();
      };

      teamA.forEach((f, idx) => drawFighter(f, rigsA[idx], countA));
      teamB.forEach((f, idx) => drawFighter(f, rigsB[idx], countB));

      beams.forEach((bm) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, bm.life);
        ctx.lineCap = 'round';
        ctx.strokeStyle = bm.color;
        ctx.lineWidth = bm.width * bm.life;
        ctx.beginPath();
        ctx.moveTo(bm.x0, bm.y0);
        if (bm.whipMode) {
          const segs = 8;
          for (let s = 1; s < segs; s++) {
            const t = s / segs;
            const amp = bm.whipMode === 'shock' ? 24 : 18;
            const wave =
              bm.whipMode === 'shock'
                ? (Math.random() - 0.5) * amp
                : Math.sin(t * Math.PI * 3 + nowSec * 16) * amp;
            ctx.lineTo(bm.x0 + (bm.x1 - bm.x0) * t, bm.y0 + (bm.y1 - bm.y0) * t + wave);
          }
        } else if (bm.jagged) {
          const segs = 5;
          for (let s = 1; s < segs; s++) {
            const t = s / segs;
            ctx.lineTo(
              bm.x0 + (bm.x1 - bm.x0) * t + (Math.random() - 0.5) * 26,
              bm.y0 + (bm.y1 - bm.y0) * t + (Math.random() - 0.5) * 26
            );
          }
        }
        ctx.lineTo(bm.x1, bm.y1);
        ctx.stroke();

        ctx.strokeStyle = bm.coreColor;
        ctx.lineWidth = Math.max(1.5, bm.width * 0.42 * bm.life);
        ctx.stroke();
        ctx.restore();
      });

      projectiles.forEach((pr) => {
        const px = pr.x0 + (pr.x1 - pr.x0) * pr.progress;
        const py = pr.y0 + (pr.y1 - pr.y0) * pr.progress - Math.sin(pr.progress * Math.PI) * pr.arcHeight;
        ctx.save();
        ctx.strokeStyle = pr.color;
        ctx.fillStyle = pr.color;
        if (pr.kind === 'bullet' || pr.kind === 'sword' || pr.kind === 'dagger') {
          ctx.lineWidth = pr.kind === 'sword' ? 4.5 : pr.kind === 'dagger' ? 3.5 : 2.8;
          ctx.beginPath();
          ctx.moveTo(px - (pr.x1 - pr.x0) * 0.11, py - (pr.y1 - pr.y0) * 0.11);
          ctx.lineTo(px, py);
          ctx.stroke();
        } else if (pr.kind === 'meteor') {
          ctx.beginPath();
          ctx.arc(px, py, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(px, py, 4.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(px, py, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        ctx.restore();
      });

      slashes.forEach((sl) => {
        ctx.save();
        ctx.translate(sl.x, sl.y);
        ctx.rotate(sl.angle);
        ctx.globalAlpha = Math.max(0, sl.life);
        ctx.strokeStyle = sl.color;
        ctx.lineWidth = sl.width * sl.life;
        ctx.lineCap = 'round';
        ctx.beginPath();
        if (sl.iaidoLine) {
          ctx.moveTo(-sl.length * 0.65, 0);
          ctx.lineTo(sl.length * 0.65, 0);
        } else {
          ctx.moveTo(-sl.length / 2, 0);
          ctx.quadraticCurveTo(0, -16, sl.length / 2, 0);
        }
        ctx.stroke();
        ctx.restore();
      });

      shockwaves.forEach((sw) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, sw.life);
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = sw.lineWidth * sw.life;
        ctx.beginPath();
        if (sw.ellipseRatio) {
          ctx.ellipse(sw.x, sw.y, sw.radius, sw.radius * sw.ellipseRatio, 0, 0, Math.PI * 2);
        } else {
          ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        }
        ctx.stroke();
        ctx.restore();
      });

      particles.forEach((p) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      floatTexts.forEach((f) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, f.life);
        ctx.font = f.isFinisher
          ? '800 17px "IBM Plex Mono", monospace'
          : f.isCrit
            ? '800 14px "IBM Plex Mono", monospace'
            : '700 12px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.lineWidth = 3;
        ctx.strokeStyle = dark ? '#0e1613' : '#ffffff';
        ctx.strokeText(f.text, f.x, f.y);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x, f.y);
        ctx.restore();
      });

      if (impactFlash > 0) {
        ctx.fillStyle = `rgba(254, 240, 138, ${impactFlash * 0.28})`;
        ctx.fillRect(0, 0, width, height);
      }

      if (invertFlash > 0) {
        ctx.fillStyle = `rgba(168, 85, 247, ${invertFlash * 0.22})`;
        ctx.fillRect(0, 0, width, height);
      }

      ctx.restore();

      const avgHpA = rigsA.reduce((s, r) => s + r.displayHp, 0) / countA;
      const avgBurnA = rigsA.reduce((s, r) => s + r.burnHp, 0) / countA;
      const avgHpB = rigsB.reduce((s, r) => s + r.displayHp, 0) / countB;
      const avgBurnB = rigsB.reduce((s, r) => s + r.burnHp, 0) / countB;

      const hudW = 310;
      const hudH = 10;
      const hudY = 18;

      ctx.fillStyle = dark ? 'rgba(22,34,30,0.85)' : 'rgba(255,255,255,0.85)';
      ctx.fillRect(28, hudY, hudW, hudH);
      ctx.fillStyle = '#fbbf24';
      const burnWA = (hudW * avgBurnA) / 100;
      ctx.fillRect(28 + (hudW - burnWA), hudY, burnWA, hudH);
      ctx.fillStyle = dark ? '#e05656' : '#a42c2d';
      const fillWA = (hudW * avgHpA) / 100;
      ctx.fillRect(28 + (hudW - fillWA), hudY, fillWA, hudH);

      const rightStart = width - 28 - hudW;
      ctx.fillStyle = dark ? 'rgba(22,34,30,0.85)' : 'rgba(255,255,255,0.85)';
      ctx.fillRect(rightStart, hudY, hudW, hudH);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(rightStart, hudY, (hudW * avgBurnB) / 100, hudH);
      ctx.fillStyle = dark ? '#5398db' : '#1e5274';
      ctx.fillRect(rightStart, hudY, (hudW * avgHpB) / 100, hudH);

      ctx.fillStyle = dark ? '#16221e' : '#ffffff';
      ctx.strokeStyle = dark ? '#394d45' : '#cfd9d4';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(width / 2 - 48, 10, 96, 26, 7);
      ctx.fill();
      ctx.stroke();

      ctx.font = '700 11px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = dark ? '#dfa53a' : '#8c5e14';
      const centerTag = dummyModeRef.current
        ? continuousLoopRef.current
          ? isPlayingRef.current
            ? '∞ ENDLESS'
            : 'PAUSED'
          : !simulation
            ? 'SANDBOX'
            : eventCursor >= eventsQueue.length
              ? 'COMPLETE'
              : 'TESTING'
        : !simulation
          ? 'READY'
          : currentPhases >= 4 && eventCursor >= eventsQueue.length
            ? 'K.O.'
            : `PHASE 0${Math.max(1, currentPhases)}`;
      ctx.fillText(centerTag, width / 2, 23);

      if (comboFade > 0 && comboCount >= 2 && comboSide) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, comboFade);
        ctx.font = '800 15px "Bricolage Grotesque", sans-serif';
        ctx.textAlign = comboSide === 'A' ? 'left' : 'right';
        ctx.fillStyle = comboSide === 'A' ? '#f87171' : '#60a5fa';
        ctx.fillText(`${comboCount}x COMBO!`, comboSide === 'A' ? 30 : width - 30, 48);
        ctx.restore();
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [replayNonce, simulation, simulationKey, teamSig]);

  return (
    <div className="board-card rounded-2xl overflow-hidden border border-[#cfd9d4] dark:border-[#293832] flex flex-col">
      <div className="px-5 py-3.5 border-b border-[#cfd9d4] dark:border-[#293832] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5 min-w-0">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#28664b] dark:text-[#36986d]">
            {dummyMode
              ? continuousLoop
                ? 'Training Dummy Sandbox · Indefinite Assault'
                : 'Training Dummy Sandbox · 0 Retaliation'
              : `Animated Fight Stage · ${teamA.length}v${teamB.length}`}
          </span>
          <p className="text-xs text-[#43534d] dark:text-[#c0cbc6] truncate" aria-live="polite">
            {activeCaption}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            aria-pressed={cutscenesEnabled}
            onClick={onToggleCutscenes}
            title="Toggle full-stage Ultimate Cutscene overlays"
            className={`min-h-[34px] px-3 py-1 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              cutscenesEnabled
                ? 'border-[#dfca9e] bg-[#faf3e4] text-[#8c5e14] dark:border-[#dfa53a]/40 dark:bg-[#dfa53a]/15 dark:text-[#dfa53a]'
                : 'border-[#cfd9d4] dark:border-[#293832] bg-[#eef2f0] dark:bg-[#1e2c27] text-[#43534d] dark:text-[#c0cbc6]'
            }`}
          >
            <Clapperboard className="w-3.5 h-3.5" aria-hidden="true" />
            Cutscene: {cutscenesEnabled ? 'On' : 'Off'}
          </button>

          <button
            type="button"
            disabled={!simulation}
            onClick={() => setIsPlaying((p) => !p)}
            className="min-h-[34px] px-3 py-1 rounded-lg border border-[#cfd9d4] dark:border-[#293832] bg-[#eef2f0] dark:bg-[#1e2c27] text-xs font-semibold text-[#131b18] dark:text-[#f2efe9] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            {isPlaying ? (
              <Pause className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            {isPlaying ? 'Pause' : 'Play'}
          </button>

          <button
            type="button"
            disabled={!simulation}
            onClick={() => {
              setIsPlaying(true);
              setReplayNonce((n) => n + 1);
            }}
            className="min-h-[34px] px-3 py-1 rounded-lg border border-[#cfd9d4] dark:border-[#293832] bg-[#eef2f0] dark:bg-[#1e2c27] text-xs font-semibold text-[#131b18] dark:text-[#f2efe9] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Replay
          </button>

          <div
            className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-[#e3eae6] dark:bg-[#1e2c27] border border-[#cfd9d4] dark:border-[#293832]"
            role="group"
            aria-label="Animation playback speed"
          >
            {([0.5, 1, 2] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSpeed(s)}
                className={`min-h-[28px] px-2 rounded-md text-[11px] font-mono-label font-semibold cursor-pointer transition-colors ${
                  speed === s
                    ? 'bg-[#ffffff] dark:bg-[#16221e] text-[#131b18] dark:text-[#f2efe9] shadow-sm'
                    : 'text-[#43534d] dark:text-[#c0cbc6]'
                }`}
              >
                {s}x
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="relative w-full bg-[#e3eae6] dark:bg-[#0e1613] flex items-center justify-center overflow-hidden">
        <canvas
          ref={canvasRef}
          width={880}
          height={380}
          className="w-full max-w-[880px] h-auto block"
          aria-label="Animated 2D fight theater canvas"
        />

        {activeCutscene && (
          <div
            role="status"
            aria-live="assertive"
            className="absolute inset-0 z-20 bg-[#0b110f]/88 backdrop-blur-xs flex items-center justify-center p-4 sm:p-8"
          >
            <div
              className="absolute inset-x-0 top-0 h-5 bg-[#050807] border-b border-white/10"
              aria-hidden="true"
            />
            <div
              className="absolute inset-x-0 bottom-0 h-5 bg-[#050807] border-t border-white/10"
              aria-hidden="true"
            />
            <div className="relative w-full max-w-[660px] flex flex-col sm:flex-row items-center justify-between gap-5 px-5 py-4 rounded-2xl border border-white/15 bg-[#111a17]/95 shadow-2xl">
              <div className="flex items-center gap-4 min-w-0">
                <div
                  className="w-16 h-16 rounded-2xl border-2 flex items-center justify-center shrink-0 shadow-lg"
                  style={{
                    borderColor: activeCutscene.aura,
                    backgroundColor: 'rgba(14, 22, 19, 0.9)',
                  }}
                >
                  <FighterSigil
                    sigil={activeCutscene.attacker.sigil}
                    color={activeCutscene.aura}
                    size={36}
                  />
                </div>

                <div className="min-w-0 flex flex-col gap-1">
                  <div className="flex items-center gap-2 font-mono-label text-[10px] font-bold uppercase tracking-widest">
                    <span style={{ color: activeCutscene.aura }}>
                      {activeCutscene.side === 'A' ? 'Corner Alpha' : 'Corner Bravo'} · Ultimate Unleashed
                    </span>
                  </div>
                  <div className="font-headline font-extrabold text-xl sm:text-2xl text-[#f2efe9] leading-tight truncate">
                    {activeCutscene.attacker.name} — {activeCutscene.abilityName}
                  </div>
                  <p className="text-xs sm:text-sm italic text-[#d6dfdb]">
                    &ldquo;{activeCutscene.line}&rdquo;
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  skipCutsceneRef.current = true;
                  setActiveCutscene(null);
                }}
                className="min-h-[36px] px-3.5 py-1.5 rounded-lg border border-white/25 bg-white/10 text-xs font-semibold text-white hover:bg-white/20 transition-colors shrink-0 cursor-pointer"
              >
                Skip Cutscene
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
