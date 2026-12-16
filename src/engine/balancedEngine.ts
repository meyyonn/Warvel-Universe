import type {
  Combatant,
  CombatantStats,
  CombatRole,
  FightKeyframeEvent,
  KitAbility,
  KitEffectKind,
  KitSlotType,
} from '../types/warvel';

/**
 * Balanced Fight rules
 * --------------------
 * Every fighter gets the same HP, the same total stat budget, the same meter
 * rules and the same power budget per ability slot. Canon lore, hax and
 * one-hit rules are ignored. What stays is each fighter's role, a light echo of
 * their own stat shape, and the *type* of effect their abilities have.
 */

export const BALANCED_HP = 200;
export const BALANCED_STAT_TOTAL = 400;
export const BALANCED_CHARGED_EVERY = 3;
export const BALANCED_ULT_MAX = 100;
export const BALANCED_BASE_ROUNDS = 12;

const SLOT_POWER: Record<KitSlotType, number> = {
  passive: 0,
  attack: 1,
  charged: 1.9,
  ultimate: 3.1,
};

// Effect strength relative to a basic attack
const SLOT_EFFECT: Record<KitSlotType, number> = {
  passive: 0,
  attack: 1,
  charged: 1.6,
  ultimate: 2.4,
};

// Every template sums to BALANCED_STAT_TOTAL
export const ROLE_TEMPLATES: Record<CombatRole, CombatantStats> = {
  tank: { offense: 73, defense: 94, tactics: 83, hax: 67, mobility: 83 },
  fighter: { offense: 77, defense: 73, tactics: 82, hax: 74, mobility: 94 },
  ranged: { offense: 85, defense: 64, tactics: 87, hax: 83, mobility: 81 },
  dealer: { offense: 87, defense: 54, tactics: 83, hax: 86, mobility: 90 },
  freedom: { offense: 82, defense: 66, tactics: 76, hax: 85, mobility: 91 },
  infiltrator: { offense: 85, defense: 58, tactics: 95, hax: 77, mobility: 85 },
};

const STAT_KEYS: Array<keyof CombatantStats> = ['offense', 'defense', 'tactics', 'hax', 'mobility'];

/** Share of the final stats that comes from the fighter's own canon shape. */
const OWN_SHAPE_WEIGHT = 0.15;

/**
 * Small point transfers (each sums to zero) found by playing every fighter against
 * every other fighter thousands of times. They keep the stat budget at exactly
 * BALANCED_STAT_TOTAL while pulling each kit's overall win rate toward 50%.
 */
export const FIGHTER_TWEAKS: Record<string, Partial<CombatantStats>> = {
  alkefor: { offense: 1, defense: -1 },
  allen: { offense: -3, defense: 3 },
  anti_zero: { offense: 5, defense: -5 },
  don_claire: { offense: -6, defense: 6 },
  gigamonit: { offense: -6, defense: 6 },
  gingson: { offense: 5, defense: -5 },
  hazarillo: { offense: 6, defense: -6 },
  morphing: { offense: -1, defense: 1 },
  satanstar: { offense: -1, defense: 1 },
  slivetireste: { offense: 4, defense: -4 },
  syphron: { offense: 6, defense: -6 },
  takame_eudoki: { offense: -7, defense: 7 },
  titran: { offense: -2, defense: 2 },
  fifiare: { offense: -3, defense: 3 },
  framezone: { offense: 6, defense: -6 },
  omnix: { offense: 7, defense: -7 },
};

export function balanceStats(fighter: Combatant): CombatantStats {
  const template = ROLE_TEMPLATES[fighter.role] ?? ROLE_TEMPLATES.fighter;
  const ownTotal = STAT_KEYS.reduce((sum, k) => sum + fighter.stats[k], 0) || 1;

  const out = {} as CombatantStats;
  let total = 0;
  for (const k of STAT_KEYS) {
    const own = (fighter.stats[k] * BALANCED_STAT_TOTAL) / ownTotal;
    out[k] = Math.round(template[k] * (1 - OWN_SHAPE_WEIGHT) + own * OWN_SHAPE_WEIGHT);
    total += out[k];
  }

  const tweak = FIGHTER_TWEAKS[fighter.id];
  if (tweak) {
    for (const k of STAT_KEYS) {
      const delta = tweak[k] ?? 0;
      out[k] += delta;
      total += delta;
    }
  }

  // Fix rounding so every fighter has exactly the same budget
  let diff = BALANCED_STAT_TOTAL - total;
  let i = 0;
  while (diff !== 0 && i < 20) {
    const key = STAT_KEYS[i % STAT_KEYS.length];
    const step = diff > 0 ? 1 : -1;
    out[key] += step;
    diff -= step;
    i += 1;
  }
  return out;
}

const pct = (n: number) => `${Math.round(n * 100)}%`;

function describeEffect(kind: KitEffectKind, slot: KitSlotType): string {
  const sf = SLOT_EFFECT[slot];
  const T = EFFECT_TUNING;
  switch (kind) {
    case 'damage':
      return `Deals ${pct(T.damageBonus * sf)} bonus damage.`;
    case 'burst':
      return `Ignores ${pct(T.pierce * sf)} of the target's defense.`;
    case 'absorb':
      return `Heals for ${pct(T.lifesteal * sf)} of the damage dealt.`;
    case 'defense':
      return `Grants a shield worth ${pct(T.shield * sf)} of max HP.`;
    case 'stealth':
      return `Deals ${pct(T.stealthDamage * sf)} bonus damage and makes the next incoming hit easier to dodge.`;
    case 'control':
      return `Target deals ${pct(T.weaken * sf)} less damage for 2 turns.`;
    case 'gamble':
      return `Adds ${pct(T.gambleCrit * sf)} critical hit chance.`;
    case 'adapt':
      return `Stacks ${pct(T.adaptPerStack)} damage reduction (up to 5 stacks).`;
    case 'banish':
      return `Drains ${Math.round(T.drain * sf)} ultimate charge from the target.`;
    case 'bypass':
      return `Ignores shields and ${pct(T.bypassPierce * sf)} of the target's defense.`;
    case 'deceive':
      return `Easier to dodge the next hit and the target deals ${pct(T.deceiveWeaken * sf)} less damage.`;
  }
}

function describePassive(kind: KitEffectKind): string {
  const m = passiveMods(kind);
  const parts: string[] = [];
  if (m.damage) parts.push(`+${pct(m.damage)} damage`);
  if (m.pierce) parts.push(`ignores ${pct(m.pierce)} of defense`);
  if (m.lifeRegen) parts.push(`regenerates ${pct(m.lifeRegen)} max HP each turn`);
  if (m.damageTaken) parts.push(`takes ${pct(m.damageTaken)} less damage`);
  if (m.evade) parts.push(`+${pct(m.evade)} dodge chance`);
  if (m.enemyDamage) parts.push(`takes ${pct(m.enemyDamage)} less damage from attackers`);
  if (m.crit) parts.push(`+${pct(m.crit)} critical chance`);
  if (m.ultGain) parts.push(`+${m.ultGain} ultimate charge per action`);
  return parts.length ? `Always active: ${parts.join(', ')}.` : 'Always active.';
}

const TRIGGERS: Record<KitSlotType, string> = {
  passive: 'Always active',
  attack: 'Basic attack',
  charged: `Every ${BALANCED_CHARGED_EVERY}rd basic attack`,
  ultimate: `At ${BALANCED_ULT_MAX} ultimate charge`,
};

function balanceAbility(ability: KitAbility): KitAbility {
  const power = SLOT_POWER[ability.slot];
  const body =
    ability.slot === 'passive'
      ? describePassive(ability.effectKind)
      : `${power}x base damage. ${describeEffect(ability.effectKind, ability.slot)}`;
  return {
    ...ability,
    summary: body,
    powerRatio: power,
    ultGain: ability.slot === 'ultimate' ? 0 : ULT_GAIN_ON_ACT,
    triggerRequirement: TRIGGERS[ability.slot],
  };
}

export function balanceCombatant(fighter: Combatant): Combatant {
  return {
    ...fighter,
    maxHp: BALANCED_HP,
    tier: 80,
    chargedEvery: BALANCED_CHARGED_EVERY,
    ultMaxCharge: BALANCED_ULT_MAX,
    stats: balanceStats(fighter),
    kit: fighter.kit.map(balanceAbility),
  };
}

export const BALANCED_RULES: string[] = [
  `Every fighter has ${BALANCED_HP} HP and exactly ${BALANCED_STAT_TOTAL} total stat points, shaped by role.`,
  'Basic, charged and ultimate attacks all use the same power values for everyone.',
  'Abilities keep their name and effect type, but each type has the same fixed strength.',
  'No canon hax, instant kills, loyalty overrides or lore bonuses apply.',
  'Arena conditions are cosmetic only.',
];

// ---------------------------------------------------------------------------
// Combat
// ---------------------------------------------------------------------------

interface BState {
  side: 'A' | 'B';
  idx: number;
  fighter: Combatant;
  hp: number;
  maxHp: number;
  alive: boolean;
  basicCombo: number;
  ultCharge: number;
  shield: number;
  evadeBonus: number; // consumed by the next incoming attack
  weakenTurns: number;
  weakenAmount: number;
  adaptStacks: number;
}

export interface BalancedOutcome {
  winnerSide: 'A' | 'B';
  events: FightKeyframeEvent[];
  quarterRatios: number[];
  royalOverride: boolean;
  banishedVictory: boolean;
  oneHitVictory: boolean;
}

interface PassiveMods {
  damage: number;
  pierce: number;
  lifeRegen: number;
  damageTaken: number;
  evade: number;
  enemyDamage: number;
  crit: number;
  ultGain: number;
}

function passiveMods(kind: KitEffectKind): PassiveMods {
  const m: PassiveMods = {
    damage: 0,
    pierce: 0,
    lifeRegen: 0,
    damageTaken: 0,
    evade: 0,
    enemyDamage: 0,
    crit: 0,
    ultGain: 0,
  };
  switch (kind) {
    case 'damage':
      m.damage = 0.04;
      break;
    case 'burst':
      m.pierce = 0.05;
      break;
    case 'absorb':
      m.lifeRegen = 0.012;
      break;
    case 'defense':
      m.damageTaken = 0.03;
      break;
    case 'stealth':
      m.evade = 0.04;
      break;
    case 'control':
      m.enemyDamage = 0.04;
      break;
    case 'gamble':
      m.crit = 0.05;
      break;
    case 'adapt':
      m.damageTaken = 0.03;
      break;
    case 'banish':
      m.ultGain = 2;
      break;
    case 'bypass':
      m.pierce = 0.05;
      break;
    case 'deceive':
      m.evade = 0.05;
      break;
  }
  return m;
}

function makeState(side: 'A' | 'B', idx: number, fighter: Combatant): BState {
  return {
    side,
    idx,
    fighter,
    hp: fighter.maxHp,
    maxHp: fighter.maxHp,
    alive: true,
    basicCombo: 0,
    ultCharge: 0,
    shield: 0,
    evadeBonus: 0,
    weakenTurns: 0,
    weakenAmount: 0,
    adaptStacks: 0,
  };
}

/** Strength of each effect type. Tuned so every type is worth the same in play. */
export const EFFECT_TUNING = {
  damageBonus: 0.092,
  pierce: 0.122,
  bypassPierce: 0.105,
  gambleCrit: 0.266,
  lifesteal: 0.094,
  shield: 0.0185,
  stealthEvade: 0.3,
  stealthDamage: 0.033,
  weaken: 0.108,
  adaptPerStack: 0.034,
  drain: 10.7,
  deceiveEvade: 0.175,
  deceiveWeaken: 0.07,
};

const BASE_DAMAGE = 24;
const ULT_GAIN_ON_ACT = 16;
const ULT_GAIN_ON_HIT = 10;

export function runBalancedCombat(
  teamA: Combatant[],
  teamB: Combatant[],
  damageScale: number,
  rng: () => number,
  collectLog: boolean
): BalancedOutcome {
  const statesA = teamA.map((f, i) => makeState('A', i, f));
  const statesB = teamB.map((f, i) => makeState('B', i, f));
  const all = [...statesA, ...statesB];
  const recorded: FightKeyframeEvent[] = [];
  const roundSnapshots: number[] = [];

  // Bigger squads have more total HP, so they get a few extra rounds to finish the fight
  const maxRounds = BALANCED_BASE_ROUNDS + 3 * (Math.max(teamA.length, teamB.length) - 1);

  for (let round = 0; round < maxRounds; round++) {
    if (statesA.every((s) => !s.alive) || statesB.every((s) => !s.alive)) break;

    const order = all
      .filter((s) => s.alive)
      .map((s) => ({
        s,
        score: s.fighter.stats.mobility * 1.1 + s.fighter.stats.tactics * 0.3 + rng() * 14,
      }))
      .sort((u, v) => v.score - u.score)
      .map((x) => x.s);

    for (const actor of order) {
      if (!actor.alive) continue;
      const enemies = (actor.side === 'A' ? statesB : statesA).filter((s) => s.alive);
      if (enemies.length === 0) break;

      const target = enemies.reduce(
        (best, cur) => (cur.hp / cur.maxHp < best.hp / best.maxHp ? cur : best),
        enemies[0]
      );

      const kit = actor.fighter.kit;
      const passive = passiveMods(kit[0]?.effectKind ?? 'damage');
      const targetPassive = passiveMods(target.fighter.kit[0]?.effectKind ?? 'damage');

      const ultReady = actor.ultCharge >= BALANCED_ULT_MAX;
      const chargedReady = !ultReady && actor.basicCombo >= BALANCED_CHARGED_EVERY;
      const ability = ultReady ? kit[3] : chargedReady ? kit[2] : kit[1];
      const slot = ability.slot;
      const effect = ability.effectKind;
      const sf = SLOT_EFFECT[slot];
      const haxScale = actor.fighter.stats.hax / 80;

      if (ultReady) {
        actor.ultCharge = 0;
        actor.basicCombo = 0;
      } else if (chargedReady) {
        actor.basicCombo = 0;
      } else {
        actor.basicCombo += 1;
      }

      // Passive regeneration
      if (passive.lifeRegen > 0) {
        actor.hp = Math.min(actor.maxHp, actor.hp + Math.round(actor.maxHp * passive.lifeRegen));
      }

      // Evasion (ultimates cannot be dodged)
      const evadeChance =
        slot === 'ultimate'
          ? 0
          : Math.min(
              0.4,
              target.fighter.stats.mobility * 0.001 + targetPassive.evade + target.evadeBonus
            );
      const evaded = rng() < evadeChance;
      if (slot !== 'ultimate') target.evadeBonus = 0;

      let pierce = passive.pierce;
      let dmgBonus = passive.damage;
      let critChance = 0.04 + actor.fighter.stats.tactics * 0.0016 + passive.crit;
      let ignoreShield = false;

      switch (effect) {
        case 'damage':
          dmgBonus += EFFECT_TUNING.damageBonus * sf;
          break;
        case 'burst':
          pierce += EFFECT_TUNING.pierce * sf;
          break;
        case 'bypass':
          pierce += EFFECT_TUNING.bypassPierce * sf;
          ignoreShield = true;
          break;
        case 'gamble':
          critChance += EFFECT_TUNING.gambleCrit * sf;
          break;
        case 'stealth':
          dmgBonus += EFFECT_TUNING.stealthDamage * sf;
          break;
        default:
          break;
      }

      let dealt = 0;
      let isCrit = false;
      let heal = 0;
      let statusTag: string | undefined;
      let note: string | undefined;

      if (!evaded) {
        const variance = 0.92 + rng() * 0.16;
        let raw =
          BASE_DAMAGE *
          SLOT_POWER[slot] *
          (actor.fighter.stats.offense / 80) *
          variance *
          (1 + dmgBonus) *
          damageScale;

        isCrit = rng() < Math.min(0.6, critChance);
        if (isCrit) raw *= 1.5;

        if (actor.weakenTurns > 0) {
          raw *= 1 - actor.weakenAmount;
          actor.weakenTurns -= 1;
        }

        const def = target.fighter.stats.defense;
        const mitigation = (def / (def + 110)) * (1 - Math.min(0.6, pierce));
        raw *= 1 - mitigation;
        raw *= 1 - Math.min(0.4, targetPassive.damageTaken + target.adaptStacks * EFFECT_TUNING.adaptPerStack);
        // A defender's "control" passive softens incoming attacks
        raw *= 1 - Math.min(0.3, targetPassive.enemyDamage);

        let dmg = Math.max(1, Math.round(raw));

        if (target.shield > 0 && !ignoreShield) {
          const soaked = Math.min(target.shield, dmg);
          target.shield -= soaked;
          dmg -= soaked;
        }

        target.hp = Math.max(0, target.hp - dmg);
        dealt = dmg;
        if (target.hp <= 0) target.alive = false;
        else target.ultCharge = Math.min(BALANCED_ULT_MAX, target.ultCharge + ULT_GAIN_ON_HIT);

        // Secondary effects
        switch (effect) {
          case 'absorb': {
            heal = Math.round(dmg * EFFECT_TUNING.lifesteal * sf * haxScale);
            actor.hp = Math.min(actor.maxHp, actor.hp + heal);
            statusTag = 'LIFESTEAL';
            note = `Lifesteal +${heal} HP`;
            break;
          }
          case 'defense': {
            const gain = Math.round(actor.maxHp * EFFECT_TUNING.shield * sf * haxScale);
            actor.shield += gain;
            statusTag = 'SHIELD';
            note = `Shield +${gain}`;
            break;
          }
          case 'stealth': {
            actor.evadeBonus = Math.min(0.4, EFFECT_TUNING.stealthEvade * haxScale);
            statusTag = 'CLOAKED';
            note = 'Next incoming attack is harder to land';
            break;
          }
          case 'control': {
            target.weakenTurns = 2;
            target.weakenAmount = Math.min(0.4, EFFECT_TUNING.weaken * sf * haxScale);
            statusTag = 'WEAKENED';
            note = `Target deals ${Math.round(target.weakenAmount * 100)}% less damage`;
            break;
          }
          case 'adapt': {
            actor.adaptStacks = Math.min(5, actor.adaptStacks + 1);
            statusTag = 'ADAPTING';
            note = `Damage taken -${Math.round(actor.adaptStacks * EFFECT_TUNING.adaptPerStack * 100)}%`;
            break;
          }
          case 'banish': {
            const drain = Math.round(EFFECT_TUNING.drain * sf * haxScale);
            target.ultCharge = Math.max(0, target.ultCharge - drain);
            statusTag = 'DRAINED';
            note = `Target ultimate charge -${drain}`;
            break;
          }
          case 'deceive': {
            actor.evadeBonus = Math.min(0.4, EFFECT_TUNING.deceiveEvade * haxScale);
            target.weakenTurns = Math.max(target.weakenTurns, 1);
            target.weakenAmount = Math.max(target.weakenAmount, Math.min(0.3, EFFECT_TUNING.deceiveWeaken * sf * haxScale));
            statusTag = 'DECEIVED';
            note = 'Target is thrown off balance';
            break;
          }
          case 'burst':
            statusTag = 'PIERCING';
            break;
          case 'bypass':
            statusTag = 'BYPASS';
            break;
          case 'gamble':
            statusTag = isCrit ? 'JACKPOT' : undefined;
            break;
          default:
            break;
        }
      } else {
        statusTag = 'DODGED';
        note = `${target.fighter.shortLabel} avoids the hit`;
      }

      if (slot !== 'ultimate') {
        actor.ultCharge = Math.min(
          BALANCED_ULT_MAX,
          actor.ultCharge + ULT_GAIN_ON_ACT + passive.ultGain
        );
      }

      if (collectLog) {
        recorded.push({
          phaseIndex: 0,
          attackerSide: actor.side,
          attackerIdx: actor.idx,
          targetIdx: target.idx,
          sigil: actor.fighter.sigil,
          attackerName: actor.fighter.shortLabel,
          targetName: target.fighter.shortLabel,
          abilityId: ability.id,
          moveLabel: ability.name,
          abilitySlot: slot,
          effectKind: effect,
          loreReaction: note,
          statusTag,
          damagePct: Math.round((dealt / target.maxHp) * 100),
          healPct: heal > 0 ? Math.max(1, Math.round((heal / actor.maxHp) * 100)) : undefined,
          attackerHpAfterPct: Math.round((actor.hp / actor.maxHp) * 100),
          targetHpAfterPct: Math.round((target.hp / target.maxHp) * 100),
          attackerHpVal: actor.hp,
          attackerMaxHp: actor.maxHp,
          targetHpVal: target.hp,
          targetMaxHp: target.maxHp,
          basicStackAfter: actor.basicCombo,
          chargedEvery: BALANCED_CHARGED_EVERY,
          ultChargeAfter: actor.ultCharge,
          targetUltChargeAfter: target.ultCharge,
          isUltimate: slot === 'ultimate',
          ultCutsceneLine: slot === 'ultimate' ? ability.cutsceneLine : undefined,
          isCrit,
        });
      }

      if (statesA.every((s) => !s.alive) || statesB.every((s) => !s.alive)) break;
    }

    const hpA = statesA.reduce((s, x) => s + x.hp, 0);
    const hpB = statesB.reduce((s, x) => s + x.hp, 0);
    const maxA = statesA.reduce((s, x) => s + x.maxHp, 0);
    const maxB = statesB.reduce((s, x) => s + x.maxHp, 0);
    const ratio = Math.max(8, Math.min(92, Math.round(50 + (hpA / maxA - hpB / maxB) * 45)));
    roundSnapshots.push(ratio);
  }

  const aliveA = statesA.filter((s) => s.alive).length;
  const aliveB = statesB.filter((s) => s.alive).length;
  const pctA = statesA.reduce((s, x) => s + x.hp, 0) / Math.max(1, statesA.reduce((s, x) => s + x.maxHp, 0));
  const pctB = statesB.reduce((s, x) => s + x.hp, 0) / Math.max(1, statesB.reduce((s, x) => s + x.maxHp, 0));

  let winnerSide: 'A' | 'B';
  if (aliveA > 0 && aliveB === 0) winnerSide = 'A';
  else if (aliveB > 0 && aliveA === 0) winnerSide = 'B';
  else if (Math.abs(pctA - pctB) > 0.02) winnerSide = pctA > pctB ? 'A' : 'B';
  else winnerSide = rng() < 0.5 ? 'A' : 'B';

  let events = recorded;
  if (collectLog && recorded.length > 0) {
    const last = recorded[recorded.length - 1];
    if (last.attackerSide !== winnerSide || (last.targetHpAfterPct ?? 0) > 0) {
      const winTeam = winnerSide === 'A' ? statesA : statesB;
      const loseTeam = winnerSide === 'A' ? statesB : statesA;
      const atk = winTeam.find((s) => s.alive) || winTeam[0];
      const def = loseTeam.find((s) => s.alive) || loseTeam[0];
      const ult = atk.fighter.kit[3];
      const beforePct = Math.round((def.hp / def.maxHp) * 100);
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
        loreReaction: 'Time expires. The leader lands the final blow.',
        damagePct: Math.max(1, beforePct),
        attackerHpAfterPct: Math.round((atk.hp / atk.maxHp) * 100),
        targetHpAfterPct: 0,
        attackerHpVal: atk.hp,
        attackerMaxHp: atk.maxHp,
        targetHpVal: 0,
        targetMaxHp: def.maxHp,
        basicStackAfter: 0,
        chargedEvery: BALANCED_CHARGED_EVERY,
        ultChargeAfter: 0,
        isUltimate: true,
        ultCutsceneLine: ult.cutsceneLine,
        isCrit: true,
      });
    }

    // Keep up to 18 frames, always keeping the opener, ultimates, charged hits and the end
    if (recorded.length > 18) {
      const keep = new Set<number>([0, recorded.length - 1]);
      recorded.forEach((ev, i) => {
        if (ev.isUltimate || ev.abilitySlot === 'charged') keep.add(i);
      });
      const indices = Array.from(keep).sort((a, b) => a - b);
      while (indices.length > 18) {
        const pos = indices.findIndex((i) => i > 0 && i < recorded.length - 1 && !recorded[i].isUltimate);
        if (pos === -1) break;
        indices.splice(pos, 1);
      }
      // Pad with evenly spaced basic frames if there is room
      if (indices.length < 18) {
        const rest = recorded.map((_, i) => i).filter((i) => !keep.has(i));
        const room = 18 - indices.length;
        const stride = Math.max(1, Math.floor(rest.length / room));
        for (let k = 0; k < rest.length && indices.length < 18; k += stride) indices.push(rest[k]);
        indices.sort((a, b) => a - b);
      }
      events = indices.map((i) => recorded[i]);
    }
    events.forEach((ev, idx) => {
      ev.phaseIndex = Math.min(3, Math.floor((idx / Math.max(1, events.length)) * 4));
      if (idx === events.length - 1) ev.phaseIndex = 3;
    });
  }

  const q1 = roundSnapshots[0] ?? 50;
  const q2 = roundSnapshots[Math.min(Math.floor(roundSnapshots.length / 3), roundSnapshots.length - 1)] ?? q1;
  const q3 = roundSnapshots[Math.min(Math.floor((roundSnapshots.length * 2) / 3), roundSnapshots.length - 1)] ?? q2;
  const q4 = winnerSide === 'A' ? Math.max(76, q3 + 18) : Math.min(24, q3 - 18);

  return {
    winnerSide,
    events,
    quarterRatios: [50, q1, q2, q3, q4],
    royalOverride: false,
    banishedVictory: false,
    oneHitVictory: false,
  };
}
