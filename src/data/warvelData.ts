import type { BalanceMode, Combatant, CombatantStats, CombatRole, KitAbility, UnprofiledCharacter } from '../types/warvel';

export const ROLE_META: Record<
  CombatRole,
  { label: string; subtitle: string; summary: string; badgeCls: string }
> = {
  tank: {
    label: 'Tank',
    subtitle: 'High Defense & Health',
    summary: 'Massive durability and health pool designed to absorb punishment and control territory.',
    badgeCls:
      'border-[#dfca9e] bg-[#faf3e4] text-[#8c5e14] dark:border-[#dfa53a]/40 dark:bg-[#dfa53a]/15 dark:text-[#dfa53a]',
  },
  fighter: {
    label: 'Fighter',
    subtitle: 'Damage & HP Recovery',
    summary: 'Sustained close-quarters combatant balancing direct physical strikes with ongoing HP recovery.',
    badgeCls:
      'border-[#b9d6c8] bg-[#ecf4f0] text-[#1b4b36] dark:border-[#36986d]/40 dark:bg-[#36986d]/15 dark:text-[#56b88e]',
  },
  ranged: {
    label: 'Ranged',
    subtitle: 'Range & Defense Piercing',
    summary: 'Fights from distance using specialized projectiles, acoustic waves, or scanners that bypass armor and cover.',
    badgeCls:
      'border-[#b6cde0] bg-[#eef4f9] text-[#143952] dark:border-[#5398db]/40 dark:bg-[#5398db]/15 dark:text-[#85bbf0]',
  },
  dealer: {
    label: 'Dealer',
    subtitle: 'Pure Offensive Output',
    summary: 'High-impact damage specialist focused on lethal slashes, seismic impacts, and crushing pressure.',
    badgeCls:
      'border-[#e3bcbc] bg-[#fbf0f0] text-[#7a1e1f] dark:border-[#e05656]/40 dark:bg-[#e05656]/15 dark:text-[#f28585]',
  },
  freedom: {
    label: 'Freedom',
    subtitle: 'Omni-Versatile Arsenal',
    summary: 'Unrestricted archetype combining offense, defense, sustain, mobility, or rule-bending hax at once.',
    badgeCls:
      'border-[#d5c5eb] bg-[#f4effb] text-[#5b21b6] dark:border-[#a855f7]/45 dark:bg-[#a855f7]/15 dark:text-[#d8b4fe]',
  },
  infiltrator: {
    label: 'Infiltrator',
    subtitle: 'Deception & Impersonation',
    summary: 'Pure physical shapeshifter built around disguise and misdirection without copied powers or high durability.',
    badgeCls:
      'border-[#e2c2df] bg-[#faf0f9] text-[#86198f] dark:border-[#d946ef]/40 dark:bg-[#d946ef]/15 dark:text-[#f0abfc]',
  },
};

export const COMBATANTS: Combatant[] = [
  {
    id: 'alkefor',
    name: 'Alkefor',
    fullName: 'Al-Karim Fatani',
    shortLabel: 'Alkefor',
    title: 'Master Sorcerer & Undefeated Chess Tactician',
    category: 'cosmic',
    role: 'freedom',
    roleNote:
      'Versatile master sorcerer wielding strategic chess-based magic, tactical foresight, and command of Titran.',
    maxHp: 190,
    chargedEvery: 2,
    ultMaxCharge: 100,
    species: 'Human',
    stats: { offense: 84, defense: 80, tactics: 99, hax: 90, mobility: 76 },
    tier: 88,
    tags: ['Chess Sorcery', 'Undefeated Chess', 'Master Sorcery'],
    kit: [
      {
        id: 'alk_passive',
        slot: 'passive',
        name: 'Undefeated Chess Intellect',
        summary:
          'Never lost a single chess match; reads complicated positions, battlefield risks, and grants +10 Ultimate charge per exchange.',
        effectKind: 'control',
        powerRatio: 0.9,
        triggerRequirement: 'Always Active',
        ultGain: 10,
      },
      {
        id: 'alk_sorcery',
        slot: 'attack',
        name: 'Master Sorcery Bolt',
        summary:
          'Versatile arcane projectile beyond basic spellcasting, building tactical tempo (+30 Ult charge, +1 Charged stack).',
        effectKind: 'damage',
        powerRatio: 1.05,
        triggerRequirement: 'Basic Attack',
        ultGain: 30,
      },
      {
        id: 'alk_chess_sorcery',
        slot: 'charged',
        name: 'Chess-Based Sorcery Gambit',
        summary:
          'After 2 basic attacks, executes an L-step chess-calculated arcane burst that pierces conventional blocks (+45 Ult charge).',
        effectKind: 'burst',
        powerRatio: 1.24,
        triggerRequirement: 'After 2 Basic Attacks',
        ultGain: 45,
      },
      {
        id: 'alk_ult',
        slot: 'ultimate',
        name: 'Royal Owner of Titran',
        summary:
          'Requires 100 Ultimate charge. Invokes exclusive command over the 2,000-ft Celestial Guardian Titran—forcing solo Titran to stand down or unleashing a Royal Seal wave.',
        effectKind: 'control',
        powerRatio: 1.42,
        triggerRequirement: '100 Ultimate Charge',
        ultGain: 0,
        cutsceneLine: 'By exclusive Royal Ownership—the board is already checkmated.',
      },
    ],
    abilities: [
      'Chess-Based Sorcery: Incorporates chess principles directly into extensive, versatile sorcery rather than relying on a single technique.',
      'Undefeated Chess Mastery: Discovered chess relatively late yet has never lost a single match, reading complex positions effortlessly.',
      'Master Sorcerer & Magical Versatility: Progressed well beyond basic spellcasting to wield broad, adaptable magical applications.',
      'Royal Owner of Titran: Holds the exclusive, absolute loyalty of the 2,000-ft Celestial Guardian Titran.',
    ],
    weakness:
      'Relies on strategic sorcery and tactical calculation rather than unconfirmed reality-warping or physical brute force.',
    loreNote:
      'Strategic mastermind whose undefeated chess intellect guides his extensive magical versatility across every confrontation.',
    sigil: 'chess',
  },
  {
    id: 'allen',
    name: 'Allen',
    fullName: 'Allen (Son of Zach)',
    shortLabel: 'Allen',
    title: "Earth's Energy-Absorbing Alien Protector",
    category: 'powerhouse',
    role: 'freedom',
    roleNote:
      'Full-spectrum energy manipulator combining broad absorption, storage, flight, thermal beams, and explosive projection.',
    maxHp: 220,
    chargedEvery: 2,
    ultMaxCharge: 100,
    species: 'Alien Hybrid',
    stats: { offense: 88, defense: 85, tactics: 62, hax: 80, mobility: 90 },
    tier: 85,
    tags: ['Energy Absorption', 'Energy Conversion', 'Superheated Vision'],
    kit: [
      {
        id: 'allen_passive',
        slot: 'passive',
        name: 'Broad Energy Absorption & Storage',
        summary:
          'Absorbs incoming thermal, kinetic, plasma, solar, and acoustic hits, storing energy and converting incoming blasts into +22 Ultimate charge.',
        effectKind: 'absorb',
        powerRatio: 0.95,
        triggerRequirement: 'Always Active (On Energy Hit)',
        ultGain: 22,
      },
      {
        id: 'allen_proj',
        slot: 'attack',
        name: 'Energy Conversion & Punch',
        summary:
          'Converts stored energy into superhuman kinetic-energy strikes and plasma shots (+28 Ult charge, +1 Charged stack).',
        effectKind: 'damage',
        powerRatio: 1.06,
        triggerRequirement: 'Basic Attack',
        ultGain: 28,
      },
      {
        id: 'allen_vision',
        slot: 'charged',
        name: 'Flight & Superheated Vision',
        summary:
          'After 2 basic attacks, takes aerial flight and fires twin concentrated thermal heat beams from his eyes (+44 Ult charge).',
        effectKind: 'damage',
        powerRatio: 1.22,
        triggerRequirement: 'After 2 Basic Attacks',
        ultGain: 44,
      },
      {
        id: 'allen_ult',
        slot: 'ultimate',
        name: 'Explosive Energy Detonation',
        summary:
          'Requires 100 Ultimate charge. Releases every ounce of stored and absorbed energy at once in an arena-wide solar detonation.',
        effectKind: 'burst',
        powerRatio: 1.48,
        triggerRequirement: '100 Ultimate Charge',
        ultGain: 0,
        cutsceneLine: 'Every absorbed spark returns at once—Explosive Energy Detonation!',
      },
    ],
    abilities: [
      'Broad Energy Absorption & Storage: Absorbs kinetic, thermal, heat, solar, atomic, molecular, plasma, and opponent energy blasts, storing them for later use.',
      'Energy Conversion & Projection: Converts stored energy into other offensive forms—energy punches, blasts, concentrated shots, plasma blasts, and explosive detonations.',
      'Flight & Superheated Vision: Emits intense thermal heat beams from his eyes alongside aerial flight and superhuman physical strength.',
    ],
    weakness:
      'Direct energy manipulation and superhuman combat do not grant immunity against conceptual reality defiance or force-immune guardians.',
    loreNote:
      'Versatile energy manipulator whose power set forms a complete absorption, storage, conversion, and projection loop.',
    sigil: 'solar',
  },
  {
    id: 'anti_zero',
    name: 'Anti-Zero',
    fullName: 'Anti-Zero',
    shortLabel: 'Anti-Zero',
    title: 'Existence-Defying Anomaly',
    category: 'cosmic',
    role: 'freedom',
    roleNote:
      'Rule-violating anomaly unconstrained by physics, chemistry, biology, logic, space, or plot structure.',
    maxHp: 999,
    chargedEvery: 2,
    ultMaxCharge: 100,
    species: 'Creation Anomaly',
    stats: { offense: 99, defense: 99, tactics: 42, hax: 100, mobility: 94 },
    tier: 100,
    tags: ['Reality Defiance', 'Rule Violation', 'Existence Anomaly'],
    kit: [
      {
        id: 'az_passive',
        slot: 'passive',
        name: 'Existence Anomaly',
        summary:
          'Unrecognized by natural laws; ignores normal defense scaling and generates +18 Ultimate charge every exchange (lacks omniscience).',
        effectKind: 'bypass',
        powerRatio: 1.1,
        triggerRequirement: 'Always Active',
        ultGain: 18,
      },
      {
        id: 'az_phys',
        slot: 'attack',
        name: 'Physics, Chemistry & Biology Violation',
        summary:
          'Defies natural material and biological rules to force impossible damage (+34 Ult charge, +1 Charged stack).',
        effectKind: 'bypass',
        powerRatio: 1.24,
        triggerRequirement: 'Basic Attack',
        ultGain: 34,
      },
      {
        id: 'az_logic',
        slot: 'charged',
        name: 'Logic & Reality Rule Violation',
        summary:
          'After 2 basic attacks, directly overrides whether enemy barriers, guards, or immunities are allowed to function (+48 Ult charge).',
        effectKind: 'bypass',
        powerRatio: 1.36,
        triggerRequirement: 'After 2 Basic Attacks',
        ultGain: 48,
      },
      {
        id: 'az_ult',
        slot: 'ultimate',
        name: 'Spatial, Multiversal & Plot Defiance',
        summary:
          'Requires 100 Ultimate charge. Tears through spatial boundaries, multiversal limits, and narrative rules to shatter the target.',
        effectKind: 'burst',
        powerRatio: 1.6,
        triggerRequirement: '100 Ultimate Charge',
        ultGain: 0,
        cutsceneLine: 'Creation never wrote rules that bind an error—Logic & Plot Defied.',
      },
    ],
    abilities: [
      'Physics, Chemistry, Biology & Logic Violation: Defies physical, chemical, biological, and logical rules, producing outcomes normally considered impossible.',
      'Spatial, Multiversal & Plot Logic Violation: Surpasses conventional spatial, causal, multiversal, and narrative expectations determining what can occur.',
      'Unrecognized Existence Anomaly: Reality does not register his existence as natural, though beings can still perceive him with their eyes.',
    ],
    weakness:
      'Does not possess omniscience or God-level intelligence; his understanding and awareness of consequences remain limited.',
    loreNote:
      'An error in creation who violates the fundamental rules governing reality rather than casting conventional magic.',
    sigil: 'paradox',
  },
  {
    id: 'don_claire',
    name: 'Don Claire',
    fullName: 'Don Claire',
    shortLabel: 'Don Claire',
    title: 'Supernatural Mercenary',
    category: 'tactical',
    role: 'ranged',
    roleNote:
      'Stealth marksman pairing Blend + Hide and Seek with non-phaseable, demon-harming infinite-ammo Mystical Guns.',
    maxHp: 155,
    chargedEvery: 2,
    ultMaxCharge: 100,
    species: 'Human (Tibetan Monk Trained)',
    stats: { offense: 76, defense: 66, tactics: 91, hax: 74, mobility: 79 },
    tier: 74,
    tags: ['Blend + Hide & Seek', 'Mystical Guns', 'Bag Lubeg'],
    kit: [
      {
        id: 'dc_passive',
        slot: 'passive',
        name: 'Hide & Seek + Tibetan Superhuman Training',
        summary:
          'When Blend merges into any surface or bright light, Hide & Seek erases him from enemy awareness (invisibility-grade evasion vs non-sensor foes) (+12 Ult/turn).',
        effectKind: 'stealth',
        powerRatio: 0.94,
        triggerRequirement: 'Always Active (While Blended)',
        ultGain: 12,
      },
      {
        id: 'dc_blend',
        slot: 'attack',
        name: 'Blend + Hide and Seek Ambush',
        summary:
          'Blends seamlessly into light or cover so enemies lose awareness of him (grants Hide & Seek invisibility) and fires (+28 Ult charge, +1 Charged stack).',
        effectKind: 'stealth',
        powerRatio: 1.06,
        triggerRequirement: 'Basic Attack',
        ultGain: 28,
      },
      {
        id: 'dc_bag',
        slot: 'charged',
        name: 'Bag Lubeg Limb Summon',
        summary:
          'After 2 basic attacks, materializes hidden weapons directly through his hands, arms, or feet from an unseen blind spot (+44 Ult charge).',
        effectKind: 'control',
        powerRatio: 1.2,
        triggerRequirement: 'After 2 Basic Attacks',
        ultGain: 44,
      },
      {
        id: 'dc_ult',
        slot: 'ultimate',
        name: 'Two Mystical Guns: Non-Phaseable Barrage',
        summary:
          'Requires 100 Ultimate charge. Unleashes infinite-ammo demonic rounds that CANNOT be phased through (pierces Untouchable/phasing) and wound ghosts & devils.',
        effectKind: 'burst',
        powerRatio: 1.44,
        triggerRequirement: '100 Ultimate Charge',
        ultGain: 0,
        cutsceneLine: 'Unseen via Hide & Seek. Unstoppable—Two Mystical Guns cannot be phased!',
      },
    ],
    abilities: [
      'Blend + Hide and Seek: Blends into any surface—even in light—and while active, Hide and Seek stops others from registering his presence.',
      'Two Mystical Guns (Demon Pact): Dual infinite-ammo firearms that cannot be phased through and harm supernatural beings like ghosts and demons.',
      'Bag Lubeg: Expandable hidden-capacity storage where registered gear can be summoned instantly through his hands, arms, or feet.',
      'Tibetan Superhuman Training: Trained by Tibetan monks to achieve superhuman physical capabilities.',
    ],
    weakness:
      'Hide and Seek requires Blend to remain active; Blend does not grant phasing through solid objects or guarantee total sensory undetectability.',
    loreNote:
      'Forged an internal demon pact to gain the supernatural arsenal needed to protect his sister.',
    sigil: 'pistols',
  },
  {
    id: 'fifiare',
    name: 'Fifiare',
    fullName: 'Fifiare (Second Form: Blefiare)',
    shortLabel: 'Fifiare',
    title: 'Living Flame & Blefiare Nova',
    category: 'powerhouse',
    role: 'freedom',
    roleNote:
      'Living fire entity controlling >100,000°C heat, fire/heat absorption, oxygenless flame flight, explosive blasts, and Blefiare blue-plasma Supernovas.',
    maxHp: 235,
    chargedEvery: 2,
    ultMaxCharge: 100,
    species: 'Living Flame Entity',
    stats: { offense: 92, defense: 80, tactics: 72, hax: 87, mobility: 88 },
    tier: 88,
    tags: ['Living Fire', 'Blefiare Form', 'Heat Absorption'],
    kit: [
      {
        id: 'fifi_passive',
        slot: 'passive',
        name: 'Fire Body & Heat/Fire Absorption',
        summary:
          'Fire is his body (survives space without oxygen); absorbs external flames & thermal strikes (+Heat/HP and +24 Ult charge toward Blefiare).',
        effectKind: 'absorb',
        powerRatio: 0.96,
        triggerRequirement: 'Always Active (Absorbs Fire/Heat)',
        ultGain: 14,
      },
      {
        id: 'fifi_temp',
        slot: 'attack',
        name: 'Selective 100,000°C Flare',
        summary:
          'Shapes living solar flames and selectively heats target air beyond 100,000°C without dispersing thermal power (+30 Ult, +1 Charged stack).',
        effectKind: 'damage',
        powerRatio: 1.08,
        triggerRequirement: 'Basic Attack',
        ultGain: 30,
      },
      {
        id: 'fifi_flight',
        slot: 'charged',
        name: 'Flame Flight & Concentrated Explosion',
        summary:
          'After 2 basic attacks, propels airborne on jet flames to evade close hazards and detonate concentrated area explosions (+45 Ult).',
        effectKind: 'burst',
        powerRatio: 1.24,
        triggerRequirement: 'After 2 Basic Attacks',
        ultGain: 45,
      },
      {
        id: 'fifi_ult',
        slot: 'ultimate',
        name: 'Blefiare: Blue Plasma Supernova',
        summary:
          'Requires 100 Ultimate charge (heat threshold). Ignites Second Form Blefiare—blue plasma unleashing a Supernova-level explosion at heavy energy cost.',
        effectKind: 'burst',
        powerRatio: 1.54,
        triggerRequirement: '100 Ultimate Charge (Heat Threshold)',
        ultGain: 0,
        cutsceneLine: 'Heat threshold surpassed—ignite Second Form: Blefiare Supernova!',
      },
    ],
    abilities: [
      'Living Fire & Temperature Control (>100,000°C): Fire is his actual body; shapes solar-hot flames and selectively heats targets above 100,000°C.',
      'Heat & Fire Absorption: Absorbs external heat and fire from other fire users, redirecting them as his own fuel without needing oxygen.',
      'Flight & Explosive Attacks: Uses downward flames for high-speed aerial flight and compresses heat into wide-area explosive blasts.',
      'Second Form — Blefiare: Once reaching high heat, flames turn blue/plasma to unleash Supernova-level explosions at steep energy cost before cooling.',
    ],
    weakness:
      'Blefiare consumes massive energy rapidly and cools back to base form afterward; vulnerable to broad energy absorbers, Coldsnap tech, or cosmic rule-breakers.',
    loreNote:
      'Pure living flame that turns external fire into fuel before ascending into blue-plasma Blefiare for supernova bursts.',
    sigil: 'flame',
  },
  {
    id: 'gigamonit',
    name: 'Gigamonit Nortsar',
    fullName: 'Gigamonit Nortsar',
    shortLabel: 'Gigamonit',
    title: 'Spatial & Gravitational Titan',
    category: 'powerhouse',
    role: 'dealer',
    roleNote:
      'Crushing offensive powerhouse who actively dodges attacks via 360° high-speed spatial tracking while projecting Colossal Density, Gravity, and Conqueror’s Impact.',
    maxHp: 270,
    chargedEvery: 3,
    ultMaxCharge: 100,
    species: 'Galactic Titan',
    stats: { offense: 95, defense: 90, tactics: 78, hax: 70, mobility: 88 },
    tier: 89,
    tags: ['360° Dodge', "Conqueror's Impact", "Dominator's Domain"],
    kit: [
      {
        id: 'giga_passive',
        slot: 'passive',
        name: 'Tri-Ocular 360° Dodge & Tracking',
        summary:
          '360-degree zero-blind-spot vision & high-speed tracking actively evades incoming strikes (38% dodge chance, +10 Ult on evade) and exposes stealth.',
        effectKind: 'control',
        powerRatio: 0.96,
        triggerRequirement: 'Always Active (Evade + Expose)',
        ultGain: 10,
      },
      {
        id: 'giga_density',
        slot: 'attack',
        name: 'Colossal Density Strike',
        summary:
          'Increases body density to resist throws/stagger and deliver heavy kinetic blows (+26 Ult charge, +1 Charged stack).',
        effectKind: 'damage',
        powerRatio: 1.08,
        triggerRequirement: 'Basic Attack',
        ultGain: 26,
      },
      {
        id: 'giga_domain',
        slot: 'charged',
        name: "Dominator's Domain",
        summary:
          "After 3 basic attacks, projects wide-area gravitational pressure slowing target mobility and crushing fragile shields (+46 Ult charge).",
        effectKind: 'control',
        powerRatio: 1.24,
        triggerRequirement: 'After 3 Basic Attacks',
        ultGain: 46,
      },
      {
        id: 'giga_ult',
        slot: 'ultimate',
        name: "Conqueror's Impact",
        summary:
          'Requires 100 Ultimate charge. Unleashes a cataclysmic seismic blow sending barrier-shattering shockwaves across the arena.',
        effectKind: 'burst',
        powerRatio: 1.48,
        triggerRequirement: '100 Ultimate Charge',
        ultGain: 0,
        cutsceneLine: "Zero blind spots. Crushing gravity. Feel Conqueror's Impact!",
      },
    ],
    abilities: [
      'Tri-Ocular Spatial Perception & Evasion: 360-degree zero-blind-spot sight tracks high-speed strikes and micro-movements early enough to actively dodge attacks.',
      "Conqueror's Impact: Physical strikes unleash devastating seismic shockwaves, kinetic feedback, and barrier-shattering environmental destruction.",
      'Colossal Density Shift: Increases physical density and weight to resist displacement, staggering, and gravitational forces.',
      "Dominator's Domain: Projects wide-area gravitational and physical pressure that slows enemy reactions and crushes fragile constructs.",
    ],
    weakness:
      'Relies on spatial awareness, gravitational pressure, and seismic physical force rather than mystical hax; forehead eye marking is purely cosmetic.',
    loreNote:
      'Combines 360-degree high-speed attack dodging with battlefield-wide gravitational pressure and seismic blows.',
    sigil: 'eye',
  },
  {
    id: 'gingson',
    name: 'Gingson',
    fullName: 'Gingson',
    shortLabel: 'Gingson',
    title: 'The Restless Gambler',
    category: 'cosmic',
    role: 'freedom',
    roleNote:
      '1,000/sec gambling powerhouse rolling power-ups, healing, untouchability, immortality, coins, and one-hit deadly weapons.',
    maxHp: 210,
    chargedEvery: 2,
    ultMaxCharge: 100,
    species: 'Empowered Human',
    stats: { offense: 94, defense: 86, tactics: 79, hax: 95, mobility: 72 },
    tier: 90,
    tags: ['1,000 Rolls/Sec', 'One-Hit Weapons', 'Coin Throws'],
    kit: [
      {
        id: 'ging_passive',
        slot: 'passive',
        name: 'Supernatural Wristwatch (Full RNG Pool)',
        summary:
          'Rolls 1,000/sec across Power-Up, Regen, Shield Field, Pain Resist, Untouchable, Invisibility, Immortality Save, and Curse Cure (+16 Ult).',
        effectKind: 'gamble',
        powerRatio: 1.0,
        triggerRequirement: 'Always Active (RNG Watch Roll)',
        ultGain: 16,
      },
      {
        id: 'ging_coins',
        slot: 'attack',
        name: 'Random Coin Throws (RNG Effect)',
        summary:
          'Hurls materialized coins rolling random hit effects: Burn, Shock Jolt, Armor Pierce, Ricochet Crit, or Dud (+28 Ult charge, +1 Charged stack).',
        effectKind: 'gamble',
        powerRatio: 1.08,
        triggerRequirement: 'Basic Attack',
        ultGain: 28,
      },
      {
        id: 'ging_heal',
        slot: 'charged',
        name: 'Palm Healing & Curse Removal',
        summary:
          'After 2 basic attacks, rolls palm energy to heal living flesh (+24% HP), cure poison/loops, and toss a randomized coin (+44 Ult charge).',
        effectKind: 'defense',
        powerRatio: 1.06,
        triggerRequirement: 'After 2 Basic Attacks',
        ultGain: 44,
      },
      {
        id: 'ging_ult',
        slot: 'ultimate',
        name: 'One-Use Deadly Weapon (RNG Arsenal)',
        summary:
          'Requires 100 Ultimate charge. Randomly draws a Katana, Scythe, Sniper Rifle, or Glock capable of killing any touchable target in one hit before vanishing.',
        effectKind: 'burst',
        powerRatio: 1.55,
        triggerRequirement: '100 Ultimate Charge',
        ultGain: 0,
        cutsceneLine: '1,000 RNG rolls a second—and the watch just pulled a One-Use Deadly Weapon!',
      },
    ],
    abilities: [
      'Supernatural Wristwatch (1,000/sec): Unremovable summonable watch rolls up to 1,000 random gambles per second—power-ups, regeneration, protection fields, untouchability, invisibility, and immortality.',
      'One-Use Deadly Weapons: Summoned weapons (katana, scythe, sniper rifle, Glock, spear, etc.) kill any touchable foe in one hit, vanishing after single use.',
      'Coin Generation & Palm Healing: Throws generated coins that trigger random effects on hit; palm energy heals living beings and cures diseases and curses.',
    ],
    weakness:
      'Rewards depend entirely on random gambling rolls rather than luck control; one-use weapons cannot kill untouchable opponents, and healing cannot resurrect the dead.',
    loreNote:
      'Gambles at blinding speed through an unremovable wristwatch alongside endless randomized coin throws.',
    sigil: 'roulette',
  },
  {
    id: 'hazarillo',
    name: 'Hazarillo',
    fullName: 'Hazarillo',
    shortLabel: 'Hazarillo',
    title: 'The Toxic Armadillo',
    category: 'powerhouse',
    role: 'tank',
    roleNote:
      'Near-impenetrable armored hide enduring blasts unharmed while punishing melee foes with controlled rolling slams and corrosive poison.',
    maxHp: 260,
    chargedEvery: 2,
    ultMaxCharge: 100,
    species: 'Mutated Human',
    stats: { offense: 78, defense: 89, tactics: 56, hax: 64, mobility: 72 },
    tier: 72,
    tags: ['Corrosive Poison', 'Near-Impenetrable', 'Controlled Roll'],
    kit: [
      {
        id: 'haz_passive',
        slot: 'passive',
        name: 'Near-Impenetrable Skin',
        summary:
          'Exceptionally tough natural hide dampens physical/blade impacts and builds +16 Ultimate charge when tanking enemy hits.',
        effectKind: 'defense',
        powerRatio: 0.94,
        triggerRequirement: 'Always Active (On Hit Tanked)',
        ultGain: 16,
      },
      {
        id: 'haz_jump',
        slot: 'attack',
        name: 'Superhigh Jump & Strength Slam',
        summary:
          'Leaps skyward before slamming down with immense close-range strength (+28 Ult charge, +1 Charged stack).',
        effectKind: 'damage',
        powerRatio: 1.08,
        triggerRequirement: 'Basic Attack',
        ultGain: 28,
      },
      {
        id: 'haz_roll',
        slot: 'charged',
        name: 'Controlled Armadillo Roll',
        summary:
          'After 2 basic attacks, curls into a practised spinning armored shell ramming straight through enemy defenses (+44 Ult charge).',
        effectKind: 'damage',
        powerRatio: 1.22,
        triggerRequirement: 'After 2 Basic Attacks',
        ultGain: 44,
      },
      {
        id: 'haz_ult',
        slot: 'ultimate',
        name: 'Corrosive Contact Poison Surge',
        summary:
          'Requires 100 Ultimate charge. Saturates heavy blows in deadly acid-like poison that burns enemy skin over time (scales against target skin resistance).',
        effectKind: 'burst',
        powerRatio: 1.38,
        triggerRequirement: '100 Ultimate Charge',
        ultGain: 0,
        cutsceneLine: 'Armored shell locked—feel the burn of Corrosive Contact Poison!',
      },
    ],
    abilities: [
      'Extraordinary Durability: Nearly impenetrable skin withstands tremendous impacts and powerful detonations with barely a scratch.',
      'Deadly Corrosive Poison: Physical strikes leave contact poison that burns skin like acid, with severity scaling against target skin resistance.',
      'Superhuman Strength, High Jumping & Controlled Rolling: Combines immense close-range strength and superhigh leaps with practised armadillo-like rolling strikes.',
    ],
    weakness:
      'Poison severity scales down against extreme skin resistance or acid-immune armor; combat toolkit is primarily close-range physical.',
    loreNote:
      'Pairs near-impenetrable hide and practised rolling momentum with acid-like corrosive contact toxins.',
    sigil: 'hazard',
  },
  {
    id: 'morphing',
    name: 'Morphing',
    fullName: 'Morphing',
    shortLabel: 'Morphing',
    title: 'Master Shapeshifter & Opponent Copycat',
    category: 'tactical',
    role: 'infiltrator',
    roleNote:
      'Shapeshifting copycat who transforms into his opponent’s likeness and mirrors their combat style, tempo, and signature strike patterns.',
    maxHp: 165,
    chargedEvery: 2,
    ultMaxCharge: 100,
    species: 'Mutated Human (Shapeshifter)',
    stats: { offense: 74, defense: 68, tactics: 88, hax: 78, mobility: 82 },
    tier: 76,
    tags: ['Opponent Copy', 'Shapeshifting', 'Mirrored Strike'],
    kit: [
      {
        id: 'morph_passive',
        slot: 'passive',
        name: 'Live Opponent Copy & Disguise',
        summary:
          'Copies the opponent’s appearance, sigil, combat weapon style, and partial offense/mobility tempo while confusing enemy aim (+14 Ult/turn).',
        effectKind: 'deceive',
        powerRatio: 0.94,
        triggerRequirement: 'Always Active (Copies Foe)',
        ultGain: 14,
      },
      {
        id: 'morph_limb',
        slot: 'attack',
        name: 'Mirrored Form & Limb Morph',
        summary:
          'Shapes limbs and stance to match the target’s fighting form and attack style (+28 Ult charge, +1 Charged stack).',
        effectKind: 'deceive',
        powerRatio: 1.06,
        triggerRequirement: 'Basic Attack',
        ultGain: 28,
      },
      {
        id: 'morph_voice',
        slot: 'charged',
        name: 'Mirrored Signature Technique',
        summary:
          'After 2 basic attacks, copies the enemy’s sigil, voice, and Charged move style—delivering a mirrored counter-technique (+44 Ult charge).',
        effectKind: 'stealth',
        powerRatio: 1.24,
        triggerRequirement: 'After 2 Basic Attacks',
        ultGain: 44,
      },
      {
        id: 'morph_ult',
        slot: 'ultimate',
        name: 'Perfect Mirror: Stolen Finale',
        summary:
          'Requires 100 Ultimate charge. Fully transforms into the opponent to unleash a mirrored version of their own Ultimate technique from blind spots.',
        effectKind: 'deceive',
        powerRatio: 1.44,
        triggerRequirement: '100 Ultimate Charge',
        ultGain: 0,
        cutsceneLine: 'Same face. Same technique. Now face your own attack—Perfect Mirror!',
      },
    ],
    abilities: [
      'Opponent Form & Style Copying: Transforms into the opponent’s exact build, voice, sigil, and mirrors their signature combat techniques in battle.',
      'Independent Limb Transformation: Modifies individual arms, blades, or reach mid-swing without breaking momentum.',
      'Deception Evasion: Mimicked appearance forces targets without X-Ray or 360° tracking to hesitate or miss.',
    ],
    weakness:
      'Copied output scales below absolute cosmic/immortal hax caps, and X-Ray / 360° tracking sensors penetrate disguise evasion.',
    loreNote:
      'Mastered shapeshifting by age ten—able to copy opponents visually and mirror their own combat styles back at them.',
    sigil: 'morph',
  },
  {
    id: 'satanstar',
    name: 'Satanstar',
    fullName: 'Satanstar',
    shortLabel: 'Satanstar',
    title: 'Cosmic Devil · Ruler of Hell',
    category: 'cosmic',
    role: 'freedom',
    roleNote:
      'Cosmic Ruler of Hell wielding Hellfire, barriers, regeneration, magic absorption, reality/soul/dimensional manipulation, and Infinite Loop.',
    maxHp: 320,
    chargedEvery: 2,
    ultMaxCharge: 100,
    species: 'Cosmic Entity / Devil (Outside Universe)',
    stats: { offense: 97, defense: 94, tactics: 82, hax: 97, mobility: 92 },
    tier: 96,
    tags: ['Reality & Soul', 'Infinite Loop', 'Hellfire'],
    kit: [
      {
        id: 'sat_passive',
        slot: 'passive',
        name: 'Magic Absorption & Devil Regeneration',
        summary:
          'Ruler of Hell from outside the universe; absorbs incoming magic into +18 Ult charge, shifts size, and regenerates wounds.',
        effectKind: 'absorb',
        powerRatio: 1.05,
        triggerRequirement: 'Always Active',
        ultGain: 18,
      },
      {
        id: 'sat_hellfire',
        slot: 'attack',
        name: 'Hellfire & Mystical Barrier',
        summary:
          'Hurls true hellfire meteors and projections while summoning mystical shields (+30 Ult charge, +1 Charged stack).',
        effectKind: 'damage',
        powerRatio: 1.2,
        triggerRequirement: 'Basic Attack',
        ultGain: 30,
      },
      {
        id: 'sat_reality',
        slot: 'charged',
        name: 'Reality, Soul & Dimensional Warp',
        summary:
          'After 2 basic attacks, alters reality and directly strikes the target’s soul across warped dimensions (+46 Ult charge).',
        effectKind: 'bypass',
        powerRatio: 1.36,
        triggerRequirement: 'After 2 Basic Attacks',
        ultGain: 46,
      },
      {
        id: 'sat_ult',
        slot: 'ultimate',
        name: 'Infinite Loop & Hell Troop Summon',
        summary:
          'Requires 100 Ultimate charge. Locks targets inside an indefinite Infinite Loop, summons the realm of Hell, and deploys troops stronger than all devils.',
        effectKind: 'burst',
        powerRatio: 1.54,
        triggerRequirement: '100 Ultimate Charge',
        ultGain: 0,
        cutsceneLine: 'Hell opens above you—step into an eternal Infinite Loop!',
      },
    ],
    abilities: [
      'Reality, Soul & Dimensional Manipulation: Distinctly warps reality, directly affects souls, alters dimensions, manipulates his size, and traps foes inside an Infinite Loop.',
      'Hellfire, Hell Summoning & Sorcery: Commands true hellfire, summons the realm of Hell itself, opens portals, erects mystical barriers, and launches mystical projectiles.',
      'Magic Absorption, Transformation & Troop Summoning: Absorbs incoming magic, assumes any being’s form, regenerates supernaturally, and summons troops stronger than all devils.',
    ],
    weakness:
      'Transforming into another being does not automatically grant their powers or memories; threatened primarily by rule-breaking anomalies or supreme energy absorbers.',
    loreNote:
      'Ruler of Hell from outside the universe commanding sorcery, soul manipulation, and invincible devil-surpassing troops.',
    sigil: 'hellstar',
  },
  {
    id: 'slivetireste',
    name: 'Slivetireste',
    fullName: 'Slivestre Tyrique',
    shortLabel: 'Slivetireste',
    title: 'Tactical Support Strategist',
    category: 'tactical',
    role: 'ranged',
    roleNote:
      'High-IQ tech specialist piercing concealment via X-Ray & microwaves while remotely detonating Holo-Map bombs and Whiplash.',
    maxHp: 140,
    chargedEvery: 2,
    ultMaxCharge: 100,
    species: 'Human (No Superpowers)',
    stats: { offense: 62, defense: 75, tactics: 98, hax: 54, mobility: 72 },
    tier: 68,
    tags: ['Extraordinary IQ', 'Holo-Mapping', 'Tri-Mode Whiplash'],
    kit: [
      {
        id: 'sliv_passive',
        slot: 'passive',
        name: 'Extraordinary IQ & Indestructible Costume',
        summary:
          'Genius intellect inside an acid-proof, cut-proof, wear-proof suit (body inside remains human; builds +14 Ult charge per scan).',
        effectKind: 'defense',
        powerRatio: 0.9,
        triggerRequirement: 'Always Active',
        ultGain: 14,
      },
      {
        id: 'sliv_scan',
        slot: 'attack',
        name: 'X-Ray & Microwave Scan Shot',
        summary:
          'Exposes Blend/Smoke/Disguise via X-Ray & microwaves while plotting holo-traps (+30 Ult charge, +1 Charged stack).',
        effectKind: 'control',
        powerRatio: 1.02,
        triggerRequirement: 'Basic Attack',
        ultGain: 30,
      },
      {
        id: 'sliv_whip',
        slot: 'charged',
        name: 'Tri-Mode Whiplash (Shock/Fire/Ice)',
        summary:
          'After 2 basic attacks, glides by cape and fires Shock, Incinerate, or Coldsnap whip modes matched to target weaknesses (+44 Ult charge).',
        effectKind: 'damage',
        powerRatio: 1.18,
        triggerRequirement: 'After 2 Basic Attacks',
        ultGain: 44,
      },
      {
        id: 'sliv_ult',
        slot: 'ultimate',
        name: 'Holo-Mapping Detonation',
        summary:
          'Requires 100 Ultimate charge. Remotely detonates every pre-placed bomb, trap, and electric snare locked on his battlefield holo-map.',
        effectKind: 'burst',
        powerRatio: 1.36,
        triggerRequirement: '100 Ultimate Charge',
        ultGain: 0,
        cutsceneLine: 'Every blind spot mapped. Every trap armed—Holo-Mapping Detonation!',
      },
    ],
    abilities: [
      'Extraordinary Intelligence & Holo-Mapping: One of the highest IQs recorded; remotely triggers pre-placed bombs, traps, and electric shocks via holo-map.',
      'Indestructible Costume & Gliding Cape: Suit material is immune to acid, cutting, and physical wear (without making his inner body indestructible), paired with an aerial gliding cape.',
      'Retractable Whiplash, X-Ray Helmet & Danger Sense: Wrist whiplash deals Shock, Incinerate, or Coldsnap; X-ray helmet pierces cover while leg-wrist microwaves read held gear and emotion.',
    ],
    weakness:
      'Possesses no supernatural superpowers and relies on tactical preparation, equipment coordination, and battlefield analysis.',
    loreNote:
      'Turns unfavorable matchups through pure preparation, technological sensors, and high-IQ tactical support.',
    sigil: 'holo',
  },
  {
    id: 'soundwaste',
    name: 'Soundwaste',
    fullName: 'Soundwaste',
    shortLabel: 'Soundwaste',
    title: 'The 100,000 BPM Acoustic Mech',
    category: 'guardian',
    role: 'ranged',
    roleNote:
      'Aerial acoustic mech firing 100,000 BPM destructive sound waves from 16 independent speakers while immune to sound and recoil.',
    maxHp: 195,
    chargedEvery: 3,
    ultMaxCharge: 100,
    species: 'Humanoid Mech (Former Human)',
    stats: { offense: 80, defense: 74, tactics: 64, hax: 58, mobility: 82 },
    tier: 71,
    tags: ['100,000 BPM', '16 Speakers', 'Sound Flight'],
    kit: [
      {
        id: 'sw_passive',
        slot: 'passive',
        name: 'Sound, Recoil & Ear-Burst Immunity',
        summary:
          'Completely immune to destructive sound, acoustic recoil, and ear bursts with mechanical ear closure (+10 Ult charge per pulse).',
        effectKind: 'defense',
        powerRatio: 0.92,
        triggerRequirement: 'Always Active',
        ultGain: 10,
      },
      {
        id: 'sw_speakers',
        slot: 'attack',
        name: 'Multi-Speaker Acoustic Pulse',
        summary:
          '16 distributed speakers fire destructive non-musical frequencies across cover (+26 Ult charge, +1 Charged stack).',
        effectKind: 'damage',
        powerRatio: 1.08,
        triggerRequirement: 'Basic Attack',
        ultGain: 26,
      },
      {
        id: 'sw_flight',
        slot: 'charged',
        name: 'Sound-Based Foot Propulsion Dive',
        summary:
          'After 3 basic attacks, rockets upward via downward foot sound-havoc before slamming multi-angle acoustic waves (+46 Ult charge).',
        effectKind: 'control',
        powerRatio: 1.22,
        triggerRequirement: 'After 3 Basic Attacks',
        ultGain: 46,
      },
      {
        id: 'sw_ult',
        slot: 'ultimate',
        name: '100,000 BPM Resonance Surge',
        summary:
          'Requires 100 Ultimate charge. Drives all 16 speakers simultaneously to 100,000 BPM, rattling even armored costumes from within.',
        effectKind: 'burst',
        powerRatio: 1.4,
        triggerRequirement: '100 Ultimate Charge',
        ultGain: 0,
        cutsceneLine: 'Sixteen speakers locked to maximum frequency—100,000 BPM Resonance Surge!',
      },
    ],
    abilities: [
      '16 Distributed Speakers (100,000 BPM): Roughly 16 speakers across his mech body each independently emit destructive ultra-intense sound up to 100,000 BPM.',
      'Sound, Recoil & Ear-Burst Immunity: Completely immune to sound, ear bursts, and acoustic recoil; can mechanically shut his ears.',
      'Sound-Based Flight: Achieves aerial mobility by firing concentrated sound havoc downward from his feet.',
    ],
    weakness:
      'Destructive non-musical sound waves struggle against cosmic reality warpers, indestructible guardians, or broad energy absorbers.',
    loreNote:
      'A villain to outsiders yet a hero to his kingdom; focuses purely on destructive acoustic force rather than melody.',
    sigil: 'sonic',
  },
  {
    id: 'syphron',
    name: 'Syphron',
    fullName: 'Syphron (Saint Vance / Specimen Z)',
    shortLabel: 'Syphron',
    title: 'The Biological Adapter',
    category: 'powerhouse',
    role: 'fighter',
    roleNote:
      'Attrition brawler trading biological hand-morphing blows while adapting to survive non-lethal threats and healing via Repair Suit & Regeneration.',
    maxHp: 230,
    chargedEvery: 2,
    ultMaxCharge: 100,
    species: 'Mutated Super-Soldier (WWI Survivor)',
    stats: { offense: 78, defense: 96, tactics: 71, hax: 84, mobility: 74 },
    tier: 84,
    tags: ['Biological Adapt', 'Repair Suit', 'Hand Morphing'],
    kit: [
      {
        id: 'sy_passive',
        slot: 'passive',
        name: 'Biological Adaptation',
        summary:
          'If he survives an attack category (physical, energy, blade, poison, acoustic), adapts to cut future damage by 65% and gains +14 Ult charge.',
        effectKind: 'adapt',
        powerRatio: 0.98,
        triggerRequirement: 'Always Active (Survive First Hit)',
        ultGain: 14,
      },
      {
        id: 'sy_morph',
        slot: 'attack',
        name: 'Biological Hand Morphing',
        summary:
          'Reshapes his biological hands, arms, and limbs into razor close-combat blades (+28 Ult charge, +1 Charged stack).',
        effectKind: 'damage',
        powerRatio: 1.08,
        triggerRequirement: 'Basic Attack',
        ultGain: 28,
      },
      {
        id: 'sy_suit',
        slot: 'charged',
        name: 'Mechanical Repair Suit Activation',
        summary:
          'After 2 basic attacks, articulated back appendages mend wounds (+20% HP recovery) while counter-slashing (+44 Ult charge).',
        effectKind: 'defense',
        powerRatio: 1.14,
        triggerRequirement: 'After 2 Basic Attacks',
        ultGain: 44,
      },
      {
        id: 'sy_ult',
        slot: 'ultimate',
        name: 'Biological Regeneration Surge',
        summary:
          'Requires 100 Ultimate charge. Triggers massive cellular regeneration (+28% HP), locks multi-threat adaptation, and delivers an adapted finisher.',
        effectKind: 'adapt',
        powerRatio: 1.36,
        triggerRequirement: '100 Ultimate Charge',
        ultGain: 0,
        cutsceneLine: "If it didn't kill him, he already adapted—Biological Regeneration Surge!",
      },
    ],
    abilities: [
      'Biological Adaptation: Survives and adapts to radiation, nuclear blasts, disease, poison, fire, extreme cold/heat, oxygen loss, ageing, and physical damage.',
      'Biological Regeneration & Hand Morphing: Recovers from injury while reshaping his biological hands (alongside biological arms, legs, and feet) into combat weapons.',
      'Mechanical Repair Suit: Iron-like mask, torso, and articulated back appendages containing integrated mechanisms built specifically to repair his body.',
    ],
    weakness:
      'Adaptation is not instantaneous—his body must survive the initial hit before resistance builds, leaving him vulnerable to overwhelming one-shot finishers.',
    loreNote:
      'WWI survivor injected with a 1940 serum, defined by one rule: "If it doesn\'t kill him, he\'ll adapt."',
    sigil: 'helix',
  },
  {
    id: 'takame_eudoki',
    name: 'Takame Eudoki',
    fullName: 'Takame Eudoki',
    shortLabel: 'Takame',
    title: 'One Sword Style · Smoke Master',
    category: 'tactical',
    role: 'dealer',
    roleNote:
      'Lethal One Sword Style master dealing high burst slashes backed by indestructible smoke swords, flight, and concealment.',
    maxHp: 185,
    chargedEvery: 2,
    ultMaxCharge: 100,
    species: 'Human (Superhuman Physique, 32)',
    stats: { offense: 85, defense: 78, tactics: 84, hax: 74, mobility: 86 },
    tier: 80,
    tags: ['One Sword Style', 'Indestructible Smoke', 'Smoke Flight'],
    kit: [
      {
        id: 'tak_passive',
        slot: 'passive',
        name: 'Superhuman Physique & Smoke Capacity',
        summary:
          'Peak conditioning required by Maitre des Montagnes expands indestructible smoke volume (+12 Ult charge per turn).',
        effectKind: 'defense',
        powerRatio: 0.94,
        triggerRequirement: 'Always Active',
        ultGain: 12,
      },
      {
        id: 'tak_smoke',
        slot: 'attack',
        name: 'One Sword Slash & Smoke Veil',
        summary:
          'Cloaks himself in indestructible smoke and darts in with a sharp single-blade cut (+28 Ult charge, +1 Charged stack).',
        effectKind: 'stealth',
        powerRatio: 1.08,
        triggerRequirement: 'Basic Attack',
        ultGain: 28,
      },
      {
        id: 'tak_swords',
        slot: 'charged',
        name: 'Ranged Smoke Swords & Flight',
        summary:
          'After 2 basic attacks, takes aerial flight on solidified smoke and launches flying smoke sword constructs (+44 Ult charge).',
        effectKind: 'damage',
        powerRatio: 1.22,
        triggerRequirement: 'After 2 Basic Attacks',
        ultGain: 44,
      },
      {
        id: 'tak_ult',
        slot: 'ultimate',
        name: 'One Sword Style Decisive Slash',
        summary:
          'Requires 100 Ultimate charge. Engulfs the arena in Maitre des Montagnes smoke before delivering a decisive single-blade cleave.',
        effectKind: 'burst',
        powerRatio: 1.42,
        triggerRequirement: '100 Ultimate Charge',
        ultGain: 0,
        cutsceneLine: 'One blade. Indestructible smoke. Maitre des Montagnes—Final Slash!',
      },
    ],
    abilities: [
      'Indestructible Smoke Manipulation: Originating from the Maitre des Montagnes; indestructible smoke handles concealment, solidification, flight, sword holding, and ranged smoke sword constructs.',
      'One Sword Style Mastery: Ranked among the greatest swordsmen alive, fighting primarily with a single physical blade augmented by smoke manipulation.',
      'Superhuman Physique & Smoke Capacity: Peak physical conditioning allows him to accommodate and generate vastly greater smoke volume.',
    ],
    weakness:
      'Smoke output is bounded by what his physical body can accommodate; X-ray scanners and 360-degree tracking can contest concealment.',
    loreNote:
      'Mastered the Maitre des Montagnes technique through genuine maturity, One Sword Style mastery, and superhuman physical capacity.',
    sigil: 'blade',
  },
  {
    id: 'titran',
    name: 'Titran',
    fullName: 'Titran',
    shortLabel: 'Titran',
    title: 'Ancient Celestial Guardian',
    category: 'guardian',
    role: 'tank',
    roleNote:
      '2,000-ft indestructible solid metal guardian immune to magnetic, energy, and telekinetic forces with Protective Force Fields and Banishment.',
    maxHp: 450,
    chargedEvery: 3,
    ultMaxCharge: 100,
    species: 'Artificial Robot (2,000 ft tall)',
    stats: { offense: 86, defense: 99, tactics: 82, hax: 88, mobility: 58 },
    tier: 92,
    tags: ['Indestructible', 'Force Immunity', 'Banishment'],
    kit: [
      {
        id: 'tit_passive',
        slot: 'passive',
        name: 'Absolute Indestructibility & Force Immunity',
        summary:
          'Impenetrable solid metal immune to magnetic, energy, and telekinetic forces; obeys only Alkefor (+16 Ult charge when shielding hits).',
        effectKind: 'defense',
        powerRatio: 1.05,
        triggerRequirement: 'Always Active',
        ultGain: 16,
      },
      {
        id: 'tit_field',
        slot: 'attack',
        name: 'Protective Force Field',
        summary:
          'Raises a guardian barrier protecting the environment while moving with deliberate care to spare even ants (+26 Ult charge, +1 Charged stack).',
        effectKind: 'defense',
        powerRatio: 1.06,
        triggerRequirement: 'Basic Attack',
        ultGain: 26,
      },
      {
        id: 'tit_auth',
        slot: 'charged',
        name: 'Territorial Authority',
        summary:
          'After 3 basic attacks, invokes Anti-Manipulation sanctuary law to overwhelm intruders inside its perimeter (+45 Ult charge).',
        effectKind: 'control',
        powerRatio: 1.24,
        triggerRequirement: 'After 3 Basic Attacks',
        ultGain: 45,
      },
      {
        id: 'tit_ult',
        slot: 'ultimate',
        name: 'Effortless Banishment',
        summary:
          'Requires 100 Ultimate charge. Effortlessly expels unwanted intruders out of the protected territory without drawn-out physical ruin.',
        effectKind: 'banish',
        powerRatio: 1.5,
        triggerRequirement: '100 Ultimate Charge',
        ultGain: 0,
        cutsceneLine: 'Sanctuary boundary enforced—intruder banished from Ouval de Lokbo Kronis.',
      },
    ],
    abilities: [
      'Absolute Indestructibility & Force Immunity: Impenetrable solid metal skin despite a rusty weathered exterior; immune to magnetic, energy, and telekinetic forces.',
      'Protective Force Field, Territorial Authority & Banishment: Shields its surrounding area, governs entry/exit, and effortlessly banishes unwanted intruders.',
      'Independent Consciousness & Absolute Loyalty: Extremely intelligent with independent senses and Anti-Manipulation, yet accepts orders exclusively from Alkefor.',
    ],
    weakness:
      'Prioritizes protecting its surroundings over self-preservation, moves at steady guardian walking speed to spare even ants, and obeys only Alkefor.',
    loreNote:
      'Built in the future by Fachzent and operated continuously for ~2,000 years as Alkefor’s incorruptible Celestial Guardian.',
    sigil: 'guardian',
  },
];

export const UNPROFILED_ROSTER: UnprofiledCharacter[] = [
  {
    name: 'Ace',
    status: 'Visual Dossier Only',
    note: 'Portrait archived without written ability or lore profile.',
  },
  {
    name: 'Arron',
    status: 'Visual Dossier Only',
    note: 'Portrait archived without written ability or lore profile.',
  },
  {
    name: 'Blackburn',
    status: 'Visual Dossier Only',
    note: 'Portrait archived without written ability or lore profile.',
  },
  {
    name: 'Bryan Ren',
    status: 'Visual Dossier Only',
    note: 'Portrait archived without written ability or lore profile.',
  },
  {
    name: 'Cosmica',
    status: 'Visual Dossier Only',
    note: 'Portrait archived without written ability or lore profile.',
  },
  {
    name: 'Crove',
    status: 'Visual Dossier Only',
    note: 'Portrait archived without written ability or lore profile.',
  },
  {
    name: 'Crycpal',
    status: 'Visual Dossier Only',
    note: 'Portrait archived without written ability or lore profile.',
  },
  {
    name: 'Lockborne',
    status: 'Visual Dossier Only',
    note: 'Portrait archived without written ability or lore profile.',
  },
  {
    name: 'Starriel',
    status: 'Visual Dossier Only',
    note: 'Portrait archived without written ability or lore profile.',
  },
];

interface BalancedFighterProfile {
  maxHp: number;
  chargedEvery: number;
  tier: number;
  roleNote: string;
  stats: CombatantStats;
  kit: KitAbility[];
  abilities: string[];
  weakness: string;
}

export const BALANCED_OVERRIDES: Record<string, BalancedFighterProfile> = {
  alkefor: {
    maxHp: 200,
    chargedEvery: 2,
    tier: 84,
    roleNote:
      'Balanced tactical sorcerer trading instant Titran loyalty overrides for precision chess tempo, guard-piercing bolts, and a checkmate shield wave.',
    stats: { offense: 79, defense: 76, tactics: 86, hax: 82, mobility: 76 },
    kit: [
      {
        id: 'alk_passive_bal',
        slot: 'passive',
        name: 'Tactical Chess Foresight',
        summary:
          'Anticipates enemy combos to dampen critical pressure slightly and builds +12 Ultimate charge each turn.',
        effectKind: 'control',
        powerRatio: 0.9,
        triggerRequirement: 'Always Active',
        ultGain: 12,
      },
      {
        id: 'alk_sorcery_bal',
        slot: 'attack',
        name: 'Arcane Pawn Strike',
        summary:
          'Balanced arcane bolt calibrated for steady sorcery exchanges (+28 Ult charge, +1 Charged stack).',
        effectKind: 'damage',
        powerRatio: 1.0,
        triggerRequirement: 'Basic Attack',
        ultGain: 28,
      },
      {
        id: 'alk_chess_bal',
        slot: 'charged',
        name: "Knight's Fork Gambit",
        summary:
          'After 2 basic attacks, fires an angled arcane burst that pierces 25% of target mitigation (+42 Ult charge).',
        effectKind: 'burst',
        powerRatio: 1.22,
        triggerRequirement: 'After 2 Basic Attacks',
        ultGain: 42,
      },
      {
        id: 'alk_ult_bal',
        slot: 'ultimate',
        name: 'Grandmaster Checkmate',
        summary:
          'Requires 100 Ultimate charge. Unleashes a focused checkmate shockwave and grants +35 Shield HP (no auto-surrender vs Titran).',
        effectKind: 'control',
        powerRatio: 1.42,
        triggerRequirement: '100 Ultimate Charge',
        ultGain: 0,
        cutsceneLine: 'Position calculated—checkmate executed on fair ground.',
      },
    ],
    abilities: [
      'Balanced Chess Sorcery: Incorporates chess principles into fair guard-piercing strikes and defensive shield setup.',
      'Fair Match Protocol: Royal Command over Titran is disabled in Balanced Fight so every duel resolves on combat execution.',
    ],
    weakness: 'Moderate 200 HP pool and relies on tactical spacing against high-offense Dealers.',
  },
  allen: {
    maxHp: 205,
    chargedEvery: 2,
    tier: 84,
    roleNote:
      'Balanced energy brawler with capped energy absorption and steady solar burst scaling.',
    stats: { offense: 81, defense: 79, tactics: 77, hax: 80, mobility: 82 },
    kit: [
      {
        id: 'aln_passive_bal',
        slot: 'passive',
        name: 'Kinetic Energy Capacitor',
        summary:
          'Absorbs 25% of incoming energy or acoustic strikes into a capped 35-point reserve (+12 Ult charge/turn).',
        effectKind: 'absorb',
        powerRatio: 0.9,
        triggerRequirement: 'Always Active',
        ultGain: 12,
      },
      {
        id: 'aln_punch_bal',
        slot: 'attack',
        name: 'Solar Impact Strike',
        summary:
          'Balanced energy-infused martial strike (+28 Ult charge, +1 Charged stack).',
        effectKind: 'damage',
        powerRatio: 1.0,
        triggerRequirement: 'Basic Attack',
        ultGain: 28,
      },
      {
        id: 'aln_vision_bal',
        slot: 'charged',
        name: 'Focused Thermal Beam',
        summary:
          'After 2 basic attacks, projects a concentrated beam boosted by up to +14 stored reserve (+42 Ult charge).',
        effectKind: 'burst',
        powerRatio: 1.2,
        triggerRequirement: 'After 2 Basic Attacks',
        ultGain: 42,
      },
      {
        id: 'aln_ult_bal',
        slot: 'ultimate',
        name: 'Controlled Solar Nova',
        summary:
          'Requires 100 Ultimate charge. Discharges stored reserve (capped) in a balanced solar blast.',
        effectKind: 'burst',
        powerRatio: 1.42,
        triggerRequirement: '100 Ultimate Charge',
        ultGain: 0,
        cutsceneLine: 'Capacitor vented—solar nova calibrated!',
      },
    ],
    abilities: [
      'Capped Energy Absorption: Converts 25% of incoming energy/acoustic attacks into up to 35 bonus charge rather than massive snowballing.',
      'Balanced Solar Arsenal: Consistent close-to-mid-range damage without overwhelming durability gaps.',
    ],
    weakness: 'Physical, blade, and poison attacks bypass energy capacitor charging.',
  },
  anti_zero: {
    maxHp: 200,
    chargedEvery: 2,
    tier: 84,
    roleNote:
      'Competitive anomaly normalized to standard HP and fair 25%–40% armor penetration instead of 999 rule-breaking bypass.',
    stats: { offense: 82, defense: 76, tactics: 79, hax: 84, mobility: 78 },
    kit: [
      {
        id: 'az_passive_bal',
        slot: 'passive',
        name: 'Calibrated Rule Breaker',
        summary:
          'Attacks bypass 25% of enemy armor and shields without breaking HP caps (+12 Ult charge/turn).',
        effectKind: 'bypass',
        powerRatio: 0.95,
        triggerRequirement: 'Always Active',
        ultGain: 12,
      },
      {
        id: 'az_phys_bal',
        slot: 'attack',
        name: 'Vector Disruption',
        summary:
          'Normalized anomaly strike calibrated to standard fighter damage curves (+28 Ult charge, +1 Charged stack).',
        effectKind: 'damage',
        powerRatio: 1.02,
        triggerRequirement: 'Basic Attack',
        ultGain: 28,
      },
      {
        id: 'az_logic_bal',
        slot: 'charged',
        name: 'Paradox Cleave',
        summary:
          'After 2 basic attacks, slices cleanly across defensive barriers (+42 Ult charge).',
        effectKind: 'bypass',
        powerRatio: 1.22,
        triggerRequirement: 'After 2 Basic Attacks',
        ultGain: 42,
      },
      {
        id: 'az_ult_bal',
        slot: 'ultimate',
        name: 'Zero-Point Collapse',
        summary:
          'Requires 100 Ultimate charge. Fires a focused anomaly burst ignoring 40% mitigation without instant deletion.',
        effectKind: 'bypass',
        powerRatio: 1.45,
        triggerRequirement: '100 Ultimate Charge',
        ultGain: 0,
        cutsceneLine: 'Limits normalized—striking straight through the guard!',
      },
    ],
    abilities: [
      'Fair Armor Shred: Replaces total reality/HP bypass with measured 25%–40% defense penetration.',
      'Normalized Frame: Standardized 200 HP pool makes positioning and mitigation meaningful.',
    ],
    weakness: 'Vulnerable to sustained burst and heals once shields are traded evenly.',
  },
  don_claire: {
    maxHp: 190,
    chargedEvery: 2,
    tier: 84,
    roleNote:
      'Balanced sharpshooter with elevated 190 HP and streamlined Blend evasion windows.',
    stats: { offense: 81, defense: 72, tactics: 84, hax: 79, mobility: 83 },
    kit: [
      {
        id: 'dc_passive_bal',
        slot: 'passive',
        name: 'Hide & Seek + Monk Reflexes',
        summary:
          'Blend + Hide & Seek grants invisibility-like unnoticed evasion (28% dodge vs non-sensor strikes) (+12 Ult charge/turn).',
        effectKind: 'stealth',
        powerRatio: 0.94,
        triggerRequirement: 'Always Active',
        ultGain: 12,
      },
      {
        id: 'dc_blend_bal',
        slot: 'attack',
        name: 'Blend + Hide & Seek Shot',
        summary:
          'Vanishes into surrounding light/surfaces (activating Hide & Seek concealment) while firing a crisp shot (+28 Ult charge, +1 Charged stack).',
        effectKind: 'stealth',
        powerRatio: 1.0,
        triggerRequirement: 'Basic Attack',
        ultGain: 28,
      },
      {
        id: 'dc_lubeg_bal',
        slot: 'charged',
        name: 'Bag Lubeg Limb Arsenal',
        summary:
          'After 2 basic attacks, pulls concealed weaponry instantaneously through his hands, arms, or feet (+42 Ult charge).',
        effectKind: 'damage',
        powerRatio: 1.22,
        triggerRequirement: 'After 2 Basic Attacks',
        ultGain: 42,
      },
      {
        id: 'dc_ult_bal',
        slot: 'ultimate',
        name: 'Twin Mystical Non-Phaseable Volley',
        summary:
          'Requires 100 Ultimate charge. Fires infinite-ammo non-phaseable demonic rounds piercing 25% guard & Untouchable states (+12% vs demons).',
        effectKind: 'burst',
        powerRatio: 1.46,
        triggerRequirement: '100 Ultimate Charge',
        ultGain: 0,
        cutsceneLine: 'Hidden by Hide & Seek, impossible to phase—volley away!',
      },
    ],
    abilities: [
      'Buffed Ranged Footing: Upgraded 190 HP and competitive gunplay scaling keep pace with cosmic bruisers.',
      'Sensor Counterplay: X-Ray and 360° optics still spot Blend fairly.',
    ],
    weakness: 'Lower raw armor than Tanks and relies on mobility & Blend uptime.',
  },
  fifiare: {
    maxHp: 205,
    chargedEvery: 2,
    tier: 84,
    roleNote:
      'Balanced elemental freedom striker with capped fire/heat absorption and calibrated Blefiare blue-plasma bursts.',
    stats: { offense: 83, defense: 76, tactics: 76, hax: 82, mobility: 82 },
    kit: [
      {
        id: 'fifi_passive_bal',
        slot: 'passive',
        name: 'Calibrated Flame Body',
        summary:
          'Absorbs 25% of fire/thermal strikes into +12 Ult charge and steady ember sustain (+12 Ult/turn).',
        effectKind: 'absorb',
        powerRatio: 0.92,
        triggerRequirement: 'Always Active',
        ultGain: 12,
      },
      {
        id: 'fifi_temp_bal',
        slot: 'attack',
        name: 'Thermal Pulse Flare',
        summary:
          'Directs concentrated flames selectively at the opponent (+28 Ult charge, +1 Charged stack).',
        effectKind: 'damage',
        powerRatio: 1.0,
        triggerRequirement: 'Basic Attack',
        ultGain: 28,
      },
      {
        id: 'fifi_flight_bal',
        slot: 'charged',
        name: 'Jet-Flame Detonation',
        summary:
          'After 2 basic attacks, dashes airborne and drops a calibrated explosive blast (+42 Ult charge).',
        effectKind: 'burst',
        powerRatio: 1.22,
        triggerRequirement: 'After 2 Basic Attacks',
        ultGain: 42,
      },
      {
        id: 'fifi_ult_bal',
        slot: 'ultimate',
        name: 'Blefiare: Plasma Burst',
        summary:
          'Requires 100 Ultimate charge. Shifts briefly into blue-plasma Blefiare for high burst at a mild 5% cooling cost.',
        effectKind: 'burst',
        powerRatio: 1.48,
        triggerRequirement: '100 Ultimate Charge',
        ultGain: 0,
        cutsceneLine: 'Flames turn blue—Blefiare Plasma Burst engaged!',
      },
    ],
    abilities: [
      'Balanced Fire Absorption: Absorbs 25% of fire/thermal strikes without full elemental immunity.',
      'Controlled Blefiare Cost: Blue-plasma burst trades 5% max HP recoil for top-end burst output.',
    ],
    weakness: 'Ice/Coldsnap whips and sustained focus fire chip through 76 Durability.',
  },
  gigamonit: {
    maxHp: 205,
    chargedEvery: 3,
    tier: 84,
    roleNote:
      'Balanced heavy Dealer retaining 360° attack dodging, sight reveal, and shield-breaking pressure within a 205 HP frame.',
    stats: { offense: 86, defense: 77, tactics: 79, hax: 79, mobility: 80 },
    kit: [
      {
        id: 'gig_passive_bal',
        slot: 'passive',
        name: 'Tri-Ocular Precision & Dodge',
        summary:
          'Exposes enemy stealth/Blend and retains a balanced 22% attack dodge rate (+12 Ult charge/turn).',
        effectKind: 'control',
        powerRatio: 0.94,
        triggerRequirement: 'Always Active',
        ultGain: 12,
      },
      {
        id: 'gig_strike_bal',
        slot: 'attack',
        name: 'Titan Gauntlet Blow',
        summary:
          'Normalized heavy melee blow tuned for fair multi-round brawls (+28 Ult charge, +1 Charged stack).',
        effectKind: 'damage',
        powerRatio: 1.04,
        triggerRequirement: 'Basic Attack',
        ultGain: 28,
      },
      {
        id: 'gig_domain_bal',
        slot: 'charged',
        name: 'Gravity Anchor Slam',
        summary:
          'After 3 basic attacks, briefly slows enemy turn order with localized gravity pressure (+42 Ult charge).',
        effectKind: 'control',
        powerRatio: 1.22,
        triggerRequirement: 'After 3 Basic Attacks',
        ultGain: 42,
      },
      {
        id: 'gig_ult_bal',
        slot: 'ultimate',
        name: 'Measured Seismic Impact',
        summary:
          'Requires 100 Ultimate charge. Slams the arena floor, shattering up to 45 enemy Shield HP.',
        effectKind: 'burst',
        powerRatio: 1.44,
        triggerRequirement: '100 Ultimate Charge',
        ultGain: 0,
        cutsceneLine: 'Three eyes locked—seismic impact!',
      },
    ],
    abilities: [
      '360° Evasion & Detection: Dodges 22% of attacks and strips Blend, Smoke Veil, and Morphing disguise.',
      'Shield Breaker: Punishes shield-stacking foes on Charged and Ultimate turns.',
    ],
    weakness: '3-hit Charged cadence takes slightly longer to cycle than agile skirmishers.',
  },
  gingson: {
    maxHp: 200,
    chargedEvery: 2,
    tier: 84,
    roleNote:
      'Balanced fortune duelist replacing untouchable immunity and 1-hit KO with tight watch buffs and precision shots.',
    stats: { offense: 79, defense: 77, tactics: 81, hax: 82, mobility: 80 },
    kit: [
      {
        id: 'gin_passive_bal',
        slot: 'passive',
        name: 'Calibrated Chrono-Watch',
        summary:
          'Cycles modest tactical rolls (+25 Shield, +10% dmg boost, or +10% Ult) instead of full invulnerability (+12 Ult/turn).',
        effectKind: 'gamble',
        powerRatio: 0.94,
        triggerRequirement: 'Always Active',
        ultGain: 12,
      },
      {
        id: 'gin_coin_bal',
        slot: 'attack',
        name: 'Precision Coin Toss',
        summary:
          'Controlled coin toss within a tight 0.94x–1.10x variance window (+28 Ult charge, +1 Charged stack).',
        effectKind: 'gamble',
        powerRatio: 1.0,
        triggerRequirement: 'Basic Attack',
        ultGain: 28,
      },
      {
        id: 'gin_heal_bal',
        slot: 'charged',
        name: 'Vitality Palm',
        summary:
          'After 2 basic attacks, restores 14% max HP, clears poison/snares, and delivers a crisp palm strike (+42 Ult charge).',
        effectKind: 'defense',
        powerRatio: 1.06,
        triggerRequirement: 'After 2 Basic Attacks',
        ultGain: 42,
      },
      {
        id: 'gin_ult_bal',
        slot: 'ultimate',
        name: 'Ace Caliber Shot',
        summary:
          'Requires 100 Ultimate charge. Guaranteed critical shot tuned to 1.46x power (no instant 1-hit KO).',
        effectKind: 'burst',
        powerRatio: 1.46,
        triggerRequirement: '100 Ultimate Charge',
        ultGain: 0,
        cutsceneLine: 'Watch calibrated—ace shot on target!',
      },
    ],
    abilities: [
      'Fair Watch Mechanics: Provides tactical shields and steady tempo without unhittable stall.',
      'Precision Finisher: Ultimate deals crisp critical damage without ending full-HP opponents in one hit.',
    ],
    weakness: 'Relies on balanced sustain cycles rather than runaway RNG spikes.',
  },
  hazarillo: {
    maxHp: 245,
    chargedEvery: 2,
    tier: 84,
    roleNote:
      'Balanced Tank with competitive speed/HP scaling and capped corrosive mist damage.',
    stats: { offense: 76, defense: 86, tactics: 75, hax: 80, mobility: 81 },
    kit: [
      {
        id: 'haz_passive_bal',
        slot: 'passive',
        name: 'Tempered Carapace',
        summary:
          'Reduces direct physical/blade impacts by 18% and gains +8 Ult charge when struck (+12 Ult/turn).',
        effectKind: 'defense',
        powerRatio: 0.9,
        triggerRequirement: 'Always Active',
        ultGain: 12,
      },
      {
        id: 'haz_slam_bal',
        slot: 'attack',
        name: 'Vaulting Body Slam',
        summary:
          'Agile leaping slam calibrated for steady Tank exchanges (+28 Ult charge, +1 Charged stack).',
        effectKind: 'damage',
        powerRatio: 0.98,
        triggerRequirement: 'Basic Attack',
        ultGain: 28,
      },
      {
        id: 'haz_roll_bal',
        slot: 'charged',
        name: 'Armored Shell Crush',
        summary:
          'After 2 basic attacks, curls into a reinforced spinning impact (+42 Ult charge).',
        effectKind: 'damage',
        powerRatio: 1.2,
        triggerRequirement: 'After 2 Basic Attacks',
        ultGain: 42,
      },
      {
        id: 'haz_ult_bal',
        slot: 'ultimate',
        name: 'Regulated Acid Mist',
        summary:
          'Requires 100 Ultimate charge. Unleashes a corrosive burst plus a capped 1-stack poison tick.',
        effectKind: 'burst',
        powerRatio: 1.38,
        triggerRequirement: '100 Ultimate Charge',
        ultGain: 0,
        cutsceneLine: 'Carapace locked—corrosive cloud deployed!',
      },
    ],
    abilities: [
      'Balanced Tank Frame: 245 HP and 18% physical dampening let Hazarillo anchor fights fairly.',
      'Capped Poison Stack: Prevents runaway Acid DoT while still pressuring non-hazmat foes.',
    ],
    weakness: 'Energy, sonic, and magic attacks bypass physical carapace dampening.',
  },
  morphing: {
    maxHp: 190,
    chargedEvery: 2,
    tier: 84,
    roleNote:
      'Rebalanced Infiltrator promoted to 190 HP and competitive flank multipliers so disguise & feints duel evenly.',
    stats: { offense: 80, defense: 71, tactics: 85, hax: 77, mobility: 86 },
    kit: [
      {
        id: 'mrp_passive_bal',
        slot: 'passive',
        name: 'Live Mimicry & Ambush Stance',
        summary:
          'Copies opponent sigil & combat tempo while disguised turns grant 20% evasion against non-sensor foes (+12 Ult/turn).',
        effectKind: 'deceive',
        powerRatio: 0.94,
        triggerRequirement: 'Always Active',
        ultGain: 12,
      },
      {
        id: 'mrp_limb_bal',
        slot: 'attack',
        name: 'Mirrored Morph Strike',
        summary:
          'Mirrors the opponent’s basic weapon angle mid-swing for balanced trades (+28 Ult charge, +1 Charged stack).',
        effectKind: 'damage',
        powerRatio: 1.0,
        triggerRequirement: 'Basic Attack',
        ultGain: 28,
      },
      {
        id: 'mrp_mimic_bal',
        slot: 'charged',
        name: 'Mirrored Counter Technique',
        summary:
          'After 2 basic attacks, adopts target stance & attack category to deliver a fair mirrored burst (+42 Ult charge).',
        effectKind: 'deceive',
        powerRatio: 1.22,
        triggerRequirement: 'After 2 Basic Attacks',
        ultGain: 42,
      },
      {
        id: 'mrp_ult_bal',
        slot: 'ultimate',
        name: 'Phantom Replica Barrage',
        summary:
          'Requires 100 Ultimate charge. Transforms into the target to deliver a mirrored multi-angle finisher piercing 25% guard.',
        effectKind: 'deceive',
        powerRatio: 1.44,
        triggerRequirement: '100 Ultimate Charge',
        ultGain: 0,
        cutsceneLine: 'Form and strike mirrored—attacking from every blind spot!',
      },
    ],
    abilities: [
      'Competitive Mimicry: Copies opponent sigil and attack style cleanly without unbalanced canon instant-wins.',
      'Balanced Infiltration: Upgraded 190 HP and mobility let Morphing duel evenly.',
    ],
    weakness: 'X-Ray and 360° optics expose disguised evasion windows.',
  },
  satanstar: {
    maxHp: 205,
    chargedEvery: 2,
    tier: 84,
    roleNote:
      'Balanced cosmic warlock with capped sustain and a brief 1-turn Temporal Snare replacing permanent Infinite Loop lockdown.',
    stats: { offense: 81, defense: 78, tactics: 79, hax: 83, mobility: 78 },
    kit: [
      {
        id: 'sat_passive_bal',
        slot: 'passive',
        name: 'Hellfire Reserve',
        summary:
          'Recovers 7% max HP when below 60% HP and reduces magic strikes by 15% (+12 Ult charge/turn).',
        effectKind: 'absorb',
        powerRatio: 0.94,
        triggerRequirement: 'Always Active',
        ultGain: 12,
      },
      {
        id: 'sat_hell_bal',
        slot: 'attack',
        name: 'Cinder Flare',
        summary:
          'Controlled infernal strike tuned for balanced round pacing (+28 Ult charge, +1 Charged stack).',
        effectKind: 'damage',
        powerRatio: 1.0,
        triggerRequirement: 'Basic Attack',
        ultGain: 28,
      },
      {
        id: 'sat_warp_bal',
        slot: 'charged',
        name: 'Abyssal Rift Strike',
        summary:
          'After 2 basic attacks, tears a localized rift for crisp burst damage (+42 Ult charge).',
        effectKind: 'burst',
        powerRatio: 1.22,
        triggerRequirement: 'After 2 Basic Attacks',
        ultGain: 42,
      },
      {
        id: 'sat_ult_bal',
        slot: 'ultimate',
        name: 'Timed Temporal Snare',
        summary:
          'Requires 100 Ultimate charge. Deals balanced cosmic burst plus a single 14-damage temporal echo (no permanent stun lock).',
        effectKind: 'control',
        powerRatio: 1.42,
        triggerRequirement: '100 Ultimate Charge',
        ultGain: 0,
        cutsceneLine: 'A brief rift in time—one strike, clean and final!',
      },
    ],
    abilities: [
      'Balanced Devil Sustain: 7% conditional healing keeps him durable without immortal scaling.',
      'No Permanent Infinite Loop: Temporal Snare applies one clean echo tick without locking opponents out.',
    ],
    weakness: 'Normalized 205 HP makes him vulnerable to focused Dealer & Ranged burst.',
  },
  slivetireste: {
    maxHp: 190,
    chargedEvery: 2,
    tier: 84,
    roleNote:
      'Upgraded tactical specialist with 190 HP and competitive gadget burst matching cosmic tiers.',
    stats: { offense: 78, defense: 74, tactics: 87, hax: 81, mobility: 79 },
    kit: [
      {
        id: 'slv_passive_bal',
        slot: 'passive',
        name: 'Reinforced Exo-Suit',
        summary:
          'Cuts poison DoT by 50%, exposes stealth with X-Ray sensors, and builds +12 Ult charge/turn.',
        effectKind: 'defense',
        powerRatio: 0.92,
        triggerRequirement: 'Always Active',
        ultGain: 12,
      },
      {
        id: 'slv_scan_bal',
        slot: 'attack',
        name: 'Tactical Pulse Bolt',
        summary:
          'Reveals hidden foes and arms a Holo-Charge while dealing crisp ranged damage (+28 Ult charge, +1 Charged stack).',
        effectKind: 'control',
        powerRatio: 0.98,
        triggerRequirement: 'Basic Attack',
        ultGain: 28,
      },
      {
        id: 'slv_whip_bal',
        slot: 'charged',
        name: 'Arc-Elemental Whiplash',
        summary:
          'After 2 basic attacks, cracks an electrified shock whip for strong tactical burst (+42 Ult charge).',
        effectKind: 'burst',
        powerRatio: 1.22,
        triggerRequirement: 'After 2 Basic Attacks',
        ultGain: 42,
      },
      {
        id: 'slv_ult_bal',
        slot: 'ultimate',
        name: 'Synchronized Holo-Detonation',
        summary:
          'Requires 100 Ultimate charge. Triggers mapped battlefield charges for a high-precision tactical finisher.',
        effectKind: 'burst',
        powerRatio: 1.44,
        triggerRequirement: '100 Ultimate Charge',
        ultGain: 0,
        cutsceneLine: 'Target locked on Holo-Map—detonating charges!',
      },
    ],
    abilities: [
      'Competitive Tech Scaling: Upgraded offensive ratios and 190 HP let tech tactics challenge heavy hitters.',
      'Stealth Counter: X-Ray & Microwaves cleanly strip enemy Blend and Disguises.',
    ],
    weakness: 'Lower base armor than Tanks and Fighters if caught in prolonged brawls.',
  },
  soundwaste: {
    maxHp: 195,
    chargedEvery: 3,
    tier: 84,
    roleNote:
      'Balanced acoustic ranger with agile thruster dives and calibrated 100k BPM barrier pressure.',
    stats: { offense: 81, defense: 75, tactics: 80, hax: 80, mobility: 83 },
    kit: [
      {
        id: 'snd_passive_bal',
        slot: 'passive',
        name: 'Acoustic Dampener',
        summary:
          'Resists 35% of acoustic/recoil disruption and maintains rapid ranged tempo (+12 Ult charge/turn).',
        effectKind: 'defense',
        powerRatio: 0.92,
        triggerRequirement: 'Always Active',
        ultGain: 12,
      },
      {
        id: 'snd_pulse_bal',
        slot: 'attack',
        name: 'Harmonic Pulse Shot',
        summary:
          'Focused directional sound blast calibrated for consistent pressure (+28 Ult charge, +1 Charged stack).',
        effectKind: 'damage',
        powerRatio: 1.0,
        triggerRequirement: 'Basic Attack',
        ultGain: 28,
      },
      {
        id: 'snd_dive_bal',
        slot: 'charged',
        name: 'Thruster Dive Kick',
        summary:
          'After 3 basic attacks, launches via sonic foot boosters for a high-velocity strike (+42 Ult charge).',
        effectKind: 'burst',
        powerRatio: 1.24,
        triggerRequirement: 'After 3 Basic Attacks',
        ultGain: 42,
      },
      {
        id: 'snd_ult_bal',
        slot: 'ultimate',
        name: 'Resonant Shockwave',
        summary:
          'Requires 100 Ultimate charge. Projects a 100,000 BPM shockwave that bypasses 25% shield guard.',
        effectKind: 'burst',
        powerRatio: 1.44,
        triggerRequirement: '100 Ultimate Charge',
        ultGain: 0,
        cutsceneLine: 'Frequency locked—100,000 BPM shockwave!',
      },
    ],
    abilities: [
      'Balanced Acoustic Burst: Pierces shield guards cleanly without overpowering durability.',
      'High Mobility Tempo: Fast turn initiative lets Soundwaste contest early momentum.',
    ],
    weakness: 'Energy absorbers like Allen can convert part of acoustic hits into reserve.',
  },
  syphron: {
    maxHp: 220,
    chargedEvery: 2,
    tier: 84,
    roleNote:
      'Balanced sustain Fighter with capped 20% adaptation and 13%–16% recovery windows.',
    stats: { offense: 80, defense: 80, tactics: 79, hax: 80, mobility: 80 },
    kit: [
      {
        id: 'syp_passive_bal',
        slot: 'passive',
        name: 'Controlled Adaptation',
        summary:
          'Reduces repeat damage types by a balanced 20% after surviving an initial strike (+12 Ult charge/turn).',
        effectKind: 'adapt',
        powerRatio: 0.94,
        triggerRequirement: 'Always Active',
        ultGain: 12,
      },
      {
        id: 'syp_morph_bal',
        slot: 'attack',
        name: 'Biomorph Slash',
        summary:
          'Reshapes forearm into an organic weapon for clean melee trades (+28 Ult charge, +1 Charged stack).',
        effectKind: 'damage',
        powerRatio: 1.0,
        triggerRequirement: 'Basic Attack',
        ultGain: 28,
      },
      {
        id: 'syp_suit_bal',
        slot: 'charged',
        name: 'Tactical Nano-Patch',
        summary:
          'After 2 basic attacks, restores 13% max HP while delivering a solid counter-strike (+42 Ult charge).',
        effectKind: 'defense',
        powerRatio: 1.08,
        triggerRequirement: 'After 2 Basic Attacks',
        ultGain: 42,
      },
      {
        id: 'syp_ult_bal',
        slot: 'ultimate',
        name: 'Overclocked Regeneration Strike',
        summary:
          'Requires 100 Ultimate charge. Strikes hard while restoring 16% max HP.',
        effectKind: 'adapt',
        powerRatio: 1.38,
        triggerRequirement: '100 Ultimate Charge',
        ultGain: 0,
        cutsceneLine: 'Bio-frame stabilized—counterattack engaged!',
      },
    ],
    abilities: [
      'Fair Adaptation Cap: 20% repeat resistance rewards mixed-kit opponents without walling pure specialists.',
      'Balanced Sustain: 13%–16% heals complement 220 HP cleanly.',
    ],
    weakness: 'Lower burst ceiling than Dealers; relies on winning sustained exchanges.',
  },
  takame_eudoki: {
    maxHp: 195,
    chargedEvery: 2,
    tier: 84,
    roleNote:
      'Balanced blade Dealer combining agile Smoke Veil evasion with clean single-sword burst.',
    stats: { offense: 85, defense: 73, tactics: 80, hax: 76, mobility: 85 },
    kit: [
      {
        id: 'tak_passive_bal',
        slot: 'passive',
        name: 'Mountain Blade Poise',
        summary:
          'Smoke Veil grants a fair 20% evasion check against non-sensor strikes (+12 Ult charge/turn).',
        effectKind: 'stealth',
        powerRatio: 0.94,
        triggerRequirement: 'Always Active',
        ultGain: 12,
      },
      {
        id: 'tak_slash_bal',
        slot: 'attack',
        name: 'Single-Edge Draw',
        summary:
          'Crisp one-sword slash while stepping into Smoke Veil (+28 Ult charge, +1 Charged stack).',
        effectKind: 'damage',
        powerRatio: 1.02,
        triggerRequirement: 'Basic Attack',
        ultGain: 28,
      },
      {
        id: 'tak_smoke_bal',
        slot: 'charged',
        name: 'Aerial Smoke Blades',
        summary:
          'After 2 basic attacks, unleashes ranged smoke blades from above (+42 Ult charge).',
        effectKind: 'burst',
        powerRatio: 1.22,
        triggerRequirement: 'After 2 Basic Attacks',
        ultGain: 42,
      },
      {
        id: 'tak_ult_bal',
        slot: 'ultimate',
        name: 'Zenith One-Sword Draw',
        summary:
          'Requires 100 Ultimate charge. Executes an ultra-clean mountain iai finisher.',
        effectKind: 'burst',
        powerRatio: 1.45,
        triggerRequirement: '100 Ultimate Charge',
        ultGain: 0,
        cutsceneLine: 'One blade, one breath—zenith cut!',
      },
    ],
    abilities: [
      'Competitive Dealer Output: High 85 Offense & 85 Mobility shine in balanced rounds.',
      'Fair Smoke Evasion: Helpful defensive utility without untouchable stall.',
    ],
    weakness: 'Modest 73 Durability makes him susceptible to heavy Ultimates when Smoke Veil is pierced.',
  },
  titran: {
    maxHp: 250,
    chargedEvery: 3,
    tier: 84,
    roleNote:
      'Balanced Tank scaled down from 450 HP & 92% immunity to 250 HP, fair 18% alloy mitigation, and knockback Ultimate (no instant Banishment).',
    stats: { offense: 74, defense: 87, tactics: 78, hax: 81, mobility: 78 },
    kit: [
      {
        id: 'tit_passive_bal',
        slot: 'passive',
        name: 'Sanctuary Alloy',
        summary:
          'Reduces incoming strikes by a fair 18% and builds +12 Ult charge per turn (no 92% force immunity).',
        effectKind: 'defense',
        powerRatio: 0.9,
        triggerRequirement: 'Always Active',
        ultGain: 12,
      },
      {
        id: 'tit_field_bal',
        slot: 'attack',
        name: 'Bastion Field Strike',
        summary:
          'Delivers a steady guardian strike and raises +35 Shield HP (+28 Ult charge, +1 Charged stack).',
        effectKind: 'defense',
        powerRatio: 0.96,
        triggerRequirement: 'Basic Attack',
        ultGain: 28,
      },
      {
        id: 'tit_auth_bal',
        slot: 'charged',
        name: 'Sanctuary Shock',
        summary:
          'After 3 basic attacks, compresses the barrier into a heavy area slam (+42 Ult charge).',
        effectKind: 'control',
        powerRatio: 1.2,
        triggerRequirement: 'After 3 Basic Attacks',
        ultGain: 42,
      },
      {
        id: 'tit_ult_bal',
        slot: 'ultimate',
        name: 'Boundary Pulse',
        summary:
          'Requires 100 Ultimate charge. Fires a heavy sanctuary shockwave that breaks enemy shields (no instant banish KO).',
        effectKind: 'burst',
        powerRatio: 1.42,
        triggerRequirement: '100 Ultimate Charge',
        ultGain: 0,
        cutsceneLine: 'Sanctuary perimeter reinforced—holding the line!',
      },
    ],
    abilities: [
      'Balanced Tank Anchor: 250 HP, 18% alloy mitigation, and +35 shields keep Titran durable yet defeatable.',
      'Fair Matchup Rule: No instant Banishment KO and no automatic surrender to Alkefor.',
    ],
    weakness: 'Lower offense & 3-hit Charged cycle let sustained Dealers or sustain Fighters race it down.',
  },
};

export function getCombatantForMode(fighter: Combatant, balanceMode: BalanceMode = 'lore'): Combatant {
  if (balanceMode === 'lore') return fighter;
  const ov = BALANCED_OVERRIDES[fighter.id];
  if (!ov) return fighter;
  return {
    ...fighter,
    maxHp: ov.maxHp,
    chargedEvery: ov.chargedEvery,
    tier: ov.tier,
    roleNote: ov.roleNote,
    stats: ov.stats,
    kit: ov.kit,
    abilities: ov.abilities,
    weakness: ov.weakness,
  };
}

export function getCombatantsForMode(balanceMode: BalanceMode = 'lore'): Combatant[] {
  return COMBATANTS.map((c) => getCombatantForMode(c, balanceMode));
}

export type DummyProfilePreset = 'standard' | 'armored' | 'thermal';

export function createTrainingDummy(preset: DummyProfilePreset = 'standard'): Combatant {
  const isArmored = preset === 'armored';
  const isThermal = preset === 'thermal';
  return {
    id: 'training_dummy',
    name: isArmored ? 'Heavy Tank Dummy' : isThermal ? 'Infernal Target Dummy' : 'Proving Ground Dummy',
    fullName: 'Indestructible Training Dummy (Non-Combatant)',
    shortLabel: isArmored ? 'Tank Dummy' : isThermal ? 'Flame Dummy' : 'Dummy',
    title: 'Immortal Practice Target · Never Attacks',
    category: 'guardian',
    role: 'tank',
    roleNote:
      'Dedicated practice target built strictly for testing character kits, combos, RNG rolls, dodges, and Ultimates. Never attacks and cannot die.',
    maxHp: 9999,
    chargedEvery: 99,
    ultMaxCharge: 100,
    species: 'Enchanted Target Post',
    stats: {
      offense: 0,
      defense: isArmored ? 92 : 60,
      tactics: 0,
      hax: 0,
      mobility: 0,
    },
    tier: 0,
    tags: ['Never Dies', 'Never Attacks', 'Kit Sandbox'],
    kit: [
      {
        id: 'dum_passive',
        slot: 'passive',
        name: 'Unbreakable Frame & Pacifist Core',
        summary:
          'Never throws attacks and instantly restores any damage taken—ideal for testing DPS, status procs, and Ultimates.',
        effectKind: 'defense',
        powerRatio: 0,
        triggerRequirement: 'Always Active (Test Mode Only)',
        ultGain: 0,
      },
      {
        id: 'dum_idle',
        slot: 'attack',
        name: 'Passive Stance',
        summary: 'Holds position without retaliating.',
        effectKind: 'defense',
        powerRatio: 0,
        triggerRequirement: 'Non-Combatant',
        ultGain: 0,
      },
      {
        id: 'dum_guard',
        slot: 'charged',
        name: isArmored ? 'Reinforced Steel Plate' : 'Elastic Absorber',
        summary: isArmored
          ? 'Tests armor penetration, Rule Violation, and heavy Tank shred.'
          : 'Absorbs standard hits without flinching.',
        effectKind: 'defense',
        powerRatio: 0,
        triggerRequirement: 'Non-Combatant',
        ultGain: 0,
      },
      {
        id: 'dum_regen',
        slot: 'ultimate',
        name: 'Immortal Self-Reset',
        summary: 'Cannot be KO’d, banished permanently, or defeated.',
        effectKind: 'defense',
        powerRatio: 0,
        triggerRequirement: 'Always Immortal',
        ultGain: 0,
      },
    ],
    abilities: [
      'Indestructible Dummy: Instantly rebounds from fatal hits, One-Use Weapons, and Banishment—never dies.',
      'Zero Offense: Never strikes back; strictly reserved for the dedicated Dummy section and excluded from Spin Wheel & Tournament.',
    ],
    weakness: 'Stationary practice target with 0 offense.',
    loreNote:
      'Isolated from official Spin Wheel draws and Tournament brackets for pure kit experimentation.',
    sigil: 'dummy',
  };
}

export const TRAINING_DUMMY: Combatant = createTrainingDummy('standard');

