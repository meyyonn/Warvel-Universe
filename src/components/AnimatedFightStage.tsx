import { useEffect, useRef, useState } from 'react';
import { FastForward, Film, Pause, Play, RotateCcw } from 'lucide-react';
import { ROLE_META } from '../data/warvelData';
import type { BattleSimulationResult, Combatant, FightKeyframeEvent, SigilType } from '../types/warvel';
import {
  ULT_FLAGS,
  ULT_TIMING,
  drawUltimate,
  ultEase,
  ultimateDim,
  ultimatePoseProgress,
  ultimateTimeScale,
  type UltCine,
} from './ultimateCinematics';

interface AnimatedFightStageProps {
  teamA: Combatant[];
  teamB: Combatant[];
  simulation: BattleSimulationResult | null;
  visiblePhases: number;
  simulationKey: number;
  isDark: boolean;
}

const CUTSCENE_KEY = 'warvel.cutscenes';

type AttackKind = 'punch' | 'kick' | 'slash' | 'cast' | 'ult';

interface FighterRig {
  side: 'A' | 'B';
  homeX: number;
  restX: number;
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
  isGiant: boolean;
  isBanished: boolean;
  shieldTimer: number;
  repairArmsTimer: number;
  smokeAuraTimer: number;
  mimicSigil?: SigilType;
  mimicColor?: string;
  mimicTimer: number;
  statusTag?: string;
  statusTimer: number;
  ultCharge: number;
  basicStack: number;
  chargedEvery: number;
  attackTimer: number;
  attackDur: number;
  attackKind: AttackKind;
  hitTimer: number;
  koProgress: number;
  stride: number;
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
    | 'watch_dial';
  x: number;
  y: number;
  life: number;
  color: string;
  size: number;
  sigil?: SigilType;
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
  kind: 'meteor' | 'coin' | 'bullet' | 'orb' | 'sword';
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
  'SPOTTED',
  'UNTOUCHABLE',
  'PALM HEAL',
  'POWER-UP',
  'FORCE FIELD',
  'REPAIR + ADAPT',
  'SMOKE VEIL',
  'SMOKE',
  'FLIGHT',
  'MIMIC',
  'EXPOSED',
  'IMPERSONATE',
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
  'SORCERY',
  'CHECKMATE',
  'AUTHORITY',
]);

const lerpN = (a: number, b: number, t: number) => a + (b - a) * t;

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
  } else if (sigil === 'inferno') {
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(r * 0.9, -r * 0.1, r * 0.55, r * 0.6);
    ctx.quadraticCurveTo(0, r * 1.05, -r * 0.55, r * 0.6);
    ctx.quadraticCurveTo(-r * 0.9, -r * 0.1, 0, -r);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, r * 0.3, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
  } else if (sigil === 'circuit') {
    ctx.strokeRect(-r * 0.4, -r * 0.4, r * 0.8, r * 0.8);
    ctx.moveTo(0, -r * 0.4);
    ctx.lineTo(0, -r);
    ctx.moveTo(0, r * 0.4);
    ctx.lineTo(0, r);
    ctx.moveTo(-r * 0.4, 0);
    ctx.lineTo(-r, 0);
    ctx.moveTo(r * 0.4, 0);
    ctx.lineTo(r, 0);
    ctx.stroke();
  } else if (sigil === 'speed') {
    ctx.moveTo(r * 0.2, -r);
    ctx.lineTo(-r * 0.5, r * 0.1);
    ctx.lineTo(r * 0.05, r * 0.1);
    ctx.lineTo(-r * 0.2, r);
    ctx.lineTo(r * 0.55, -r * 0.2);
    ctx.lineTo(0, -r * 0.2);
    ctx.closePath();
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

function getSigilAuraColor(sigil: SigilType, fallback: string): string {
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
    case 'inferno':
      return '#fb923c';
    case 'speed':
      return '#fde047';
    case 'circuit':
      return '#14b8a6';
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
}: AnimatedFightStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [speed, setSpeed] = useState<0.5 | 1 | 2>(1);
  const [replayNonce, setReplayNonce] = useState<number>(0);
  const [activeCaption, setActiveCaption] = useState<string>(
    'Fighters poised on the proving ground — press Run Duel to unleash.'
  );
  const [cutscenesOn, setCutscenesOn] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(CUTSCENE_KEY) !== 'off';
    } catch {
      return true;
    }
  });
  const [cineActive, setCineActive] = useState<boolean>(false);

  const speedRef = useRef(speed);
  const isPlayingRef = useRef(isPlaying);
  const visiblePhasesRef = useRef(visiblePhases);
  const isDarkRef = useRef(isDark);
  const lastCaptionRef = useRef('');
  const skipCineRef = useRef(false);
  const cutscenesOnRef = useRef(cutscenesOn);
  const setCineActiveRef = useRef(setCineActive);

  speedRef.current = speed;
  cutscenesOnRef.current = cutscenesOn;
  setCineActiveRef.current = setCineActive;
  isPlayingRef.current = isPlaying;
  visiblePhasesRef.current = visiblePhases;
  isDarkRef.current = isDark;

  const updateCaption = (next: string) => {
    if (lastCaptionRef.current !== next) {
      lastCaptionRef.current = next;
      setActiveCaption(next);
    }
  };

  useEffect(() => {
    setIsPlaying(true);
    setCineActive(false);
    skipCineRef.current = false;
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
      // 5 fighters: 2 vanguard + 3 backline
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
        restX: p.x,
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
        isGiant: false,
        isBanished: false,
        shieldTimer: 0,
        repairArmsTimer: 0,
        smokeAuraTimer: 0,
        mimicTimer: 0,
        statusTimer: 0,
        ultCharge: 0,
        basicStack: 0,
        chargedEvery: f.chargedEvery || 2,
        attackTimer: 0,
        attackDur: 0.4,
        attackKind: 'punch',
        hitTimer: 0,
        koProgress: 0,
        stride: 0,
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

    const events: FightKeyframeEvent[] = simulation?.events || [];
    const totalEvents = events.length;
    const eventInterval =
      totalEvents > 0 ? Math.max(0.18, Math.min(0.28, 2.35 / totalEvents)) : 0.25;

    let eventCursor = 0;
    let clock = 0;
    interface ActiveCine {
      t: number;
      impacted: boolean;
      id: string;
      atkRig: FighterRig;
      defRig: FighterRig;
      atkFighter: Combatant;
      dir: number;
      aura: string;
      figU: number;
      dodged: boolean;
      banished: boolean;
      lastHit: number;
    }
    let cine: ActiveCine | null = null;
    let cineFire = false;
    let shake = 0;
    let hitStop = 0;
    let impactFlash = 0;
    let camZoom = 1;
    let camFocusX = width / 2;
    let camFocusY = height / 2;
    const flares: Array<{ x: number; y: number; life: number; size: number; color: string; rot: number }> = [];
    let ultFx = 0;
    let ultColor = '#ffffff';
    let ultX = width / 2;
    let ultY = height / 2;
    let slowMo = 0;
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
      const auraColor = getSigilAuraColor(ev.sigil, sideColor);
      const dir = isA ? 1 : -1;
      const abId = ev.abilityId || '';

      if (comboSide === ev.attackerSide) {
        comboCount += 1;
      } else {
        comboSide = ev.attackerSide;
        comboCount = 1;
      }
      comboFade = 1.8;

      // Apply exact engine HP, Ult Charge & Charged Stack sync
      if (ev.targetHpAfterPct !== undefined) defRig.hp = ev.targetHpAfterPct;
      if (ev.targetHpVal !== undefined) defRig.hpVal = ev.targetHpVal;
      if (ev.targetMaxHp !== undefined) defRig.maxHp = ev.targetMaxHp;
      if (ev.attackerHpAfterPct !== undefined) atkRig.hp = ev.attackerHpAfterPct;
      if (ev.attackerHpVal !== undefined) atkRig.hpVal = ev.attackerHpVal;
      if (ev.attackerMaxHp !== undefined) atkRig.maxHp = ev.attackerMaxHp;
      if (ev.ultChargeAfter !== undefined) atkRig.ultCharge = ev.ultChargeAfter;
      if (ev.targetUltChargeAfter !== undefined) defRig.ultCharge = ev.targetUltChargeAfter;
      if (ev.basicStackAfter !== undefined) atkRig.basicStack = ev.basicStackAfter;
      if (ev.chargedEvery !== undefined) atkRig.chargedEvery = ev.chargedEvery;

      // Extra Ultimate Surge VFX for every Ultimate strike
      const isUlt = Boolean(ev.isUltimate);
      if (isUlt) {
        shockwaves.push({
          x: atkRig.x,
          y: atkRig.y,
          radius: 14,
          maxRadius: 140,
          life: 1.1,
          color: auraColor,
          lineWidth: 4.5,
        });
        spawnBurst(atkRig.x, atkRig.y, auraColor, 24, 6.8, 0.04);
      }

      // Status badge routing
      if (ev.statusTag) {
        if (ATTACKER_SELF_TAGS.has(ev.statusTag)) {
          atkRig.statusTag = ev.statusTag;
          atkRig.statusTimer = 1.35;
        } else {
          defRig.statusTag = ev.statusTag;
          defRig.statusTimer = 1.35;
        }
      }

      // Heal aura & floating text if healed
      if (ev.healPct && ev.healPct > 0) {
        sigilVfx.push({
          type: 'heal_aura',
          x: atkRig.x,
          y: atkRig.y,
          life: 1.25,
          color: '#34d399',
          size: 38,
        });
        spawnBurst(atkRig.x, atkRig.y, '#34d399', 14, 3.8, -0.06);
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

      // Defender special reaction VFX (Absorption, Adaptation, Untouchable, Force Immune)
      if (ev.statusTag === 'ABSORBED') {
        shockwaves.push({
          x: defRig.x,
          y: defRig.y,
          radius: 54,
          maxRadius: 12,
          life: 0.9,
          color: '#fbbf24',
          lineWidth: 3.5,
        });
      } else if (ev.statusTag === 'ADAPTED') {
        defRig.shieldTimer = 1.1;
      } else if (ev.statusTag === 'UNTOUCHABLE' || ev.statusTag === 'FORCE IMMUNE') {
        defRig.shieldTimer = 1.2;
      }

      // --- Ability-Specific Movement & VFX Choreography ---
      if (abId.startsWith('alk_')) {
        // L-shaped Knight chess step + geometric sorcery pillar
        atkRig.dashTimer = 0.28;
        atkRig.dashTargetX = defRig.x - dir * 82;
        atkRig.dashTargetY = defRig.y - 26;
        sigilVfx.push({
          type: 'chess_pillar',
          x: defRig.x,
          y: defRig.y,
          life: 1.15,
          color: abId === 'alk_ult' ? '#fbbf24' : '#eab308',
          size: isFinisher || abId === 'alk_ult' ? 92 : 60,
        });
        if (abId === 'alk_sorcery') {
          for (let i = 0; i < 3; i++) {
            projectiles.push({
              x0: atkRig.x,
              y0: atkRig.y + (i - 1) * 14,
              x1: defRig.x,
              y1: defRig.y + (i - 1) * 8,
              progress: 0,
              speed: 6.5,
              arcHeight: 12,
              color: '#eab308',
              kind: 'orb',
            });
          }
        }
        shockwaves.push({
          x: defRig.x,
          y: defRig.y + 22,
          radius: 12,
          maxRadius: 108,
          life: 1,
          color: '#fde047',
          lineWidth: 2.8,
          ellipseRatio: 0.36,
        });
      } else if (abId.startsWith('allen_')) {
        if (abId === 'allen_vision') {
          atkRig.hoverOffset = -24;
          [-5, 5].forEach((off) => {
            beams.push({
              x0: atkRig.x + dir * 10,
              y0: atkRig.y - 24 + off,
              x1: defRig.x,
              y1: defRig.y + off,
              life: 0.95,
              color: '#f59e0b',
              coreColor: '#fef3c7',
              width: 7,
            });
          });
        } else if (abId === 'allen_ult') {
          atkRig.hoverOffset = -28;
          atkRig.scale = 1.42;
          shockwaves.push({
            x: defRig.x,
            y: defRig.y,
            radius: 12,
            maxRadius: 195,
            life: 1.15,
            color: '#f59e0b',
            lineWidth: 6,
          });
          beams.push({
            x0: atkRig.x,
            y0: atkRig.y - 24,
            x1: defRig.x,
            y1: defRig.y,
            life: 1.05,
            color: '#f59e0b',
            coreColor: '#ffffff',
            width: 22,
          });
        } else {
          atkRig.dashTimer = 0.25;
          atkRig.dashTargetX = defRig.x - dir * 34;
          atkRig.dashTargetY = defRig.y;
          atkRig.scale = 1.25;
        }
      } else if (abId.startsWith('az_')) {
        // Reality-defying glitch blink + cross reality tears
        sigilVfx.push({
          type: 'decoy',
          x: atkRig.x,
          y: atkRig.y,
          life: 0.7,
          color: '#22d3ee',
          size: 26,
          sigil: 'paradox',
        });
        atkRig.dashTimer = 0.2;
        atkRig.dashTargetX = defRig.x - dir * 36;
        atkRig.dashTargetY = defRig.y;
        for (let sh = 0; sh < 5; sh++) {
          sigilVfx.push({
            type: 'rift_shard',
            x: defRig.x + (Math.random() - 0.5) * 85,
            y: defRig.y + (Math.random() - 0.5) * 65,
            life: 1.05,
            color: sh % 2 === 0 ? '#a855f7' : '#22d3ee',
            size: 30 + Math.random() * 24,
          });
        }
        slashes.push(
          {
            x: defRig.x,
            y: defRig.y,
            angle: -0.75,
            length: 195,
            life: 1,
            color: '#c084fc',
            width: 6.5,
          },
          {
            x: defRig.x,
            y: defRig.y,
            angle: 0.75,
            length: 185,
            life: 1,
            color: '#22d3ee',
            width: 5.5,
          }
        );
      } else if (abId.startsWith('dc_')) {
        if (abId === 'dc_blend') {
          atkRig.isBlended = ev.statusTag === 'BLEND';
          atkRig.alpha = atkRig.isBlended ? 0.26 : 0.85;
          atkRig.dashTimer = 0.24;
          atkRig.dashTargetX = Math.max(60, Math.min(width - 60, defRig.x + dir * 68));
          atkRig.dashTargetY = defRig.y - 20;
        } else if (abId === 'dc_bag') {
          sigilVfx.push({
            type: 'decoy',
            x: defRig.x - dir * 42,
            y: defRig.y + 8,
            life: 0.95,
            color: '#f43f5e',
            size: 28,
            sigil: 'pistols',
          });
          slashes.push({
            x: defRig.x,
            y: defRig.y,
            angle: 0.35,
            length: 120,
            life: 0.95,
            color: '#fda4af',
            width: 5,
          });
        } else {
          // Two Mystical Guns rapid twin bullets
          atkRig.vx = -dir * 3.2;
          for (let b = 0; b < 5; b++) {
            projectiles.push({
              x0: atkRig.x,
              y0: atkRig.y + (b % 2 === 0 ? -9 : 9),
              x1: defRig.x + (Math.random() - 0.5) * 14,
              y1: defRig.y + (Math.random() - 0.5) * 18,
              progress: 0,
              speed: 10.5,
              arcHeight: 3,
              color: '#fb7185',
              kind: 'bullet',
            });
          }
        }
      } else if (abId.startsWith('giga_')) {
        // Always pulse Tri-Ocular 360 sight if spotting/exposing
        scanCones.push({
          x: atkRig.x,
          y: atkRig.y,
          dir,
          life: 0.85,
          color: '#f97316',
          radius: 170,
        });
        defRig.isBlended = false;
        if (abId === 'giga_domain') {
          sigilVfx.push({
            type: 'gravity_well',
            x: defRig.x,
            y: defRig.y + 24,
            life: 1.45,
            color: '#f97316',
            size: 74,
          });
          defRig.vy = 4.5;
        } else {
          // Conqueror's Impact heavy melee slam
          atkRig.dashTimer = 0.24;
          atkRig.dashTargetX = defRig.x - dir * 32;
          atkRig.dashTargetY = defRig.y;
          atkRig.scale = 1.38;
          for (let r = 0; r < 2; r++) {
            shockwaves.push({
              x: defRig.x,
              y: defRig.y + 18,
              radius: 14 + r * 18,
              maxRadius: 155 + r * 35,
              life: 1 - r * 0.14,
              color: r === 0 ? '#f97316' : '#fb923c',
              lineWidth: 5,
              ellipseRatio: 0.36,
            });
          }
        }
      } else if (abId.startsWith('ging_')) {
        sigilVfx.push({
          type: 'watch_dial',
          x: atkRig.x,
          y: atkRig.y - 30,
          life: 0.95,
          color: '#fbbf24',
          size: 20,
        });
        for (let c = 0; c < 4; c++) {
          projectiles.push({
            x0: atkRig.x,
            y0: atkRig.y,
            x1: defRig.x + (Math.random() - 0.5) * 28,
            y1: defRig.y + (Math.random() - 0.5) * 26,
            progress: 0,
            speed: 6.4 + c * 0.5,
            arcHeight: 38 - c * 8,
            color: '#fbbf24',
            kind: 'coin',
          });
        }
        if (abId === 'ging_ult') {
          atkRig.dashTimer = 0.22;
          atkRig.dashTargetX = defRig.x - dir * 34;
          atkRig.dashTargetY = defRig.y;
          slashes.push({
            x: defRig.x,
            y: defRig.y,
            angle: -0.42,
            length: 205,
            life: 1.05,
            color: '#fde047',
            width: 8,
          });
        }
      } else if (abId.startsWith('haz_')) {
        if (abId === 'haz_jump') {
          atkRig.hoverOffset = -56;
          atkRig.dashTimer = 0.3;
          atkRig.dashTargetX = defRig.x - dir * 24;
          atkRig.dashTargetY = defRig.y - 10;
        } else if (abId === 'haz_roll') {
          atkRig.spinVel = dir * 28;
          atkRig.dashTimer = 0.3;
          atkRig.dashTargetX = defRig.x - dir * 20;
          atkRig.dashTargetY = defRig.y;
          atkRig.scale = 1.18;
        } else {
          atkRig.dashTimer = 0.24;
          atkRig.dashTargetX = defRig.x - dir * 32;
          atkRig.dashTargetY = defRig.y;
          sigilVfx.push({
            type: 'toxic_pool',
            x: defRig.x,
            y: defRig.y + 24,
            life: 1.55,
            color: '#84cc16',
            size: 62,
          });
          spawnBurst(defRig.x, defRig.y, '#84cc16', 16, 5.2, 0.16);
        }
      } else if (abId.startsWith('morph_')) {
        // Temporarily morphs into enemy's sigil & side color without copying powers
        atkRig.mimicSigil = defFighter.sigil;
        atkRig.mimicColor = defColor;
        atkRig.mimicTimer = 1.4;
        atkRig.dashTimer = 0.25;
        atkRig.dashTargetX = Math.max(60, Math.min(width - 60, defRig.x + dir * 56));
        atkRig.dashTargetY = defRig.y + 8;
        sigilVfx.push({
          type: 'decoy',
          x: defRig.x - dir * 52,
          y: defRig.y - 12,
          life: 1.0,
          color: '#e879f9',
          size: 24,
          sigil: defFighter.sigil,
        });
        slashes.push({
          x: defRig.x,
          y: defRig.y,
          angle: -0.5,
          length: 130,
          life: 1,
          color: '#f0abfc',
          width: 4.5,
        });
      } else if (abId.startsWith('sat_')) {
        atkRig.isGiant = true;
        atkRig.hoverOffset = -22;
        atkRig.scale = 1.4;
        if (abId === 'sat_hellfire') {
          for (let m = 0; m < 4; m++) {
            projectiles.push({
              x0: defRig.x - dir * (110 + m * 42),
              y0: -20,
              x1: defRig.x + (Math.random() - 0.5) * 32,
              y1: defRig.y + (Math.random() - 0.5) * 20,
              progress: 0,
              speed: 5.8 + m * 0.65,
              arcHeight: 14,
              color: '#ef4444',
              kind: 'meteor',
            });
          }
        } else if (abId === 'sat_reality') {
          for (let sh = 0; sh < 4; sh++) {
            sigilVfx.push({
              type: 'rift_shard',
              x: defRig.x + (Math.random() - 0.5) * 70,
              y: defRig.y + (Math.random() - 0.5) * 55,
              life: 1,
              color: '#ef4444',
              size: 28 + Math.random() * 20,
            });
          }
        } else {
          // Infinite Loop + Hell Troops
          sigilVfx.push({
            type: 'loop_ring',
            x: defRig.x,
            y: defRig.y,
            life: 1.45,
            color: '#ef4444',
            size: 56,
          });
          sigilVfx.push({
            type: 'decoy',
            x: defRig.x - dir * 56,
            y: defRig.y - 16,
            life: 0.9,
            color: '#991b1b',
            size: 22,
            sigil: 'hellstar',
          });
        }
      } else if (abId.startsWith('sliv_')) {
        if (abId === 'sliv_scan') {
          scanCones.push({
            x: atkRig.x,
            y: atkRig.y,
            dir,
            life: 1.0,
            color: '#06b6d4',
            radius: Math.max(220, Math.abs(defRig.x - atkRig.x) + 60),
          });
          defRig.isBlended = false;
        } else if (abId === 'sliv_whip') {
          atkRig.hoverOffset = -18;
          beams.push({
            x0: atkRig.x,
            y0: atkRig.y - 12,
            x1: defRig.x,
            y1: defRig.y,
            life: 0.95,
            color: ev.statusTag === 'SHOCK WHIP' ? '#38bdf8' : '#06b6d4',
            coreColor: '#cffafe',
            width: 7,
            jagged: true,
          });
        } else {
          // Holo-Mapping floor mines detonating under target
          for (let h = 0; h < 3; h++) {
            holoMines.push({
              x: defRig.x + (h - 1) * 34,
              y: defRig.y + 22,
              life: 1.0,
              color: '#06b6d4',
              size: 20,
            });
          }
          shockwaves.push({
            x: defRig.x,
            y: defRig.y,
            radius: 10,
            maxRadius: 115,
            life: 1,
            color: '#22d3ee',
            lineWidth: 4,
          });
        }
      } else if (abId.startsWith('sw_')) {
        atkRig.hoverOffset = -28;
        const waves = abId === 'sw_ult' ? 4 : 3;
        for (let w = 0; w < waves; w++) {
          shockwaves.push({
            x: atkRig.x + dir * (24 + w * 22),
            y: atkRig.y - 24,
            radius: 16 + w * 14,
            maxRadius: abId === 'sw_ult' ? 270 : 180,
            life: 1 - w * 0.12,
            color: w % 2 === 0 ? '#38bdf8' : '#e0f2fe',
            lineWidth: 3.5,
          });
        }
        beams.push({
          x0: atkRig.x,
          y0: atkRig.y - 22,
          x1: defRig.x,
          y1: defRig.y,
          life: 0.85,
          color: '#38bdf8',
          coreColor: '#ffffff',
          width: abId === 'sw_ult' ? 16 : 9,
        });
      } else if (abId.startsWith('sy_')) {
        atkRig.dashTimer = 0.25;
        atkRig.dashTargetX = defRig.x - dir * 34;
        atkRig.dashTargetY = defRig.y;
        if (abId === 'sy_suit' || abId === 'sy_ult') {
          atkRig.repairArmsTimer = 1.65;
          atkRig.shieldTimer = 1.1;
        }
        slashes.push(
          {
            x: defRig.x,
            y: defRig.y,
            angle: 0.55,
            length: 135,
            life: 1,
            color: '#34d399',
            width: 5,
          },
          {
            x: defRig.x,
            y: defRig.y,
            angle: -0.45,
            length: 120,
            life: 1,
            color: '#d1fae5',
            width: 3.5,
          }
        );
      } else if (abId.startsWith('tak_')) {
        atkRig.smokeAuraTimer = 1.45;
        sigilVfx.push({
          type: 'smoke_cloud',
          x: defRig.x,
          y: defRig.y,
          life: 1.2,
          color: '#34d399',
          size: abId === 'tak_ult' ? 76 : 52,
        });
        if (abId === 'tak_swords') {
          for (let s = 0; s < 3; s++) {
            projectiles.push({
              x0: atkRig.x,
              y0: atkRig.y - 18 + s * 14,
              x1: defRig.x,
              y1: defRig.y + (s - 1) * 10,
              progress: 0,
              speed: 8.5,
              arcHeight: 6,
              color: '#34d399',
              kind: 'sword',
            });
          }
        } else if (abId === 'tak_ult') {
          atkRig.dashTimer = 0.22;
          atkRig.dashTargetX = Math.max(60, Math.min(width - 60, defRig.x + dir * 48));
          atkRig.dashTargetY = defRig.y;
          slashes.push(
            {
              x: defRig.x,
              y: defRig.y,
              angle: -0.68,
              length: 210,
              life: 1.05,
              color: '#ecfdf5',
              width: 7,
            },
            {
              x: defRig.x,
              y: defRig.y,
              angle: 0.72,
              length: 165,
              life: 1,
              color: '#34d399',
              width: 5,
            }
          );
        } else {
          atkRig.hoverOffset = -20;
          slashes.push({
            x: defRig.x,
            y: defRig.y,
            angle: -0.5,
            length: 125,
            life: 1,
            color: '#34d399',
            width: 4.5,
          });
        }
      } else if (abId.startsWith('fif_')) {
        const blue = abId === 'fif_ult';
        const c1 = blue ? '#60a5fa' : '#fb923c';
        const c2 = blue ? '#e0f2fe' : '#fde047';
        if (abId === 'fif_lash') {
          slashes.push({
            x: defRig.x,
            y: defRig.y - 6,
            angle: -0.3,
            length: 150,
            life: 1,
            color: c1,
            width: 6,
          });
          spawnBurst(defRig.x, defRig.y, c2, 14, 5, -0.04);
        } else if (abId === 'fif_flare') {
          atkRig.hoverOffset = -26;
          beams.push({
            x0: atkRig.x + dir * 12,
            y0: atkRig.y - 10,
            x1: defRig.x,
            y1: defRig.y,
            life: 0.9,
            color: c1,
            coreColor: c2,
            width: 9,
          });
          shockwaves.push({
            x: defRig.x,
            y: defRig.y,
            radius: 12,
            maxRadius: 150,
            life: 1,
            color: c1,
            lineWidth: 5,
          });
          spawnBurst(defRig.x, defRig.y, c2, 30, 7.4, -0.06);
        } else {
          atkRig.hoverOffset = -30;
          atkRig.scale = 1.3;
          for (let w = 0; w < 4; w++) {
            shockwaves.push({
              x: defRig.x,
              y: defRig.y,
              radius: 10 + w * 8,
              maxRadius: 150 + w * 62,
              life: 1.2 + w * 0.1,
              color: w % 2 ? c2 : c1,
              lineWidth: 7 - w,
            });
          }
          spawnBurst(defRig.x, defRig.y, c2, 60, 10, -0.05);
          spawnBurst(defRig.x, defRig.y, c1, 40, 8, -0.03);
        }
      } else if (abId.startsWith('omx_')) {
        const tc = '#2dd4bf';
        if (abId === 'omx_hack') {
          sigilVfx.push({ type: 'loop_ring', x: defRig.x, y: defRig.y, life: 1, color: tc, size: 40 });
          beams.push({
            x0: atkRig.x + dir * 10,
            y0: atkRig.y - 12,
            x1: defRig.x,
            y1: defRig.y,
            life: 0.7,
            color: tc,
            coreColor: '#ccfbf1',
            width: 4,
          });
        } else if (abId === 'omx_bodies') {
          for (let i = 0; i < 4; i++) {
            projectiles.push({
              x0: atkRig.x,
              y0: atkRig.y - 30 + i * 16,
              x1: defRig.x,
              y1: defRig.y + (i - 1.5) * 12,
              progress: 0,
              speed: 7 + i * 0.5,
              arcHeight: 16,
              color: tc,
              kind: 'orb',
            });
          }
          shockwaves.push({
            x: defRig.x,
            y: defRig.y,
            radius: 10,
            maxRadius: 110,
            life: 1,
            color: tc,
            lineWidth: 3.5,
          });
        } else {
          for (let w = 0; w < 3; w++) {
            shockwaves.push({
              x: defRig.x,
              y: defRig.y,
              radius: 10 + w * 8,
              maxRadius: 160 + w * 60,
              life: 1.1 + w * 0.1,
              color: w % 2 ? '#ccfbf1' : tc,
              lineWidth: 6 - w,
            });
          }
          sigilVfx.push({ type: 'loop_ring', x: defRig.x, y: defRig.y, life: 1.2, color: tc, size: 76 });
          spawnBurst(defRig.x, defRig.y, tc, 40, 8, 0.02);
        }
      } else if (abId.startsWith('fz_')) {
        const yc = '#fde047';
        const cc = '#67e8f9';
        if (abId === 'fz_barrage') {
          atkRig.dashTimer = 0.2;
          atkRig.dashTargetX = Math.max(60, Math.min(width - 60, defRig.x - dir * 38));
          atkRig.dashTargetY = defRig.y;
          for (let i = 0; i < 6; i++) {
            slashes.push({
              x: defRig.x + (Math.random() - 0.5) * 30,
              y: defRig.y + (Math.random() - 0.5) * 50,
              angle: -0.9 + i * 0.36,
              length: 70 + Math.random() * 60,
              life: 0.8 + i * 0.03,
              color: i % 2 ? yc : cc,
              width: 3,
            });
          }
          spawnBurst(defRig.x, defRig.y, yc, 18, 6.2, 0.02);
        } else if (abId === 'fz_phase') {
          atkRig.dashTimer = 0.24;
          atkRig.dashTargetX = Math.max(60, Math.min(width - 60, defRig.x + dir * 54));
          atkRig.dashTargetY = defRig.y;
          sigilVfx.push({
            type: 'rift_shard',
            x: defRig.x,
            y: defRig.y,
            life: 1,
            color: cc,
            size: 70,
          });
          shockwaves.push({
            x: defRig.x,
            y: defRig.y,
            radius: 10,
            maxRadius: 120,
            life: 1,
            color: cc,
            lineWidth: 3.5,
          });
        } else {
          atkRig.dashTimer = 0.28;
          atkRig.dashTargetX = Math.max(60, Math.min(width - 60, defRig.x - dir * 48));
          atkRig.dashTargetY = defRig.y;
          for (let i = 0; i < 9; i++) {
            slashes.push({
              x: defRig.x,
              y: defRig.y,
              angle: (i / 9) * Math.PI,
              length: 190,
              life: 1.05,
              color: i % 2 ? yc : '#ffffff',
              width: 3.5,
            });
          }
          sigilVfx.push({
            type: 'loop_ring',
            x: defRig.x,
            y: defRig.y,
            life: 1.2,
            color: cc,
            size: 70,
          });
          shockwaves.push({
            x: defRig.x,
            y: defRig.y,
            radius: 12,
            maxRadius: 220,
            life: 1.1,
            color: yc,
            lineWidth: 6,
          });
        }
      } else if (abId.startsWith('tit_')) {
        atkRig.isGiant = true;
        atkRig.scale = 1.36;
        if (abId === 'tit_field') {
          atkRig.shieldTimer = 1.65;
          shockwaves.push({
            x: atkRig.x,
            y: atkRig.y,
            radius: 18,
            maxRadius: 110,
            life: 1,
            color: '#fbbf24',
            lineWidth: 4,
          });
        } else if (abId === 'tit_ult') {
          sigilVfx.push({
            type: 'banish_pillar',
            x: defRig.x,
            y: defRig.y,
            life: 1.4,
            color: '#fbbf24',
            size: 96,
          });
          if (ev.statusTag === 'BANISHED') {
            defRig.isBanished = true;
            defRig.vy = -8;
          }
        } else {
          atkRig.dashTimer = 0.26;
          atkRig.dashTargetX = defRig.x - dir * 42;
          atkRig.dashTargetY = defRig.y;
          shockwaves.push({
            x: defRig.x,
            y: defRig.y,
            radius: 16,
            maxRadius: 135,
            life: 1,
            color: '#d97706',
            lineWidth: 4.5,
          });
        }
      }

      // Defender hit reaction (scaled down if defender blocked/untouchable/absorbed)
      const negated =
        ev.damagePct === 0 || ev.statusTag === 'UNTOUCHABLE' || ev.statusTag === 'FORCE IMMUNE';
      if (!negated) {
        defRig.flash = 1;
        defRig.hitTimer = 1;
        defRig.vx = dir * (isFinisher ? 11 : ev.isCrit ? 7 : 4);
        defRig.vy = defRig.isBanished ? -10 : isFinisher ? -6 : ev.isCrit ? -4 : -2;
        defRig.tilt = dir * (ev.isCrit ? 0.42 : 0.2);
        defRig.scale = 0.86;
        flares.push({
          x: defRig.x,
          y: defRig.y,
          life: 1,
          size: isFinisher ? 150 : isUlt ? 120 : ev.isCrit ? 86 : 52,
          color: ev.isCrit || isFinisher ? '#fde68a' : auraColor,
          rot: Math.random() * Math.PI,
        });
      }

      shockwaves.push({
        x: defRig.x,
        y: defRig.y,
        radius: 10,
        maxRadius: isFinisher ? 165 : ev.isCrit ? 105 : 62,
        life: 1,
        color: ev.isCrit ? '#dfa53a' : auraColor,
        lineWidth: isFinisher ? 5.5 : ev.isCrit ? 4 : 2.5,
      });

      spawnBurst(
        defRig.x,
        defRig.y,
        ev.isCrit ? '#dfa53a' : auraColor,
        isFinisher ? 32 : ev.isCrit ? 20 : 12,
        isFinisher ? 8.2 : 5.4
      );

      if (ev.isCrit || isFinisher || isUlt) {
        craters.push({
          x: defRig.x,
          y: defRig.homeY + 26,
          radius: isFinisher || isUlt ? 52 : 34,
          alpha: 0.75,
          color: auraColor,
        });
        if (craters.length > 8) craters.shift();

        hitStop = isFinisher || isUlt ? 0.12 : 0.045;
        shake = isFinisher || isUlt ? 15 : 8;
        camZoom = isFinisher || isUlt ? 1.15 : 1.07;
        camFocusX = (atkRig.x + defRig.x) / 2;
        camFocusY = (atkRig.y + defRig.y) / 2;
        if (isFinisher || isUlt) impactFlash = 1;
        if ((isFinisher || isUlt) && !reducedMotion) {
          ultFx = 1;
          ultColor = auraColor;
          ultX = defRig.x;
          ultY = defRig.y;
          slowMo = isFinisher ? 0.9 : 0.45;
        }
      } else {
        shake = Math.max(shake, 3);
      }

      const dmgTxt =
        ev.statusTag === 'BANISHED'
          ? 'BANISHED!'
          : ev.statusTag === 'ONE-HIT KILL'
            ? 'ONE-HIT KILL!'
            : negated
              ? ev.statusTag || '0 DMG'
              : isFinisher
                ? `FINISHER -${ev.damagePct}%!`
                : `${ev.isCrit ? 'CRIT ' : ''}-${ev.damagePct}%`;

      floatTexts.push({
        x: defRig.x + (Math.random() - 0.5) * 18,
        y: defRig.y - 36,
        vy: -32,
        text: dmgTxt,
        color:
          ev.statusTag === 'BANISHED' || isFinisher
            ? '#fef08a'
            : negated
              ? '#38bdf8'
              : ev.isCrit
                ? '#dfa53a'
                : isDarkRef.current
                  ? '#f2efe9'
                  : '#131b18',
        life: isFinisher ? 1.5 : 1.1,
        isCrit: ev.isCrit || isFinisher,
        isFinisher,
      });
    };

    const drawArenaEnvironment = (arenaName: string, dark: boolean, nowSec: number) => {
      const grad = ctx.createLinearGradient(0, 0, 0, height);
      if (arenaName.includes('Infernal')) {
        grad.addColorStop(0, dark ? '#1f1011' : '#f4e6e4');
        grad.addColorStop(1, dark ? '#2f1515' : '#e6ccc8');
      } else if (arenaName.includes('Rift')) {
        grad.addColorStop(0, dark ? '#161124' : '#ece9f5');
        grad.addColorStop(1, dark ? '#1c1833' : '#dad4ec');
      } else if (arenaName.includes('Galgala')) {
        grad.addColorStop(0, dark ? '#0b121b' : '#e5edf4');
        grad.addColorStop(1, dark ? '#12202d' : '#cfdce8');
      } else {
        grad.addColorStop(0, dark ? '#101a16' : '#ecf1ee');
        grad.addColorStop(1, dark ? '#192922' : '#d8e3dc');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Soft pulsing spotlight behind each corner, plus an edge vignette for depth
      const pulse = 0.5 + 0.5 * Math.sin(nowSec * 1.6);
      const spot = (cx: number, rgb: string) => {
        const g = ctx.createRadialGradient(cx, height / 2 + 24, 10, cx, height / 2 + 24, 230);
        g.addColorStop(0, `rgba(${rgb},${(dark ? 0.16 : 0.1) + pulse * 0.05})`);
        g.addColorStop(1, `rgba(${rgb},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, width, height);
      };
      spot(215, '248,113,113');
      spot(width - 215, '96,165,250');
      const vig = ctx.createRadialGradient(width / 2, height / 2, height * 0.45, width / 2, height / 2, width * 0.62);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, dark ? 'rgba(0,0,0,0.38)' : 'rgba(19,27,24,0.14)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, width, height);

      ambientMotes.forEach((m) => {
        const py = arenaName.includes('Infernal')
          ? (((m.y - nowSec * m.spd * 1.4) % height) + height) % height
          : (((m.y + Math.sin(nowSec + m.phase) * 10) % height) + height) % height;
        const px = (((m.x + nowSec * m.spd * 0.45) % width) + width) % width;
        ctx.fillStyle = arenaName.includes('Infernal')
          ? 'rgba(249,115,22,0.35)'
          : arenaName.includes('Rift')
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

    const cineBase = (c: ActiveCine): UltCine => ({
      id: c.id,
      t: c.t,
      dur: ULT_TIMING.dur,
      chargeEnd: ULT_TIMING.chargeEnd,
      impactAt: ULT_TIMING.impactAt,
      impacted: c.impacted,
      ax: c.atkRig.restX,
      ay: c.atkRig.homeY,
      tx: c.defRig.restX,
      ty: c.defRig.homeY,
      dir: c.dir,
      aura: c.aura,
      W: width,
      H: height,
      now: performance.now() * 0.001,
      ghost: () => {},
    });

    const renderFrame = (now: number) => {
      const dark = isDarkRef.current;
      const currentPhases = visiblePhasesRef.current;
      const dtRaw = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const nowSec = now * 0.001;

      const effectiveDt = isPlayingRef.current ? dtRaw * speedRef.current : 0;

      if (cine) {
        if ((skipCineRef.current || !cutscenesOnRef.current) && cine.t < ULT_TIMING.impactAt) {
          cine.t = ULT_TIMING.impactAt;
        }
        skipCineRef.current = false;
        if (isPlayingRef.current) {
          const sp = speedRef.current === 2 ? 1.6 : speedRef.current === 0.5 ? 0.8 : 1;
          cine.t += dtRaw * sp;
        }
        if (!cine.impacted && cine.t >= ULT_TIMING.impactAt) {
          cine.impacted = true;
          cineFire = true;
        }
        if (cine.t >= ULT_TIMING.dur) {
          cine = null;
          setCineActiveRef.current(false);
        }
      }

      const cineLive = cine !== null && cine.t < ULT_TIMING.impactAt;
      let simDt = effectiveDt;
      if (cine && cineLive) {
        simDt = effectiveDt * ultimateTimeScale({ ...cineBase(cine) });
      } else {
        if (hitStop > 0 && isPlayingRef.current) {
          hitStop = Math.max(0, hitStop - dtRaw);
          simDt = effectiveDt * 0.08;
        }
        if (slowMo > 0 && isPlayingRef.current) {
          slowMo = Math.max(0, slowMo - dtRaw);
          simDt *= 0.38;
        }
      }
      clock += simDt;

      if (simulation && isPlayingRef.current && eventCursor < totalEvents && (cine === null || cineFire)) {
        const nextEv = events[eventCursor];
        const allowedPhase = Math.max(1, currentPhases);
        if (
          cineFire ||
          (nextEv.phaseIndex < allowedPhase && clock >= (eventCursor + 0.25) * eventInterval)
        ) {
          const isA = nextEv.attackerSide === 'A';
          const atkIdx = Math.min(nextEv.attackerIdx, (isA ? countA : countB) - 1);
          const defIdx = Math.min(nextEv.targetIdx, (isA ? countB : countA) - 1);
          const atkRig = isA ? rigsA[atkIdx] : rigsB[atkIdx];
          const defRig = isA ? rigsB[defIdx] : rigsA[defIdx];
          const atkFighter = isA ? teamA[atkIdx] : teamB[atkIdx];
          const defFighter = isA ? teamB[defIdx] : teamA[defIdx];

          // Pick a fighting animation for this attack
          if (!cineFire) {
            const slot = nextEv.abilitySlot;
            let kind: AttackKind;
            if (nextEv.isUltimate || slot === 'ultimate') kind = 'ult';
            else if (slot === 'charged') kind = eventCursor % 2 === 0 ? 'slash' : 'kick';
            else if (atkFighter.role === 'ranged' || atkFighter.role === 'freedom') kind = 'cast';
            else kind = eventCursor % 3 === 2 ? 'kick' : 'punch';
            atkRig.attackKind = kind;
            atkRig.attackDur = kind === 'ult' ? 0.8 : kind === 'slash' ? 0.52 : 0.4;
            atkRig.attackTimer = 1;
          }

          if (!cineFire && nextEv.isUltimate && cutscenesOnRef.current && !reducedMotion) {
            const sideColor = isA
              ? isDarkRef.current
                ? '#e05656'
                : '#a42c2d'
              : isDarkRef.current
                ? '#5398db'
                : '#1e5274';
            const totalOnSide = isA ? countA : countB;
            const baseR = totalOnSide >= 5 ? 18 : totalOnSide >= 3 ? 21 : totalOnSide === 2 ? 25 : 31;
            const fh = baseR * (totalOnSide >= 3 ? 2.3 : totalOnSide === 2 ? 2.6 : 3);
            cine = {
              t: 0,
              impacted: false,
              id: atkFighter.id,
              atkRig,
              defRig,
              atkFighter,
              dir: isA ? 1 : -1,
              aura: getSigilAuraColor(nextEv.sigil, sideColor),
              figU: fh / 100,
              dodged:
                nextEv.damagePct === 0 ||
                /UNTOUCHABLE|PHASED|FORCE IMMUNE|INDESTRUCTIBLE|BLOCKED|EVADE|DODGE/i.test(nextEv.statusTag || ''),
              banished: nextEv.statusTag === 'BANISHED',
              lastHit: -1,
            };
            setCineActiveRef.current(true);
          } else {
            const isLastEvent = eventCursor === totalEvents - 1;
            triggerSignatureStrike(nextEv, atkRig, defRig, defFighter, isA, isLastEvent);

            const slotTag = nextEv.abilitySlot ? `[${nextEv.abilitySlot.toUpperCase()}] ` : '';
            const reactTag = nextEv.loreReaction ? ` · ${nextEv.loreReaction}` : '';
            updateCaption(
              `${nextEv.attackerName} uses ${slotTag}${nextEv.moveLabel} on ${nextEv.targetName} (${
                nextEv.statusTag === 'BANISHED'
                  ? 'BANISHED'
                  : nextEv.damagePct === 0
                    ? 'BLOCKED'
                    : `-${nextEv.damagePct}%`
              }${nextEv.healPct ? ` · +${nextEv.healPct}% HP` : ''})${reactTag}`
            );
            eventCursor += 1;
            cineFire = false;
          }
        }
      }

      if (simulation && currentPhases >= 4 && eventCursor >= totalEvents) {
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
      }

      const updateRig = (rig: FighterRig, fighter: Combatant) => {
        if (Math.hypot(rig.vx, rig.vy) > 2.2 || rig.dashTimer > 0) {
          rig.trail.push({ x: rig.x, y: rig.y, alpha: 0.55, tilt: rig.tilt });
          if (rig.trail.length > 7) rig.trail.shift();
        }
        for (let i = rig.trail.length - 1; i >= 0; i--) {
          rig.trail[i].alpha -= dtRaw * 2.8;
          if (rig.trail[i].alpha <= 0) rig.trail.splice(i, 1);
        }

        if (rig.dashTimer > 0) {
          rig.dashTimer = Math.max(0, rig.dashTimer - simDt);
          if (rig.dashTimer <= 0) {
            // Stay where the dash ended (unless it passed through the opponent)
            const foes = rig.side === 'A' ? rigsB : rigsA;
            const foeX = foes.length ? foes.reduce((a, r) => a + r.x, 0) / foes.length : rig.homeX;
            const stayedOnOwnSide = rig.side === 'A' ? rig.dashTargetX < foeX - 12 : rig.dashTargetX > foeX + 12;
            rig.restX = stayedOnOwnSide ? rig.dashTargetX : rig.homeX;
          }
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
            ? rig.restX + (rig.side === 'A' ? -120 : 120)
            : rig.hp <= 0
              ? rig.restX + (rig.side === 'A' ? -24 : 24)
              : rig.restX;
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
        const targetAlpha = rig.isBanished ? 0.08 : rig.isBlended ? 0.28 : 1;
        rig.alpha += (targetAlpha - rig.alpha) * Math.min(1, dtRaw * 5);

        rig.shieldTimer = Math.max(0, rig.shieldTimer - dtRaw);
        rig.repairArmsTimer = Math.max(0, rig.repairArmsTimer - dtRaw);
        rig.smokeAuraTimer = Math.max(0, rig.smokeAuraTimer - dtRaw);
        rig.mimicTimer = Math.max(0, rig.mimicTimer - dtRaw);
        rig.statusTimer = Math.max(0, rig.statusTimer - dtRaw);
        if (rig.mimicTimer <= 0) {
          rig.mimicSigil = undefined;
          rig.mimicColor = undefined;
        }
        rig.orbitPhase += dtRaw * (fighter.stats.mobility * 0.032);
        if (rig.attackTimer > 0) rig.attackTimer = Math.max(0, rig.attackTimer - simDt / rig.attackDur);
        rig.hitTimer = Math.max(0, rig.hitTimer - simDt * 2.6);
        const koTarget = rig.hp <= 0 && !rig.isBanished ? 1 : 0;
        rig.koProgress += (koTarget - rig.koProgress) * Math.min(1, dtRaw * (koTarget ? 7 : 4));
        const moving = rig.dashTimer > 0 || Math.abs(rig.vx) > 1.2;
        rig.stride += dtRaw * (moving ? 16 : 0);
      };

      teamA.forEach((f, i) => updateRig(rigsA[i], f));
      teamB.forEach((f, i) => updateRig(rigsB[i], f));

      shake = Math.max(0, shake - dtRaw * 28);
      impactFlash = Math.max(0, impactFlash - dtRaw * 4.5);
      ultFx = Math.max(0, ultFx - dtRaw * 1.05);
      for (let i = flares.length - 1; i >= 0; i--) {
        flares[i].life -= dtRaw * 3.6;
        if (flares[i].life <= 0) flares.splice(i, 1);
      }
      comboFade = Math.max(0, comboFade - dtRaw);
      camZoom += (1 - camZoom) * Math.min(1, dtRaw * 5.2);
      camFocusX += (width / 2 - camFocusX) * Math.min(1, dtRaw * 4.5);
      camFocusY += (height / 2 - camFocusY) * Math.min(1, dtRaw * 4.5);

      if (cine) {
        const c0 = cine;
        const T = ULT_TIMING;
        const flags = ULT_FLAGS[c0.id] || {};
        const spN = Math.max(0, Math.min(1, (c0.t - T.chargeEnd) / (T.impactAt - T.chargeEnd)));
        const pose = ultimatePoseProgress(cineBase(c0));
        c0.atkRig.attackKind = 'ult';
        c0.atkRig.attackDur = 1;
        c0.atkRig.attackTimer = 1 - pose;
        const tX = c0.defRig.x;
        if (flags.vanish) {
          if (c0.t >= T.chargeEnd + 0.1 && c0.t < T.impactAt + 0.25) c0.atkRig.alpha = 0;
        }
        if (flags.behind && c0.t >= T.impactAt && c0.t < T.impactAt + 0.9) {
          c0.atkRig.x = tX + c0.dir * 70;
          c0.atkRig.y = c0.defRig.y;
        }
        if (flags.rush && c0.t >= T.chargeEnd && c0.t < T.impactAt + 0.5) {
          c0.atkRig.x = c0.atkRig.restX + (tX - c0.dir * 50 - c0.atkRig.restX) * ultEase(spN);
        }
        // The target is pinned and keeps getting struck by the ultimate — unless they dodge the first hit
        if (c0.dodged) {
          if (c0.t >= T.chargeEnd - 0.15 && c0.t < T.impactAt + 0.55) {
            const dd = Math.min(1, (c0.t - (T.chargeEnd - 0.15)) / 0.45);
            const back = Math.sin(Math.min(1, dd) * Math.PI * 0.5);
            const arc = Math.sin(Math.min(1, dd) * Math.PI);
            c0.defRig.x = c0.defRig.restX + c0.dir * 78 * back;
            c0.defRig.y = c0.defRig.homeY - 34 * arc;
            c0.defRig.vx = 0;
            c0.defRig.vy = 0;
            c0.defRig.dashTimer = 0;
            c0.defRig.flash = 0;
            c0.defRig.hitTimer = 0;
          }
        } else if (!c0.banished && c0.t >= T.chargeEnd - 0.2) {
          c0.defRig.x = c0.defRig.restX;
          c0.defRig.y = c0.defRig.homeY;
          c0.defRig.vx = 0;
          c0.defRig.vy = 0;
          c0.defRig.dashTimer = 0;
          c0.defRig.tilt = 0;
          if (c0.t >= T.impactAt) {
            c0.defRig.hitTimer = 0.55 + 0.45 * Math.abs(Math.sin(c0.t * 22));
            const step = Math.floor((c0.t - T.impactAt) / 0.14);
            if (step !== c0.lastHit && c0.t < T.dur - 0.25) {
              c0.lastHit = step;
              c0.defRig.flash = 1;
              spawnBurst(c0.defRig.x + (Math.random() - 0.5) * 26, c0.defRig.y + (Math.random() - 0.5) * 50, c0.aura, 7, 4.5);
              shake = Math.max(shake, 5);
            }
          } else {
            c0.defRig.hitTimer = 0;
          }
        }
        if (flags.squash && c0.t >= T.impactAt && c0.t < T.impactAt + 0.8) {
          c0.defRig.scale = 0.72 + 0.28 * ((c0.t - T.impactAt) / 0.8);
        }
        if (c0.t < T.impactAt) {
          const cpN = Math.min(1, c0.t / T.chargeEnd);
          const zoom = c0.t < T.chargeEnd ? 1 + 0.3 * ultEase(cpN) : 1.3 - 0.16 * ultEase(spN);
          const fx = c0.t < T.chargeEnd ? c0.atkRig.x : c0.atkRig.x + (tX - c0.atkRig.x) * 0.5 * ultEase(spN);
          const fy = c0.t < T.chargeEnd ? c0.atkRig.y : c0.atkRig.y + (c0.defRig.y - c0.atkRig.y) * 0.5 * ultEase(spN);
          const halfW = width / (2 * zoom);
          const halfH2 = height / (2 * zoom);
          camZoom = zoom;
          camFocusX = Math.max(halfW, Math.min(width - halfW, fx));
          camFocusY = Math.max(halfH2, Math.min(height - halfH2, fy));
          ultColor = c0.aura;
        }
      }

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

      let cineData: UltCine | null = null;
      if (cine) {
        const cc = cine;
        cineData = {
          ...cineBase(cc),
          now: nowSec,
          ghost: (x, y, alpha, tint) => {
            ctx.save();
            ctx.translate(x, y);
            ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
            drawHumanoid(cc.atkFighter, cc.atkRig, cc.figU, tint, tint, cc.atkRig.mimicSigil || cc.atkFighter.sigil, cc.dir, false);
            ctx.restore();
          },
        };
        ctx.fillStyle = `rgba(2,4,10,${ultimateDim(cineData) * 0.72})`;
        ctx.fillRect(-500, -300, width + 1000, height + 600);
        drawUltimate(ctx, cineData, 'back');
      }

      // Scan Cones (X-Ray / 360 Tri-Ocular Vision)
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

      // Holo Floor Mines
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

      // Signature ground/field VFX (behind fighters)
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
          ctx.lineTo(vx.x + Math.cos(nowSec * 20) * vx.size * 0.75, vx.y + Math.sin(nowSec * 20) * vx.size * 0.75);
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


      // ---- Humanoid fighter rig -------------------------------------------------
      const shade = (hex: string, amt: number) => {
        const m = /^#([0-9a-f]{6})$/i.exec(hex);
        if (!m) return hex;
        const n = parseInt(m[1], 16);
        const f = (c: number) => Math.max(0, Math.min(255, Math.round(c * (1 + amt))));
        const r = f((n >> 16) & 255);
        const g = f((n >> 8) & 255);
        const b = f(n & 255);
        return `rgb(${r},${g},${b})`;
      };
      const smooth = (a: number, b: number, t: number) => {
        const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
        return x * x * (3 - 2 * x);
      };
      // 2-bone IK: returns elbow/knee position for a limb reaching (tx, ty)
      const solveLimb = (
        ax: number,
        ay: number,
        tx: number,
        ty: number,
        l1: number,
        l2: number,
        bend: number
      ) => {
        let dx = tx - ax;
        let dy = ty - ay;
        let d = Math.hypot(dx, dy) || 0.001;
        const maxD = l1 + l2 - 0.02;
        if (d > maxD) {
          dx *= maxD / d;
          dy *= maxD / d;
          d = maxD;
        }
        const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
        const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
        const ux = dx / d;
        const uy = dy / d;
        return {
          ex: ax + ux * a - uy * h * bend,
          ey: ay + uy * a + ux * h * bend,
          hx: ax + dx,
          hy: ay + dy,
        };
      };
      // strike amount over the attack: quick wind-up (negative), hit (1), recover (0)
      const strikeAmount = (p: number) => {
        if (p < 0.14) return -0.55 * smooth(0, 0.14, p);
        if (p < 0.3) return -0.55 + 1.55 * smooth(0.14, 0.3, p);
        if (p < 0.42) return 1;
        return 1 - smooth(0.42, 0.95, p);
      };

      const drawHumanoid = (
        fighter: Combatant,
        rig: FighterRig,
        u: number,
        suit: string,
        aura: string,
        sigil: SigilType,
        dir: number,
        victory: boolean
      ) => {
        const t = nowSec;
        const ph = rig.orbitPhase;
        const breathe = Math.sin(t * 3.2 + ph);
        const role = fighter.role;
        const build = role === 'tank' ? 1.32 : role === 'infiltrator' ? 0.86 : role === 'dealer' ? 1.05 : 1;
        const flashing = rig.flash > 0.2;
        const suitC = flashing ? '#fef08a' : suit;
        const suitBack = flashing ? '#fde68a' : shade(suit, -0.38);
        const skin = flashing ? '#fff7cc' : '#e9d5c0';
        const down = rig.koProgress;
        const atkP = rig.attackTimer > 0 ? 1 - rig.attackTimer : -1;
        const kind = rig.attackKind;
        const a = atkP >= 0 ? strikeAmount(atkP) : 0;
        const running = rig.dashTimer > 0;
        const hit = rig.hitTimer;

        ctx.save();
        ctx.scale(dir * u, u);

        // fall over when knocked out (pivot at the feet)
        if (down > 0.001) {
          ctx.translate(0, 46);
          ctx.rotate(-down * 1.5);
          ctx.translate(0, -46);
        }

        // ---- pose ----
        let lean = 0.06 + breathe * 0.012;
        let crouch = 2 + Math.sin(t * 6 + ph) * 1.2;
        let px = 0;
        let py = 6;
        let fHand = { x: 21, y: -24 + breathe * 0.8 };
        let bHand = { x: 11, y: -17 + breathe * 0.6 };
        let fFoot = { x: 17, y: 46 };
        let bFoot = { x: -15, y: 46 };
        let headTilt = 0;
        let orb = 0;
        let blade = false;
        let hover = 0;

        if (running) {
          lean += 0.32;
          const sw = Math.sin(rig.stride);
          fFoot = { x: 6 + sw * 20, y: 46 - Math.max(0, Math.cos(rig.stride)) * 12 };
          bFoot = { x: -6 - sw * 20, y: 46 - Math.max(0, -Math.cos(rig.stride)) * 12 };
          fHand = { x: 10 - sw * 14, y: -18 - Math.abs(sw) * 4 };
          bHand = { x: 6 + sw * 14, y: -14 };
          crouch += 4;
        }

        if (kind === 'punch' && atkP >= 0) {
          lean += a * 0.24;
          fHand = { x: 20 + a * 30, y: -24 - Math.max(0, a) * 3 };
          bHand = { x: 14 - a * 4, y: -20 };
          fFoot = { x: 17 + Math.max(0, a) * 12, y: 46 };
          px += Math.max(0, a) * 4;
        } else if (kind === 'kick' && atkP >= 0) {
          lean -= Math.max(0, a) * 0.2;
          const lift = Math.max(0, a);
          fFoot = { x: 17 + lift * 30, y: 46 - lift * 50 };
          fHand = { x: 14, y: -26 };
          bHand = { x: 4, y: -12 - lift * 6 };
          py -= lift * 2;
        } else if (kind === 'slash' && atkP >= 0) {
          blade = true;
          const wind = smooth(0, 0.18, atkP) * (1 - smooth(0.18, 0.34, atkP));
          const sweep = smooth(0.18, 0.36, atkP) * (1 - smooth(0.5, 0.95, atkP));
          lean += sweep * 0.3 - wind * 0.1;
          fHand = { x: 14 + sweep * 26 - wind * 4, y: -26 - wind * 30 + sweep * 24 };
          bHand = { x: 10 + sweep * 20, y: -20 - wind * 28 + sweep * 18 };
          fFoot = { x: 17 + sweep * 10, y: 46 };
        } else if (kind === 'cast' && atkP >= 0) {
          const push = Math.max(0, a);
          orb = 4 + push * 7 + Math.max(0, -a) * 4;
          fHand = { x: 22 + a * 18, y: -26 };
          bHand = { x: 16 + a * 18, y: -22 };
          lean += a * 0.14;
        } else if (kind === 'ult' && atkP >= 0) {
          const raise = smooth(0, 0.35, atkP) * (1 - smooth(0.42, 0.62, atkP));
          const thrust = smooth(0.4, 0.55, atkP) * (1 - smooth(0.75, 1, atkP));
          hover = raise * 9;
          orb = 6 + raise * 6 + thrust * 12;
          fHand = { x: 12 + thrust * 28 - raise * 4, y: -30 - raise * 32 + thrust * 30 };
          bHand = { x: 6 + thrust * 28 - raise * 4, y: -26 - raise * 30 + thrust * 26 };
          lean += thrust * 0.2 - raise * 0.12;
          fFoot = { x: 17 + thrust * 8, y: 46 };
        } else if (victory) {
          const pump = Math.sin(t * 7) * 3;
          fHand = { x: 12, y: -58 + pump };
          bHand = { x: -6, y: -50 - pump };
          lean -= 0.05;
          hover = 3 + Math.sin(t * 4) * 2;
        }

        if (hit > 0) {
          lean -= 0.42 * hit;
          fHand = { x: fHand.x - 14 * hit, y: fHand.y - 6 * hit };
          bHand = { x: bHand.x - 10 * hit, y: bHand.y + 4 * hit };
          px -= 5 * hit;
          headTilt = -0.4 * hit;
        }

        if (down > 0.02) {
          fHand = { x: lerpN(fHand.x, 4, down), y: lerpN(fHand.y, 10, down) };
          bHand = { x: lerpN(bHand.x, -6, down), y: lerpN(bHand.y, 12, down) };
          fFoot = { x: lerpN(fFoot.x, 10, down), y: 46 };
          bFoot = { x: lerpN(bFoot.x, -10, down), y: 46 };
          lean = lerpN(lean, 0, down);
        }

        py += crouch * 0.5 - hover;
        const L = { thigh: 22, shin: 21, upper: 16, fore: 15 };
        const pelvis = { x: px, y: py };
        const torsoLen = 27;
        const neck = {
          x: pelvis.x + Math.sin(lean) * torsoLen,
          y: pelvis.y - Math.cos(lean) * torsoLen,
        };
        const headC = {
          x: neck.x + Math.sin(lean + headTilt) * 10,
          y: neck.y - Math.cos(lean + headTilt) * 10,
        };
        const shFront = { x: neck.x + 1.5, y: neck.y + 3 };
        const shBack = { x: neck.x - 2.5, y: neck.y + 3 };
        const hipFront = { x: pelvis.x + 2, y: pelvis.y + 1 };
        const hipBack = { x: pelvis.x - 2, y: pelvis.y + 1 };

        const limb = (
          from: { x: number; y: number },
          to: { x: number; y: number },
          l1: number,
          l2: number,
          bend: number,
          color: string,
          w: number,
          endColor: string,
          endR: number
        ) => {
          const k = solveLimb(from.x, from.y, to.x, to.y, l1, l2, bend);
          ctx.strokeStyle = color;
          ctx.lineWidth = w;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(from.x, from.y);
          ctx.lineTo(k.ex, k.ey);
          ctx.lineTo(k.hx, k.hy);
          ctx.stroke();
          ctx.fillStyle = endColor;
          ctx.beginPath();
          ctx.arc(k.hx, k.hy, endR, 0, Math.PI * 2);
          ctx.fill();
          return k;
        };

        // ---- per-character costume & signature gear ----
        const gid = fighter.id;
        const blueForm = gid === 'fifiare' && (rig.ultCharge >= 100 || (kind === 'ult' && atkP >= 0));
        const rn = (n: number) => {
          const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
          return v - Math.floor(v);
        };
        const tongue = (x: number, y: number, w: number, h: number, seed: number, c1: string, c2: string) => {
          const sway = Math.sin(t * 9 + seed) * w * 0.7;
          const g = ctx.createLinearGradient(x, y, x, y - h);
          g.addColorStop(0, c1);
          g.addColorStop(1, c2);
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(x - w, y);
          ctx.quadraticCurveTo(x - w * 0.8 + sway * 0.3, y - h * 0.55, x + sway, y - h);
          ctx.quadraticCurveTo(x + w * 0.8 + sway * 0.3, y - h * 0.55, x + w, y);
          ctx.closePath();
          ctx.fill();
        };
        const bolt = (x0: number, y0: number, x1: number, y1: number, seed: number, amp: number, col: string, lw: number) => {
          ctx.strokeStyle = col;
          ctx.lineWidth = lw;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          for (let i = 1; i < 5; i++) {
            const k = i / 5;
            ctx.lineTo(x0 + (x1 - x0) * k + (rn(seed + i) - 0.5) * amp, y0 + (y1 - y0) * k + (rn(seed + i * 3.3) - 0.5) * amp);
          }
          ctx.lineTo(x1, y1);
          ctx.stroke();
        };
        const mid = { x: (pelvis.x + neck.x) / 2, y: (pelvis.y + neck.y) / 2 };

        const gearBack = () => {
          ctx.save();
          if (gid === 'fifiare') {
            const c1 = blueForm ? 'rgba(96,165,250,0.95)' : 'rgba(251,146,60,0.95)';
            const c2 = blueForm ? 'rgba(224,242,254,0)' : 'rgba(253,224,71,0)';
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = 0.55;
            const gl = ctx.createRadialGradient(mid.x, mid.y, 2, mid.x, mid.y, 38);
            gl.addColorStop(0, blueForm ? 'rgba(147,197,253,0.55)' : 'rgba(251,146,60,0.5)');
            gl.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = gl;
            ctx.beginPath();
            ctx.arc(mid.x, mid.y, 38, 0, Math.PI * 2);
            ctx.fill();
            for (let i = 0; i < 7; i++) {
              const bx = pelvis.x - 8 + (neck.x - pelvis.x) * (i / 6) - 6 + (i % 2) * 3;
              const by = pelvis.y - (pelvis.y - neck.y) * (i / 6);
              tongue(bx, by, 4 + (i % 3), 18 + (i % 3) * 7 + Math.sin(t * 8 + i) * 4, i * 1.7, c1, c2);
            }
          } else if (gid === 'framezone') {
            ctx.globalCompositeOperation = 'lighter';
            const k = Math.floor(t * 16);
            for (let i = 0; i < 4; i++) {
              const sy = pelvis.y - 18 + i * 14;
              ctx.globalAlpha = 0.35 + 0.25 * (running || atkP >= 0 ? 1 : 0.4);
              ctx.strokeStyle = i % 2 ? '#fde047' : '#67e8f9';
              ctx.lineWidth = 1.6;
              const len = (running || atkP >= 0 ? 34 : 14) + rn(k + i) * 12;
              ctx.beginPath();
              ctx.moveTo(pelvis.x - 10, sy);
              ctx.lineTo(pelvis.x - 10 - len, sy + (rn(k + i * 2) - 0.5) * 4);
              ctx.stroke();
            }
            ctx.globalAlpha = 0.85;
            bolt(pelvis.x - 4, pelvis.y + 6, bFoot.x, bFoot.y - 2, k, 8, '#fef08a', 1.4);
            bolt(neck.x - 2, neck.y + 4, bHand.x, bHand.y, k + 9, 8, '#67e8f9', 1.4);
          } else if (gid === 'omnix') {
            ctx.globalCompositeOperation = 'lighter';
            for (let i = 0; i < 3; i++) {
              const ang = t * 1.8 + (i / 3) * Math.PI * 2;
              const dx = Math.cos(ang) * 26;
              const dy = Math.sin(ang) * 10 - 22;
              ctx.strokeStyle = 'rgba(45,212,191,0.5)';
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(mid.x, mid.y);
              ctx.lineTo(mid.x + dx, mid.y + dy);
              ctx.stroke();
              ctx.fillStyle = '#0f172a';
              ctx.fillRect(mid.x + dx - 3.5, mid.y + dy - 3.5, 7, 7);
              ctx.fillStyle = '#2dd4bf';
              ctx.fillRect(mid.x + dx - 1.2, mid.y + dy - 1.2, 2.4, 2.4);
            }
          } else if (gid === 'hazarillo') {
            ctx.fillStyle = '#6b5a3f';
            ctx.strokeStyle = '#2b2214';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.ellipse(mid.x - 9, mid.y - 2, 12, 20, -0.15, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.beginPath();
            for (let i = -2; i <= 2; i++) {
              ctx.moveTo(mid.x - 21, mid.y + i * 7);
              ctx.lineTo(mid.x + 3, mid.y + i * 7);
            }
            ctx.stroke();
            ctx.fillStyle = aura;
            for (let i = 0; i < 5; i++) {
              ctx.beginPath();
              ctx.arc(mid.x - 14 + (i % 3) * 7, mid.y - 14 + i * 7, 1.8, 0, Math.PI * 2);
              ctx.fill();
            }
          } else if (gid === 'satanstar') {
            const flap = Math.sin(t * 4 + ph) * 5;
            ctx.fillStyle = 'rgba(80,6,10,0.92)';
            ctx.strokeStyle = '#f97316';
            ctx.lineWidth = 1.4;
            [-1, 1].forEach((sy) => {
              ctx.beginPath();
              ctx.moveTo(neck.x - 4, neck.y + 6);
              ctx.quadraticCurveTo(neck.x - 30, neck.y - 24 + flap * sy, neck.x - 42, neck.y - 8 + sy * 6);
              ctx.lineTo(neck.x - 30, neck.y + 2 + sy * 4);
              ctx.lineTo(neck.x - 22, neck.y + 14);
              ctx.lineTo(neck.x - 12, neck.y + 10);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
            });
          } else if (gid === 'slivetireste') {
            const w2 = Math.sin(t * 6 + ph) * 4 + (running ? 9 : 0);
            ctx.fillStyle = shade(aura, -0.55);
            ctx.strokeStyle = aura;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(neck.x - 2, neck.y + 3);
            ctx.quadraticCurveTo(neck.x - 18 - w2, neck.y + 22, neck.x - 32 - w2 * 1.3, neck.y + 40 + w2);
            ctx.lineTo(neck.x - 12 - w2 * 0.5, neck.y + 38);
            ctx.lineTo(pelvis.x - 2, pelvis.y - 2);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          } else if (gid === 'syphron') {
            ctx.strokeStyle = '#94a3b8';
            ctx.lineCap = 'round';
            ctx.lineWidth = 3;
            for (let i = 0; i < 4; i++) {
              const ang = -2.55 + i * 0.5 + Math.sin(t * 2.4 + i) * 0.14 + (rig.repairArmsTimer > 0 ? 0.35 : 0);
              const j1x = neck.x - 3 + Math.cos(ang) * 13;
              const j1y = neck.y + 8 + Math.sin(ang) * 13;
              const j2x = j1x + Math.cos(ang + 0.9) * 13;
              const j2y = j1y + Math.sin(ang + 0.9) * 13;
              ctx.beginPath();
              ctx.moveTo(neck.x - 3, neck.y + 8);
              ctx.lineTo(j1x, j1y);
              ctx.lineTo(j2x, j2y);
              ctx.stroke();
              ctx.fillStyle = rig.repairArmsTimer > 0 ? '#34d399' : '#cbd5e1';
              ctx.beginPath();
              ctx.arc(j2x, j2y, 2.3, 0, Math.PI * 2);
              ctx.fill();
            }
          } else if (gid === 'takame_eudoki') {
            ctx.globalAlpha *= 0.5;
            for (let i = 0; i < 7; i++) {
              const ox = Math.sin(t * 1.5 + i * 1.9) * 16 - 4;
              const oy = ((t * 18 + i * 14) % 56) - 8;
              ctx.fillStyle = 'rgba(167,243,208,0.55)';
              ctx.beginPath();
              ctx.arc(pelvis.x + ox, pelvis.y + 38 - oy, 5 + (i % 3) * 2, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.globalAlpha *= 2;
            // scabbard
            ctx.strokeStyle = '#1f2937';
            ctx.lineWidth = 3.4;
            ctx.beginPath();
            ctx.moveTo(pelvis.x - 3, pelvis.y + 1);
            ctx.lineTo(pelvis.x - 22, pelvis.y + 13);
            ctx.stroke();
          } else if (gid === 'alkefor') {
            ctx.fillStyle = shade(suitC, -0.3);
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 1.3;
            const sw2 = Math.sin(t * 3 + ph) * 3 + (running ? 8 : 0);
            ctx.beginPath();
            ctx.moveTo(neck.x - 1, neck.y + 2);
            ctx.lineTo(neck.x - 14 - sw2, neck.y + 40);
            ctx.lineTo(pelvis.x + 12, pelvis.y + 34);
            ctx.lineTo(pelvis.x + 4, pelvis.y);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          } else if (gid === 'don_claire') {
            ctx.fillStyle = '#18181b';
            const sw3 = Math.sin(t * 5 + ph) * 3 + (running ? 8 : 0);
            ctx.beginPath();
            ctx.moveTo(pelvis.x - 1, pelvis.y - 2);
            ctx.lineTo(pelvis.x - 14 - sw3, pelvis.y + 26);
            ctx.lineTo(pelvis.x - 2, pelvis.y + 20);
            ctx.lineTo(pelvis.x + 6, pelvis.y + 24);
            ctx.closePath();
            ctx.fill();
          } else if (gid === 'soundwaste') {
            ctx.strokeStyle = aura;
            ctx.globalAlpha *= 0.6;
            ctx.lineWidth = 1.8;
            for (let i = 0; i < 3; i++) {
              const e = ((t * 1.8 + i / 3) % 1);
              ctx.globalAlpha = 0.5 * (1 - e);
              ctx.beginPath();
              ctx.arc(mid.x, mid.y, 18 + e * 26, 0, Math.PI * 2);
              ctx.stroke();
            }
          } else if (gid === 'allen') {
            ctx.globalCompositeOperation = 'lighter';
            const gl = ctx.createRadialGradient(mid.x, mid.y, 4, mid.x, mid.y, 34);
            gl.addColorStop(0, 'rgba(253,224,71,0.45)');
            gl.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = gl;
            ctx.beginPath();
            ctx.arc(mid.x, mid.y, 34, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#fde68a';
            ctx.globalAlpha = 0.7;
            ctx.lineWidth = 2;
            for (let i = 0; i < 3; i++) {
              const sy = neck.y + 4 + i * 6;
              ctx.beginPath();
              ctx.moveTo(neck.x - 3, sy);
              ctx.quadraticCurveTo(neck.x - 16 - i * 3, sy + 5 + Math.sin(t * 7 + i) * 3, neck.x - 24 - i * 5, sy + 2);
              ctx.stroke();
            }
          } else if (gid === 'anti_zero') {
            ctx.globalCompositeOperation = 'lighter';
            const k = Math.floor(t * 12);
            ctx.lineWidth = 3;
            ctx.lineCap = 'round';
            [['#22d3ee', -2.6], ['#f472b6', 2.6]].forEach(([col, off], i) => {
              ctx.strokeStyle = col as string;
              ctx.globalAlpha = 0.5;
              const jx = (rn(k + i * 7) - 0.5) * 3 + (off as number);
              ctx.beginPath();
              ctx.moveTo(pelvis.x + jx, pelvis.y);
              ctx.lineTo(neck.x + jx, neck.y);
              ctx.stroke();
              ctx.beginPath();
              ctx.arc(headC.x + jx, headC.y, 8, 0, Math.PI * 2);
              ctx.stroke();
            });
          } else if (gid === 'gingson') {
            // spinning coin near the back hand
            const cx2 = bHand.x + 2;
            const cy2 = bHand.y - 10 - Math.abs(Math.sin(t * 5 + ph)) * 8;
            const sq = Math.abs(Math.cos(t * 9));
            ctx.fillStyle = '#fbbf24';
            ctx.strokeStyle = '#92400e';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.ellipse(cx2, cy2, 3.6 * sq + 0.6, 3.6, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          } else if (gid === 'titran') {
            ctx.fillStyle = '#7c4a21';
            ctx.globalAlpha *= 0.75;
            for (let i = 0; i < 6; i++) {
              ctx.fillRect(mid.x - 9 + rn(i) * 16, mid.y - 16 + rn(i + 5) * 28, 3 + rn(i + 2) * 3, 2.4);
            }
          } else if (gid === 'morphing') {
            ctx.globalCompositeOperation = 'lighter';
            const hue = (t * 80) % 360;
            ctx.strokeStyle = `hsla(${hue},90%,65%,0.55)`;
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(pelvis.x - 4, pelvis.y);
            ctx.lineTo(neck.x - 4, neck.y);
            ctx.stroke();
            ctx.strokeStyle = `hsla(${(hue + 140) % 360},90%,65%,0.45)`;
            ctx.beginPath();
            ctx.moveTo(pelvis.x + 4, pelvis.y);
            ctx.lineTo(neck.x + 4, neck.y);
            ctx.stroke();
          }
          ctx.restore();
        };

        const gearHead = () => {
          ctx.save();
          if (gid === 'fifiare') {
            ctx.globalCompositeOperation = 'lighter';
            const c1 = blueForm ? 'rgba(96,165,250,0.95)' : 'rgba(251,146,60,0.95)';
            const c2 = blueForm ? 'rgba(224,242,254,0)' : 'rgba(253,224,71,0)';
            for (let i = -2; i <= 2; i++) {
              tongue(headC.x + i * 3.2 - 1, headC.y - 5, 3.2, 15 + (2 - Math.abs(i)) * 5 + Math.sin(t * 10 + i) * 3, i * 2.1, c1, c2);
            }
          } else if (gid === 'framezone') {
            ctx.fillStyle = '#facc15';
            ctx.beginPath();
            ctx.moveTo(headC.x - 7, headC.y - 4);
            ctx.lineTo(headC.x - 18 - (running ? 8 : 0), headC.y - 9);
            ctx.lineTo(headC.x - 8, headC.y - 8);
            ctx.closePath();
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(headC.x - 7, headC.y + 1);
            ctx.lineTo(headC.x - 17 - (running ? 8 : 0), headC.y + 3);
            ctx.lineTo(headC.x - 8, headC.y - 3);
            ctx.closePath();
            ctx.fill();
          } else if (gid === 'alkefor') {
            ctx.fillStyle = shade(suitC, -0.35);
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(headC.x - 11, headC.y - 6);
            ctx.lineTo(headC.x + 1, headC.y - 26);
            ctx.lineTo(headC.x + 11, headC.y - 6);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(headC.x - 13, headC.y - 6);
            ctx.lineTo(headC.x + 13, headC.y - 6);
            ctx.stroke();
          } else if (gid === 'don_claire') {
            ctx.fillStyle = '#18181b';
            ctx.fillRect(headC.x - 13, headC.y - 8, 26, 2.6);
            ctx.fillRect(headC.x - 7, headC.y - 16, 14, 9);
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(headC.x - 7, headC.y - 10, 14, 2);
          } else if (gid === 'gingson') {
            ctx.fillStyle = '#111827';
            ctx.fillRect(headC.x - 12, headC.y - 8, 24, 2.8);
            ctx.fillRect(headC.x - 7, headC.y - 21, 14, 14);
            ctx.fillStyle = '#16a34a';
            ctx.fillRect(headC.x - 7, headC.y - 11, 14, 3);
          } else if (gid === 'satanstar') {
            ctx.fillStyle = '#7f1d1d';
            ctx.strokeStyle = '#fca5a5';
            ctx.lineWidth = 1;
            [-1, 1].forEach((sx) => {
              ctx.beginPath();
              ctx.moveTo(headC.x + sx * 4, headC.y - 7);
              ctx.quadraticCurveTo(headC.x + sx * 12, headC.y - 12, headC.x + sx * 8, headC.y - 22);
              ctx.quadraticCurveTo(headC.x + sx * 5, headC.y - 14, headC.x + sx * 1.5, headC.y - 8);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
            });
          } else if (gid === 'slivetireste') {
            ctx.fillStyle = '#0891b2';
            ctx.beginPath();
            ctx.arc(headC.x - 0.5, headC.y - 1, 9.4, Math.PI * 0.9, Math.PI * 2.1);
            ctx.fill();
            ctx.fillStyle = 'rgba(165,243,252,0.85)';
            ctx.fillRect(headC.x + 0.5, headC.y - 3, 9, 4.6);
          } else if (gid === 'soundwaste') {
            ctx.fillStyle = '#111827';
            ctx.fillRect(headC.x - 8.5, headC.y - 4, 17, 11);
            const beat = Math.abs(Math.sin(t * 12));
            ctx.fillStyle = aura;
            ctx.beginPath();
            ctx.arc(headC.x - 3, headC.y + 1, 2.4 + beat * 1.3, 0, Math.PI * 2);
            ctx.arc(headC.x + 4, headC.y + 1, 2.4 + beat * 1.3, 0, Math.PI * 2);
            ctx.fill();
          } else if (gid === 'syphron') {
            ctx.fillStyle = '#cbd5e1';
            ctx.beginPath();
            ctx.arc(headC.x, headC.y, 9.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#334155';
            ctx.fillRect(headC.x - 1, headC.y + 2, 9, 5);
            ctx.fillStyle = aura;
            ctx.fillRect(headC.x + 1, headC.y - 2.6, 7, 2.6);
          } else if (gid === 'takame_eudoki') {
            ctx.fillStyle = '#e5e7eb';
            ctx.fillRect(headC.x - 9, headC.y - 4.2, 18, 2.3);
            ctx.fillStyle = '#111827';
            ctx.beginPath();
            ctx.arc(headC.x - 0.5, headC.y - 1, 9, Math.PI, Math.PI * 2);
            ctx.fill();
          } else if (gid === 'omnix') {
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(headC.x - 9, headC.y - 8, 18, 15);
            ctx.fillStyle = '#2dd4bf';
            const bl = Math.floor(t * 3) % 2;
            ctx.fillRect(headC.x + 0.5, headC.y - 3, 8, 2.4);
            ctx.fillRect(headC.x + 0.5, headC.y + 1.2, bl ? 5 : 8, 2);
            ctx.strokeStyle = '#2dd4bf';
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.moveTo(headC.x - 3, headC.y - 8);
            ctx.lineTo(headC.x - 3, headC.y - 15);
            ctx.stroke();
            ctx.fillStyle = '#2dd4bf';
            ctx.beginPath();
            ctx.arc(headC.x - 3, headC.y - 16, 1.8, 0, Math.PI * 2);
            ctx.fill();
          } else if (gid === 'gigamonit') {
            ctx.fillStyle = '#fef3c7';
            ctx.strokeStyle = '#7c2d12';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.ellipse(headC.x + 1.2, headC.y - 5.4, 3.6, 2, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#dc2626';
            ctx.beginPath();
            ctx.arc(headC.x + 1.2, headC.y - 5.4, 1.1, 0, Math.PI * 2);
            ctx.fill();
          } else if (gid === 'titran') {
            ctx.fillStyle = '#92583a';
            ctx.strokeStyle = '#3b2415';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.rect(headC.x - 9, headC.y - 9, 18, 17);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#fbbf24';
            ctx.fillRect(headC.x - 1, headC.y - 4, 9, 2.6);
            ctx.strokeStyle = '#3b2415';
            ctx.beginPath();
            ctx.moveTo(headC.x, headC.y - 9);
            ctx.lineTo(headC.x, headC.y - 15);
            ctx.stroke();
          } else if (gid === 'hazarillo') {
            ctx.fillStyle = '#8a7650';
            ctx.beginPath();
            ctx.ellipse(headC.x + 2, headC.y + 1, 11.5, 8.4, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#6b5a3f';
            ctx.beginPath();
            ctx.moveTo(headC.x + 9, headC.y - 1);
            ctx.lineTo(headC.x + 18, headC.y + 3);
            ctx.lineTo(headC.x + 9, headC.y + 6);
            ctx.closePath();
            ctx.fill();
          } else if (gid === 'morphing') {
            ctx.strokeStyle = `hsl(${(t * 120) % 360},85%,70%)`;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.arc(headC.x, headC.y, 10, 0, Math.PI * 2);
            ctx.stroke();
          } else if (gid === 'anti_zero') {
            ctx.globalCompositeOperation = 'lighter';
            const k = Math.floor(t * 14);
            ctx.fillStyle = '#ffffff';
            ctx.globalAlpha = 0.6;
            ctx.fillRect(headC.x - 9 + rn(k) * 6, headC.y - 4 + rn(k + 3) * 8, 7, 2);
          }
          ctx.restore();
        };

        const gearHand = (hx: number, hy: number) => {
          ctx.save();
          if (gid === 'don_claire') {
            [[hx, hy], [bHand.x, bHand.y]].forEach(([gx, gy]) => {
              ctx.fillStyle = '#1f2937';
              ctx.fillRect(gx - 1, gy - 3, 14, 5);
              ctx.fillRect(gx, gy + 1, 4, 7);
              ctx.fillStyle = '#fbbf24';
              ctx.fillRect(gx + 11, gy - 3, 2, 2);
            });
            if (kind === 'cast' || (kind === 'ult' && atkP >= 0)) {
              ctx.globalCompositeOperation = 'lighter';
              ctx.fillStyle = '#fde68a';
              ctx.beginPath();
              ctx.arc(hx + 16, hy - 1, 4 + a * 3, 0, Math.PI * 2);
              ctx.fill();
            }
          } else if (gid === 'takame_eudoki' && !blade) {
            ctx.strokeStyle = '#e5e7eb';
            ctx.lineWidth = 2.4;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(hx, hy + 1);
            ctx.lineTo(hx + 20, hy - 14);
            ctx.stroke();
            ctx.strokeStyle = '#34d399';
            ctx.lineWidth = 1;
            ctx.stroke();
          } else if (gid === 'slivetireste') {
            const k = kind === 'slash' || (kind === 'punch' && atkP >= 0);
            ctx.strokeStyle = '#67e8f9';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(hx, hy);
            const ex = hx + 6 + (k ? 28 + a * 10 : 4);
            ctx.quadraticCurveTo(hx + 14, hy + (k ? -8 : 14) + Math.sin(t * 10) * 3, ex, hy + (k ? 0 : 9));
            ctx.stroke();
          } else if (gid === 'gingson') {
            ctx.fillStyle = '#16a34a';
            ctx.fillRect(hx - 3, hy + 2, 6, 2.4);
            ctx.globalCompositeOperation = 'lighter';
            ctx.fillStyle = '#86efac';
            ctx.beginPath();
            ctx.arc(hx, hy + 3, 2 + Math.sin(t * 8) * 0.6, 0, Math.PI * 2);
            ctx.fill();
          } else if (gid === 'syphron' && (kind === 'punch' || kind === 'kick' || kind === 'slash') && atkP >= 0) {
            ctx.strokeStyle = '#d1fae5';
            ctx.lineWidth = 3.2;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(hx, hy);
            ctx.lineTo(hx + 14, hy - 4);
            ctx.lineTo(hx + 22, hy + 1);
            ctx.stroke();
          } else if (gid === 'allen' || gid === 'fifiare') {
            ctx.globalCompositeOperation = 'lighter';
            const col = blueForm ? '#93c5fd' : gid === 'allen' ? '#fde047' : '#fb923c';
            const gl = ctx.createRadialGradient(hx, hy, 0, hx, hy, 11);
            gl.addColorStop(0, '#ffffff');
            gl.addColorStop(0.4, col);
            gl.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = gl;
            ctx.beginPath();
            ctx.arc(hx, hy, 11, 0, Math.PI * 2);
            ctx.fill();
          } else if (gid === 'framezone') {
            ctx.globalCompositeOperation = 'lighter';
            const k = Math.floor(t * 20);
            bolt(hx, hy, hx + 14, hy + (rn(k) - 0.5) * 12, k, 8, '#fef08a', 1.6);
            bolt(hx, hy, hx + 10, hy + (rn(k + 5) - 0.5) * 14, k + 4, 8, '#67e8f9', 1.2);
          } else if (gid === 'soundwaste' && atkP >= 0) {
            ctx.strokeStyle = aura;
            ctx.lineWidth = 2;
            ctx.globalCompositeOperation = 'lighter';
            for (let i = 0; i < 2; i++) {
              ctx.beginPath();
              ctx.arc(hx + 6 + i * 7, hy, 8 + i * 5, -0.9, 0.9);
              ctx.stroke();
            }
          } else if (gid === 'alkefor') {
            const ox = Math.cos(t * 2.4) * 5;
            const oy = -16 + Math.sin(t * 3) * 3;
            ctx.fillStyle = '#fde68a';
            ctx.strokeStyle = '#92400e';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(hx + ox - 3, hy + oy + 6);
            ctx.lineTo(hx + ox - 2, hy + oy - 1);
            ctx.lineTo(hx + ox + 2, hy + oy - 1);
            ctx.lineTo(hx + ox + 3, hy + oy + 6);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(hx + ox, hy + oy - 4, 3, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        };

        // soundwaste speaker stack on the torso, framezone/other chest details
        const gearTorso = () => {
          ctx.save();
          if (gid === 'soundwaste') {
            const beat = Math.abs(Math.sin(t * 12 + ph));
            for (let r = 0; r < 4; r++) {
              for (let c = 0; c < 2; c++) {
                const sx2 = mid.x - 4 + c * 7;
                const sy2 = mid.y - 11 + r * 7;
                ctx.fillStyle = '#0f172a';
                ctx.fillRect(sx2 - 3, sy2 - 3, 6.2, 6.2);
                ctx.fillStyle = aura;
                ctx.beginPath();
                ctx.arc(sx2, sy2, 1.5 + beat * 0.9, 0, Math.PI * 2);
                ctx.fill();
              }
            }
          } else if (gid === 'omnix') {
            ctx.strokeStyle = '#2dd4bf';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(mid.x - 5, mid.y - 12);
            ctx.lineTo(mid.x - 5, mid.y - 2);
            ctx.lineTo(mid.x + 3, mid.y - 2);
            ctx.lineTo(mid.x + 3, mid.y + 8);
            ctx.moveTo(mid.x + 5, mid.y - 10);
            ctx.lineTo(mid.x + 5, mid.y + 12);
            ctx.stroke();
            ctx.fillStyle = '#2dd4bf';
            ctx.fillRect(mid.x - 1.5, mid.y - 7, 3, 3);
          } else if (gid === 'gigamonit') {
            ctx.fillStyle = '#7c2d12';
            ctx.beginPath();
            ctx.arc(shFront.x + 1, shFront.y - 1, 8.4, 0, Math.PI * 2);
            ctx.arc(shBack.x - 1, shBack.y - 1, 7.4, 0, Math.PI * 2);
            ctx.fill();
          } else if (gid === 'titran') {
            ctx.strokeStyle = '#3b2415';
            ctx.lineWidth = 1.4;
            ctx.strokeRect(mid.x - 7, mid.y - 12, 14, 24);
            ctx.beginPath();
            ctx.moveTo(mid.x - 7, mid.y);
            ctx.lineTo(mid.x + 7, mid.y);
            ctx.stroke();
          } else if (gid === 'don_claire') {
            ctx.fillStyle = '#7f1d1d';
            ctx.fillRect(mid.x - 7, mid.y + 6, 14, 4);
          }
          ctx.restore();
        };

        // swoosh: bright trail following the striking limb
        const swoosh = (ax: number, ay: number, bx: number, by: number) => {
          if (a < 0.3) return;
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const g = ctx.createLinearGradient(ax, ay, bx, by);
          g.addColorStop(0, 'rgba(255,255,255,0)');
          g.addColorStop(1, aura);
          ctx.strokeStyle = g;
          ctx.lineWidth = 7 * Math.min(1, a);
          ctx.lineCap = 'round';
          ctx.globalAlpha = 0.65;
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 - 8, bx, by);
          ctx.stroke();
          ctx.restore();
        };

        // scarf / cloth trailing behind the neck
        ctx.save();
        ctx.strokeStyle = aura;
        ctx.lineCap = 'round';
        ctx.lineWidth = 4;
        ctx.globalAlpha *= 0.85;
        const wave = Math.sin(t * 9 + ph) * 3;
        const drag = running ? 26 : 12 + Math.abs(rig.vx) * 1.5;
        ctx.beginPath();
        ctx.moveTo(neck.x - 2, neck.y + 1);
        ctx.quadraticCurveTo(neck.x - drag * 0.5, neck.y + 4 + wave, neck.x - drag, neck.y + 2 - wave);
        ctx.stroke();
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(neck.x - 2, neck.y + 3);
        ctx.quadraticCurveTo(neck.x - drag * 0.45, neck.y + 9 - wave, neck.x - drag * 0.85, neck.y + 10 + wave);
        ctx.stroke();
        ctx.restore();

        gearBack();

        // back arm + back leg
        limb(shBack, bHand, L.upper, L.fore, 1, suitBack, 5.4 * build, shade(aura, -0.25), 3.4);
        limb(hipBack, bFoot, L.thigh, L.shin, -1, suitBack, 6.6 * build, '#1b2420', 4.2);

        // torso
        ctx.lineCap = 'round';
        ctx.strokeStyle = suitC;
        ctx.lineWidth = 14 * build;
        ctx.beginPath();
        ctx.moveTo(pelvis.x, pelvis.y - 2);
        ctx.lineTo(neck.x, neck.y + 3);
        ctx.stroke();
        // belt
        ctx.strokeStyle = aura;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(pelvis.x - 5.5 * build, pelvis.y - 1);
        ctx.lineTo(pelvis.x + 5.5 * build, pelvis.y - 1.5);
        ctx.stroke();
        // chest emblem
        const chest = { x: (pelvis.x + neck.x) / 2 + 1, y: (pelvis.y + neck.y) / 2 };
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.beginPath();
        ctx.arc(chest.x, chest.y, 6.8, 0, Math.PI * 2);
        ctx.fill();
        drawCanvasSigil(ctx, sigil, chest.x, chest.y, 15, flashing ? '#131b18' : '#ffffff');

        gearTorso();

        // role silhouettes on the shoulders
        if (role === 'tank' || role === 'dealer') {
          ctx.fillStyle = role === 'tank' ? shade(suitC, 0.18) : aura;
          ctx.beginPath();
          if (role === 'tank') {
            ctx.arc(shFront.x + 1, shFront.y - 1, 6.6, 0, Math.PI * 2);
          } else {
            ctx.moveTo(shFront.x - 4, shFront.y);
            ctx.lineTo(shFront.x + 1, shFront.y - 13);
            ctx.lineTo(shFront.x + 6, shFront.y + 1);
          }
          ctx.fill();
        }
        if (role === 'ranged') {
          ctx.fillStyle = '#1b2420';
          ctx.fillRect(neck.x - 12, neck.y + 2, 6, 17);
          ctx.fillStyle = aura;
          ctx.fillRect(neck.x - 12, neck.y + 2, 6, 3);
        }

        // front leg
        limb(hipFront, fFoot, L.thigh, L.shin, -1, suitC, 7 * build, '#1b2420', 4.6);

        // head
        ctx.fillStyle = skin;
        ctx.beginPath();
        ctx.arc(headC.x, headC.y, 8.4, 0, Math.PI * 2);
        ctx.fill();
        // helmet / hair by role
        ctx.fillStyle = role === 'infiltrator' ? shade(suit, -0.5) : shade(suit, -0.25);
        ctx.beginPath();
        if (role === 'infiltrator') {
          ctx.arc(headC.x - 0.5, headC.y - 0.5, 9.8, Math.PI * 0.55, Math.PI * 2.15);
          ctx.lineTo(headC.x - 16, headC.y + 8);
        } else {
          ctx.arc(headC.x - 0.5, headC.y - 1, 8.9, Math.PI * 0.95, Math.PI * 2.05);
        }
        ctx.fill();
        if (role === 'dealer') {
          ctx.fillStyle = aura;
          [-1, 1].forEach((sx) => {
            ctx.beginPath();
            ctx.moveTo(headC.x + sx * 3, headC.y - 7);
            ctx.lineTo(headC.x + sx * 6, headC.y - 16);
            ctx.lineTo(headC.x + sx * 8, headC.y - 6);
            ctx.fill();
          });
        }
        if (role === 'tank') {
          ctx.fillStyle = aura;
          ctx.fillRect(headC.x - 1, headC.y - 12, 2.4, 5);
        }
        if (role === 'fighter') {
          ctx.strokeStyle = aura;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(headC.x - 7, headC.y - 2);
          ctx.quadraticCurveTo(headC.x - 16, headC.y + wave, headC.x - 22 - (running ? 6 : 0), headC.y + 2 - wave);
          ctx.stroke();
        }
        if (role === 'freedom') {
          ctx.strokeStyle = aura;
          ctx.lineWidth = 1.6;
          ctx.globalAlpha *= 0.9;
          ctx.beginPath();
          ctx.ellipse(headC.x, headC.y - 13, 8, 2.6, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha /= 0.9;
        }
        gearHead();

        // glowing visor eyes
        ctx.save();
        ctx.shadowColor = aura;
        ctx.shadowBlur = 8;
        ctx.fillStyle = flashing ? '#ffffff' : aura;
        const eyeH = hit > 0.3 ? 1 : 2.4;
        ctx.fillRect(headC.x + 0.5, headC.y - 1.2, role === 'ranged' ? 8 : 6, eyeH);
        ctx.restore();

        // front arm (and weapon / energy)
        const fk = limb(shFront, fHand, L.upper, L.fore, 1, suitC, 5.8 * build, aura, 3.9);
        gearHand(fk.hx, fk.hy);
        if (kind === 'punch' || kind === 'kick') {
          if (atkP >= 0) {
            const sf = kind === 'kick' ? { x: fFoot.x, y: fFoot.y } : { x: fk.hx, y: fk.hy };
            swoosh(sf.x - 30, sf.y + (kind === 'kick' ? 12 : 2), sf.x, sf.y);
          }
        }
        if (blade) {
          const ang = Math.atan2(fk.hy - fk.ey, fk.hx - fk.ex);
          ctx.save();
          ctx.translate(fk.hx, fk.hy);
          ctx.rotate(ang);
          ctx.globalCompositeOperation = 'lighter';
          ctx.shadowColor = aura;
          ctx.shadowBlur = 14;
          ctx.strokeStyle = aura;
          ctx.lineWidth = 5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-3, 0);
          ctx.lineTo(40, 0);
          ctx.stroke();
          ctx.shadowBlur = 0;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.8;
          ctx.stroke();
          ctx.restore();
        }
        if (orb > 0) {
          const ox = (fk.hx + bHand.x) / 2 + 5;
          const oy = (fk.hy + bHand.y) / 2;
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const g = ctx.createRadialGradient(ox, oy, 0, ox, oy, orb * 1.9);
          g.addColorStop(0, 'rgba(255,255,255,0.95)');
          g.addColorStop(0.35, aura);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(ox, oy, orb * 1.9, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        ctx.restore();
      };

      const drawFighter = (fighter: Combatant, rig: FighterRig, total: number) => {
        const bob = rig.hp > 0 ? Math.sin(nowSec * 3.4 + rig.orbitPhase) * 3.5 : 0;
        const fx = rig.x;
        const fy = rig.y + bob;
        const isA = rig.side === 'A';
        const isDown = rig.hp <= 0;
        const basePrimary = isA ? (dark ? '#e05656' : '#a42c2d') : dark ? '#5398db' : '#1e5274';
        const primary = rig.mimicColor || basePrimary;
        const activeSigil = rig.mimicSigil || fighter.sigil;
        const aura = getSigilAuraColor(activeSigil, primary);
        const baseRadius = total >= 5 ? 18 : total >= 3 ? 21 : total === 2 ? 25 : 31;
        const figH = baseRadius * (total >= 3 ? 2.3 : total === 2 ? 2.6 : 3);
        const figU = figH / 100;
        const halfH = figH / 2;
        const faceDir = isA ? 1 : -1;

        rig.trail.forEach((tr) => {
          ctx.save();
          ctx.globalAlpha = Math.max(0, tr.alpha * 0.4);
          ctx.beginPath();
          ctx.ellipse(tr.x, tr.y, baseRadius * 0.62, figH * 0.42, 0, 0, Math.PI * 2);
          ctx.fillStyle = aura;
          ctx.fill();
          ctx.restore();
        });

        ctx.fillStyle = dark ? 'rgba(0,0,0,0.42)' : 'rgba(19,27,24,0.14)';
        ctx.beginPath();
        ctx.ellipse(fx, rig.homeY + figH * 0.47, baseRadius * (0.95 + rig.koProgress * 0.5), 7, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(rig.tilt + rig.spinAngle);
        ctx.scale(rig.scale, rig.scale);
        ctx.globalAlpha = isDown ? 0.35 : rig.alpha;

        // Syphron Mechanical Repair Suit back appendages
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

        // Takame swirling Indestructible Smoke aura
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

        if (!isDown) {
          const haloPulse = 1 + Math.sin(nowSec * 5 + rig.orbitPhase) * 0.08;
          ctx.strokeStyle = aura;
          ctx.globalAlpha = 0.28 * rig.alpha;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(0, 0, baseRadius * 1.1 * haloPulse, figH * 0.58 * haloPulse, 0, 0, Math.PI * 2);
          ctx.stroke();

          for (let n = 0; n < 3; n++) {
            const ang = rig.orbitPhase + (n * Math.PI * 2) / 3;
            const ox = Math.cos(ang) * (baseRadius * 1.2);
            const oy = Math.sin(ang) * (figH * 0.5);
            ctx.fillStyle = aura;
            ctx.globalAlpha = 0.72 * rig.alpha;
            ctx.beginPath();
            ctx.arc(ox, oy, 2.8, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = rig.alpha;
        }

        // Protective Force Field / Untouchable / Adaptation dome
        if (!isDown && rig.shieldTimer > 0) {
          ctx.strokeStyle = fighter.id === 'syphron' ? '#34d399' : '#fbbf24';
          ctx.lineWidth = 2.5;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.ellipse(0, 0, baseRadius * 1.3, figH * 0.62, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        const isWinner =
          Boolean(simulation) &&
          currentPhases >= 4 &&
          eventCursor >= totalEvents &&
          simulation?.winnerSide === rig.side;
        drawHumanoid(fighter, rig, figU, primary, aura, activeSigil, faceDir, isWinner && !isDown);

        if (isWinner) {
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.ellipse(0, figH * 0.47, baseRadius + 14, 8, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();

        // Nameplate + Role + Exact HP bar + Ultimate Charge Bar + Charged Pips
        ctx.save();
        ctx.globalAlpha = isDown ? 0.45 : 1;
        ctx.font = '700 11px "Manrope", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = dark ? '#f2efe9' : '#131b18';
        ctx.fillText(fighter.shortLabel, fx, fy - halfH - 26);

        const barW = total >= 5 ? 54 : total >= 3 ? 62 : 78;
        const barH = 5.5;
        const bx = fx - barW / 2;
        const by = fy - halfH - 20;
        ctx.fillStyle = dark ? '#293832' : '#cfd9d4';
        ctx.fillRect(bx, by, barW, barH);
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(bx, by, (barW * Math.max(0, Math.min(100, rig.burnHp))) / 100, barH);
        ctx.fillStyle = rig.displayHp > 45 ? '#36986d' : rig.displayHp > 20 ? '#dfa53a' : '#e05656';
        ctx.fillRect(bx, by, (barW * Math.max(0, Math.min(100, rig.displayHp))) / 100, barH);

        // Ultimate Charge Bar right below HP
        const ultY = by + barH + 2;
        ctx.fillStyle = dark ? '#1a2722' : '#e3eae6';
        ctx.fillRect(bx, ultY, barW, 3);
        ctx.fillStyle = rig.ultCharge >= 100 ? '#f59e0b' : '#eab308';
        ctx.fillRect(bx, ultY, (barW * Math.max(0, Math.min(100, rig.ultCharge))) / 100, 3);

        // Charged Attack Stack Pips + Role & HP label below fighter
        const pipsCount = Math.max(1, rig.chargedEvery);
        const pipGap = 6;
        const pipStartX = fx - ((pipsCount - 1) * pipGap) / 2;
        const pipY = fy + halfH + 10;
        for (let p = 0; p < pipsCount; p++) {
          const lit = p < rig.basicStack;
          ctx.beginPath();
          ctx.arc(pipStartX + p * pipGap, pipY, 2.2, 0, Math.PI * 2);
          ctx.fillStyle = lit ? '#38bdf8' : dark ? '#394d45' : '#b2c1ba';
          ctx.fill();
        }

        ctx.font = '600 9px "IBM Plex Mono", monospace';
        ctx.fillStyle = dark ? '#c0cbc6' : '#43534d';
        const roleTag = ROLE_META[fighter.role].label.toUpperCase();
        ctx.fillText(
          `${roleTag} · ${Math.max(0, Math.round(rig.hpVal))}/${rig.maxHp}`,
          fx,
          fy + halfH + 22
        );

        // Live active status tag badge (BLEND, ADAPTED, ABSORBED, LOOPED, etc.)
        if (rig.statusTag && rig.statusTimer > 0) {
          ctx.globalAlpha = Math.min(1, rig.statusTimer);
          ctx.font = '800 9px "IBM Plex Mono", monospace';
          ctx.fillStyle = '#fbbf24';
          ctx.fillText(`[${rig.statusTag}]`, fx, fy - halfH - 38);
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
        if (bm.jagged) {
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
        if (pr.kind === 'bullet' || pr.kind === 'sword') {
          ctx.lineWidth = pr.kind === 'sword' ? 4 : 3;
          ctx.beginPath();
          ctx.moveTo(px - (pr.x1 - pr.x0) * 0.1, py - (pr.y1 - pr.y0) * 0.1);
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

      // Additive glow layer: slashes, shockwaves, spark streaks and impact flares
      slashes.forEach((sl) => {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.translate(sl.x, sl.y);
        ctx.rotate(sl.angle);
        ctx.globalAlpha = Math.max(0, sl.life);
        ctx.strokeStyle = sl.color;
        ctx.shadowColor = sl.color;
        ctx.shadowBlur = 16;
        ctx.lineWidth = sl.width * sl.life;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-sl.length / 2, 0);
        ctx.quadraticCurveTo(0, -16, sl.length / 2, 0);
        ctx.stroke();
        // bright white core
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#ffffff';
        ctx.globalAlpha = Math.max(0, sl.life) * 0.8;
        ctx.lineWidth = Math.max(1, sl.width * sl.life * 0.3);
        ctx.stroke();
        ctx.restore();
      });

      shockwaves.forEach((sw) => {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.max(0, sw.life);
        ctx.strokeStyle = sw.color;
        ctx.shadowColor = sw.color;
        ctx.shadowBlur = 14;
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
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.max(0, p.life);
        const speed = Math.hypot(p.vx, p.vy);
        if (speed > 2.6) {
          // fast sparks are drawn as streaks along their motion
          ctx.strokeStyle = p.color;
          ctx.lineCap = 'round';
          ctx.lineWidth = Math.max(1, p.size * 0.7);
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 2.4, p.y - p.vy * 2.4);
          ctx.stroke();
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });

      flares.forEach((fl) => {
        const t = Math.max(0, fl.life);
        const r = fl.size * (1.25 - t * 0.55);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.translate(fl.x, fl.y);
        const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
        glow.addColorStop(0, `rgba(255,255,255,${0.85 * t})`);
        glow.addColorStop(0.35, fl.color);
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = 0.55 * t;
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        // four-point lens star
        ctx.globalAlpha = t;
        ctx.strokeStyle = '#ffffff';
        ctx.lineCap = 'round';
        ctx.lineWidth = 2.2 * t + 0.6;
        for (let k = 0; k < 2; k++) {
          ctx.save();
          ctx.rotate(fl.rot + (k * Math.PI) / 2);
          ctx.beginPath();
          ctx.moveTo(-r * 0.95, 0);
          ctx.lineTo(r * 0.95, 0);
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      });

      floatTexts.forEach((f) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, f.life);
        const pop = 1 + Math.max(0, f.life - 0.8) * (f.isFinisher ? 3 : f.isCrit ? 3.5 : 2.5);
        const tx = Math.min(width - 90, Math.max(90, f.x));
        ctx.translate(tx, f.y);
        ctx.scale(pop, pop);
        ctx.translate(-tx, -f.y);
        ctx.font = f.isFinisher
          ? '800 17px "IBM Plex Mono", monospace'
          : f.isCrit
            ? '800 14px "IBM Plex Mono", monospace'
            : '700 12px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.lineWidth = 3;
        ctx.strokeStyle = dark ? '#0e1613' : '#ffffff';
        ctx.strokeText(f.text, tx, f.y);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, tx, f.y);
        ctx.restore();
      });

      if (cineData) drawUltimate(ctx, cineData, 'front');

      if (impactFlash > 0) {
        ctx.fillStyle = `rgba(254, 240, 138, ${impactFlash * 0.28})`;
        ctx.fillRect(0, 0, width, height);
      }

      ctx.restore();

      // Cinematic ultimate / finisher layer (screen space)
      if (ultFx > 0.01) {
        const e = ultFx;
        const intro = Math.min(1, (1 - e) * 7); // bars slam in quickly
        const outro = Math.min(1, e * 3); // and ease out at the end
        const k = intro * outro;

        // dim the arena and tint the edges with the attacker's color
        const dim = ctx.createRadialGradient(width / 2, height / 2, height * 0.25, width / 2, height / 2, width * 0.65);
        dim.addColorStop(0, 'rgba(0,0,0,0)');
        dim.addColorStop(1, `rgba(0,0,0,${0.55 * k})`);
        ctx.fillStyle = dim;
        ctx.fillRect(0, 0, width, height);

        // radial speed lines converging on the impact point
        const fx = width / 2 + (ultX - camFocusX) * camZoom;
        const fy = height / 2 + (ultY - camFocusY) * camZoom;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = ultColor;
        ctx.lineCap = 'round';
        const lineCount = 34;
        for (let i = 0; i < lineCount; i++) {
          const ang = (i / lineCount) * Math.PI * 2 + Math.sin(i * 12.9898) * 0.08;
          const inner = 70 + ((i * 37) % 60) + (1 - e) * 40;
          const outer = inner + 140 + ((i * 53) % 120);
          ctx.globalAlpha = 0.5 * k * (0.35 + ((i * 29) % 10) / 16);
          ctx.lineWidth = 1 + ((i * 17) % 3);
          ctx.beginPath();
          ctx.moveTo(fx + Math.cos(ang) * inner, fy + Math.sin(ang) * inner * 0.8);
          ctx.lineTo(fx + Math.cos(ang) * outer, fy + Math.sin(ang) * outer * 0.8);
          ctx.stroke();
        }
        ctx.restore();

        // cinematic letterbox bars
        const barH = 30 * k;
        ctx.fillStyle = 'rgba(0,0,0,0.92)';
        ctx.fillRect(0, 0, width, barH);
        ctx.fillRect(0, height - barH, width, barH);
        ctx.fillStyle = ultColor;
        ctx.globalAlpha = 0.85 * k;
        ctx.fillRect(0, barH - 2, width, 2);
        ctx.fillRect(0, height - barH, width, 2);
        ctx.globalAlpha = 1;

        // chromatic split ghost on the first moments of the hit
        if (e > 0.7) {
          const off = (e - 0.7) * 22;
          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          ctx.globalAlpha = 0.28;
          ctx.drawImage(canvas, off * dpr, 0, canvas.width, canvas.height, 0, 0, width, height);
          ctx.drawImage(canvas, -off * dpr, 0, canvas.width, canvas.height, 0, 0, width, height);
          ctx.restore();
        }
      }

      if (cine) {
        const kIn = Math.min(1, cine.t / 0.35);
        const kOut = 1 - Math.max(0, Math.min(1, (cine.t - (ULT_TIMING.dur - 0.3)) / 0.3));
        const k = kIn * kOut;
        const barH = 30 * k;
        ctx.fillStyle = 'rgba(0,0,0,0.92)';
        ctx.fillRect(0, 0, width, barH);
        ctx.fillRect(0, height - barH, width, barH);
        ctx.fillStyle = cine.aura;
        ctx.globalAlpha = 0.85 * k;
        ctx.fillRect(0, barH - 2, width, 2);
        ctx.fillRect(0, height - barH, width, 2);
        ctx.globalAlpha = 1;
      }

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
      const centerTag = !simulation
        ? 'READY'
        : currentPhases >= 4 && eventCursor >= totalEvents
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
  }, [replayNonce, simulation, simulationKey, teamA, teamB]);

  return (
    <div className="board-card rounded-2xl overflow-hidden border border-[#cfd9d4] dark:border-[#293832] flex flex-col">
      <div className="px-5 py-3.5 border-b border-[#cfd9d4] dark:border-[#293832] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5 min-w-0">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#28664b] dark:text-[#36986d]">
            Animated Fight Stage · {teamA.length}v{teamB.length}
          </span>
          <p className="text-xs text-[#43534d] dark:text-[#c0cbc6] truncate" aria-live="polite">
            {activeCaption}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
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

          <button
            type="button"
            role="switch"
            aria-checked={cutscenesOn}
            onClick={() => {
              const next = !cutscenesOn;
              setCutscenesOn(next);
              try {
                window.localStorage.setItem(CUTSCENE_KEY, next ? 'on' : 'off');
              } catch {
                /* storage unavailable */
              }
            }}
            className="min-h-[34px] px-3 py-1 rounded-lg border border-[#cfd9d4] dark:border-[#293832] bg-[#eef2f0] dark:bg-[#1e2c27] text-xs font-semibold text-[#131b18] dark:text-[#f2efe9] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Film className="w-3.5 h-3.5" aria-hidden="true" />
            Cutscenes: {cutscenesOn ? 'On' : 'Off'}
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

        {cineActive && (
          <button
            type="button"
            onClick={() => {
              skipCineRef.current = true;
            }}
            className="absolute right-3 bottom-9 z-20 min-h-[30px] px-2.5 py-1 rounded-lg border border-white/25 bg-black/55 text-[11px] font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer hover:bg-black/75"
          >
            <FastForward className="w-3.5 h-3.5" aria-hidden="true" />
            Skip
          </button>
        )}
      </div>
    </div>
  );
}
