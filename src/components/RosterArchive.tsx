import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Ban,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Search,
  Sparkles,
  Star,
  Target,
  X,
} from 'lucide-react';
import type {
  BalanceMode,
  Combatant,
  CombatantCategory,
  CombatRole,
  UnprofiledCharacter,
} from '../types/warvel';
import { FACTION_ARTWORK } from '../data/visualAssets';
import { ROLE_META, getCombatantForMode } from '../data/warvelData';
import { FighterSigil } from './FighterSigil';

interface RosterArchiveProps {
  combatants: Combatant[];
  unprofiled: UnprofiledCharacter[];
  balanceMode: BalanceMode;
  fighterAId: string;
  fighterBId: string;
  bannedIds: string[];
  favorites: string[];
  filterCategory: 'all' | CombatantCategory;
  isDark: boolean;
  onFilterChange: (cat: 'all' | CombatantCategory) => void;
  onToggleFavorite: (id: string) => void;
  onToggleBan: (id: string) => void;
  onAssignCorner: (side: 'A' | 'B', fighterId: string) => void;
  onTestDummy?: (fighterId: string) => void;
}

type SortKey = 'name' | 'tier' | 'maxHp' | 'offense' | 'defense' | 'tactics' | 'hax' | 'mobility';

const CATEGORY_FILTERS: Array<{ id: CombatantCategory; label: string }> = [
  { id: 'cosmic', label: 'Cosmic & Anomaly' },
  { id: 'powerhouse', label: 'Energy & Strength' },
  { id: 'tactical', label: 'Tactical & Blade' },
  { id: 'guardian', label: 'Guardian & Mech' },
];

const ROLE_FILTERS: Array<{ id: 'all' | CombatRole; label: string }> = [
  { id: 'all', label: 'All Roles' },
  { id: 'freedom', label: 'Freedom' },
  { id: 'tank', label: 'Tank' },
  { id: 'fighter', label: 'Fighter' },
  { id: 'ranged', label: 'Ranged' },
  { id: 'dealer', label: 'Dealer' },
  { id: 'infiltrator', label: 'Infiltrator' },
];

const CATEGORIES: CombatantCategory[] = ['cosmic', 'powerhouse', 'tactical', 'guardian'];

const STAT_ROWS: Array<{ key: keyof Combatant['stats']; label: string }> = [
  { key: 'offense', label: 'Offense' },
  { key: 'defense', label: 'Durability' },
  { key: 'tactics', label: 'Tactics & IQ' },
  { key: 'hax', label: 'Special / Hax' },
  { key: 'mobility', label: 'Mobility' },
];

export function RosterArchive({
  combatants,
  unprofiled,
  balanceMode,
  fighterAId,
  fighterBId,
  bannedIds,
  favorites,
  filterCategory,
  isDark,
  onFilterChange,
  onToggleFavorite,
  onToggleBan,
  onAssignCorner,
  onTestDummy,
}: RosterArchiveProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | CombatRole>('all');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>('name');
  const [failedArt, setFailedArt] = useState<Record<string, boolean>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [inspectMode, setInspectMode] = useState<BalanceMode>(balanceMode);
  const inspectorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setInspectMode(balanceMode);
  }, [balanceMode]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredList = combatants
    .filter((c) => {
      if (onlyFavorites && !favorites.includes(c.id)) return false;
      const matchesCat = filterCategory === 'all' || c.category === filterCategory;
      if (!matchesCat) return false;
      const matchesRole = roleFilter === 'all' || c.role === roleFilter;
      if (!matchesRole) return false;
      if (!normalizedQuery) return true;
      return (
        c.name.toLowerCase().includes(normalizedQuery) ||
        c.title.toLowerCase().includes(normalizedQuery) ||
        c.roleNote.toLowerCase().includes(normalizedQuery) ||
        ROLE_META[c.role].label.toLowerCase().includes(normalizedQuery) ||
        c.tags.some((t) => t.toLowerCase().includes(normalizedQuery))
      );
    })
    .sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'tier') return b.tier - a.tier;
      if (sortBy === 'maxHp') return b.maxHp - a.maxHp;
      return b.stats[sortBy] - a.stats[sortBy];
    });

  const filteredUnprofiled = normalizedQuery
    ? unprofiled.filter((u) => u.name.toLowerCase().includes(normalizedQuery))
    : unprofiled;

  const baseSelected = selectedId ? combatants.find((c) => c.id === selectedId) || null : null;
  const inspectedFighter = baseSelected ? getCombatantForMode(baseSelected, inspectMode) : null;
  const inspectedIdx = baseSelected ? filteredList.findIndex((c) => c.id === baseSelected.id) : -1;

  const handleSelectCharacter = (id: string) => {
    setSelectedId(id);
    setInspectMode(balanceMode);
    window.setTimeout(() => {
      inspectorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 30);
  };

  const handleStepInspected = (dir: -1 | 1) => {
    if (filteredList.length === 0) return;
    const cur = inspectedIdx >= 0 ? inspectedIdx : 0;
    const next = (cur + dir + filteredList.length) % filteredList.length;
    setSelectedId(filteredList[next].id);
  };

  return (
    <section id="roster" aria-labelledby="heading-roster" className="flex flex-col gap-6">
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-0.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#28664b] dark:text-[#36986d]">
              Character Directory · {balanceMode === 'balanced' ? 'Balanced Fight Stats' : 'Lore Canon Stats'}
            </span>
            <h2
              id="heading-roster"
              className="font-headline font-bold text-2xl sm:text-3xl text-[#131b18] dark:text-[#f2efe9]"
            >
              Complete Warvel Universe Roster ({combatants.length + unprofiled.length} Characters)
            </h2>
            <p className="text-xs text-[#64756f] dark:text-[#8ea098] pt-0.5">
              Tap any character card below to inspect their full stats, 4-move kit, and Ultimate cutscene.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search
                className="w-4 h-4 text-[#64756f] dark:text-[#8ea098] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search characters or powers…"
                aria-label="Search Warvel Universe roster"
                className="min-h-[42px] w-full pl-10 pr-3.5 py-2 rounded-lg bg-[#ffffff] dark:bg-[#16221e] border border-[#b2c1ba] dark:border-[#394d45] text-sm text-[#131b18] dark:text-[#f2efe9] placeholder:text-[#64756f] dark:placeholder:text-[#8ea098] focus:border-[#28664b]"
              />
            </div>

            <select
              aria-label="Sort combatants"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="min-h-[42px] px-3 py-2 rounded-lg bg-[#ffffff] dark:bg-[#16221e] border border-[#b2c1ba] dark:border-[#394d45] text-xs font-semibold text-[#131b18] dark:text-[#f2efe9] cursor-pointer"
            >
              <option value="name">Sort: A–Z Name</option>
              <option value="tier">Sort: Power Tier</option>
              <option value="maxHp">Sort: Max HP</option>
              <option value="offense">Sort: Offense</option>
              <option value="defense">Sort: Durability</option>
              <option value="tactics">Sort: Tactics / IQ</option>
              <option value="hax">Sort: Special / Hax</option>
              <option value="mobility">Sort: Mobility</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {CATEGORIES.map((cat) => {
            const art = FACTION_ARTWORK[cat];
            const active = filterCategory === cat;
            const count = combatants.filter((c) => c.category === cat).length;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onFilterChange(active ? 'all' : cat)}
                className={`relative h-24 rounded-xl overflow-hidden text-left border transition-all cursor-pointer ${
                  active
                    ? 'border-[#28664b] dark:border-[#36986d] ring-2 ring-[#28664b]/35'
                    : 'border-[#cfd9d4] dark:border-[#293832] hover:border-[#b2c1ba]'
                }`}
              >
                {!failedArt[cat] ? (
                  <img
                    src={art.src}
                    alt={art.alt}
                    referrerPolicy="no-referrer"
                    onError={() => setFailedArt((prev) => ({ ...prev, [cat]: true }))}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                ) : (
                  <div className="absolute inset-0 bg-[#1e2c27]" />
                )}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#0e1613]/92 via-[#0e1613]/55 to-[#0e1613]/20"
                />
                <div className="relative h-full p-3.5 flex flex-col justify-end">
                  <div className="text-[11px] font-mono-label text-[#dfa53a] tabular-nums">
                    {count} Profiled
                  </div>
                  <div className="font-headline font-bold text-sm text-[#f2efe9]">
                    {art.label}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#e3eae6] dark:bg-[#1e2c27] border border-[#cfd9d4] dark:border-[#293832]"
            role="group"
            aria-label="Filter active combatants by category"
          >
            {[{ id: 'all' as const, label: `All (${combatants.length})` }, ...CATEGORY_FILTERS].map(
              (f) => {
                const active = filterCategory === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onFilterChange(f.id)}
                    className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#ffffff] dark:bg-[#16221e] text-[#131b18] dark:text-[#f2efe9] shadow-sm'
                        : 'text-[#43534d] dark:text-[#c0cbc6] hover:text-[#131b18] dark:hover:text-white'
                    }`}
                  >
                    {f.label}
                  </button>
                );
              }
            )}
          </div>

          <button
            type="button"
            aria-pressed={onlyFavorites}
            onClick={() => setOnlyFavorites((v) => !v)}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              onlyFavorites
                ? 'border-[#dfca9e] bg-[#faf3e4] text-[#8c5e14] dark:border-[#dfa53a]/40 dark:bg-[#dfa53a]/15 dark:text-[#dfa53a]'
                : 'border-[#cfd9d4] dark:border-[#293832] bg-[#ffffff] dark:bg-[#16221e] text-[#43534d] dark:text-[#c0cbc6]'
            }`}
          >
            <Star
              className={`w-3.5 h-3.5 ${onlyFavorites ? 'fill-current' : ''}`}
              aria-hidden="true"
            />
            Pinned ({favorites.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#e3eae6] dark:bg-[#1e2c27] border border-[#cfd9d4] dark:border-[#293832]"
            role="group"
            aria-label="Filter combatants by combat role"
          >
            {ROLE_FILTERS.map((rf) => {
              const active = roleFilter === rf.id;
              return (
                <button
                  key={rf.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setRoleFilter(rf.id)}
                  className={`min-h-[32px] px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#ffffff] dark:bg-[#16221e] text-[#131b18] dark:text-[#f2efe9] shadow-sm'
                      : 'text-[#43534d] dark:text-[#c0cbc6] hover:text-[#131b18] dark:hover:text-white'
                  }`}
                >
                  {rf.label}
                </button>
              );
            })}
          </div>
          {roleFilter !== 'all' && (
            <span className="text-xs text-[#64756f] dark:text-[#8ea098]">
              {ROLE_META[roleFilter].subtitle} — {ROLE_META[roleFilter].summary}
            </span>
          )}
        </div>
      </div>

      {/* Inline Character Kit & Profile Inspector (Opened when tapping any card) */}
      <div ref={inspectorRef} className="scroll-mt-20">
        {inspectedFighter && (
          <motion.div
            key={`${inspectedFighter.id}-${inspectMode}`}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="board-card rounded-2xl overflow-hidden border-2 border-[#28664b] dark:border-[#36986d] flex flex-col"
          >
            <div className="h-1 w-full bg-[#28664b] dark:bg-[#36986d]" />
            <div className="p-5 sm:p-6 flex flex-col gap-5">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#cfd9d4] dark:border-[#293832]">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-13 h-13 rounded-xl bg-[#eef2f0] dark:bg-[#1e2c27] flex items-center justify-center shrink-0">
                    <FighterSigil
                      sigil={inspectedFighter.sigil}
                      color={isDark ? '#36986d' : '#28664b'}
                      size={28}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#64756f] dark:text-[#8ea098]">
                      <span className="font-mono-label font-semibold uppercase text-[#28664b] dark:text-[#36986d]">
                        {ROLE_META[inspectedFighter.role].label} · {ROLE_META[inspectedFighter.role].subtitle}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-label font-semibold tabular-nums text-[#131b18] dark:text-[#f2efe9]">
                        {inspectedFighter.maxHp} HP
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-label tabular-nums">Tier {inspectedFighter.tier}</span>
                      <span aria-hidden="true">·</span>
                      <span>{inspectedFighter.species}</span>
                    </div>
                    <h3 className="font-headline font-bold text-xl sm:text-2xl text-[#131b18] dark:text-[#f2efe9]">
                      {inspectedFighter.fullName}
                    </h3>
                    <p className="text-xs text-[#43534d] dark:text-[#c0cbc6]">
                      {inspectedFighter.title}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Inspect Lore Canon vs Balanced Fight Mode Switch */}
                  <div
                    className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#e3eae6] dark:bg-[#1e2c27] border border-[#cfd9d4] dark:border-[#293832]"
                    role="group"
                    aria-label="Inspect character ruleset version"
                  >
                    <button
                      type="button"
                      onClick={() => setInspectMode('lore')}
                      className={`min-h-[32px] px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                        inspectMode === 'lore'
                          ? 'bg-[#ffffff] dark:bg-[#16221e] text-[#131b18] dark:text-[#f2efe9] shadow-sm'
                          : 'text-[#43534d] dark:text-[#c0cbc6]'
                      }`}
                    >
                      Lore Canon Kit
                    </button>
                    <button
                      type="button"
                      onClick={() => setInspectMode('balanced')}
                      className={`min-h-[32px] px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                        inspectMode === 'balanced'
                          ? 'bg-[#ffffff] dark:bg-[#16221e] text-[#131b18] dark:text-[#f2efe9] shadow-sm'
                          : 'text-[#43534d] dark:text-[#c0cbc6]'
                      }`}
                    >
                      Balanced Fight Kit
                    </button>
                  </div>

                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleStepInspected(-1)}
                      aria-label="Previous character"
                      className="min-h-[36px] min-w-[36px] rounded-lg border border-[#cfd9d4] dark:border-[#293832] bg-[#eef2f0] dark:bg-[#1e2c27] text-[#131b18] dark:text-[#f2efe9] inline-flex items-center justify-center cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStepInspected(1)}
                      aria-label="Next character"
                      className="min-h-[36px] min-w-[36px] rounded-lg border border-[#cfd9d4] dark:border-[#293832] bg-[#eef2f0] dark:bg-[#1e2c27] text-[#131b18] dark:text-[#f2efe9] inline-flex items-center justify-center cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedId(null)}
                    aria-label="Close character kit inspector"
                    className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#cfd9d4] dark:border-[#293832] bg-[#eef2f0] dark:bg-[#1e2c27] text-xs font-semibold text-[#43534d] dark:text-[#c0cbc6] inline-flex items-center gap-1 cursor-pointer hover:text-[#131b18] dark:hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                    Close
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] gap-5 items-start">
                {/* Left Column: Stats + Role + Lore */}
                <div className="flex flex-col gap-4">
                  <div className="p-3.5 rounded-xl bg-[#eef2f0] dark:bg-[#1e2c27] border border-[#cfd9d4] dark:border-[#293832] text-xs text-[#43534d] dark:text-[#c0cbc6] leading-relaxed">
                    <strong className="font-semibold text-[#131b18] dark:text-[#f2efe9]">
                      {inspectMode === 'balanced' ? 'Balanced Fight Role:' : 'Canon Lore Role:'}
                    </strong>{' '}
                    {inspectedFighter.roleNote}
                  </div>

                  <div className="p-4 rounded-xl bg-[#eef2f0] dark:bg-[#1e2c27] border border-[#cfd9d4] dark:border-[#293832] flex flex-col gap-2.5">
                    <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#64756f] dark:text-[#8ea098]">
                      <span>{inspectMode === 'balanced' ? 'Balanced Stats' : 'Canon Stats'}</span>
                      <span className="font-mono-label tabular-nums">
                        Total{' '}
                        {inspectedFighter.stats.offense +
                          inspectedFighter.stats.defense +
                          inspectedFighter.stats.tactics +
                          inspectedFighter.stats.hax +
                          inspectedFighter.stats.mobility}
                      </span>
                    </div>
                    {STAT_ROWS.map((row) => {
                      const val = inspectedFighter.stats[row.key];
                      return (
                        <div key={row.key} className="flex flex-col gap-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-[#43534d] dark:text-[#c0cbc6]">{row.label}</span>
                            <span className="font-mono-label font-semibold text-[#131b18] dark:text-[#f2efe9] tabular-nums">
                              {val}
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-[#ffffff] dark:bg-[#16221e] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#28664b] dark:bg-[#36986d] transition-all duration-300"
                              style={{ width: `${val}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#eef2f0] dark:bg-[#1e2c27] border border-[#cfd9d4] dark:border-[#293832] flex flex-col gap-2 text-xs text-[#43534d] dark:text-[#c0cbc6] leading-relaxed">
                    <div>
                      <strong className="font-semibold text-[#131b18] dark:text-[#f2efe9]">
                        {inspectMode === 'balanced' ? 'Balance Notes:' : 'Exploit / Weakness:'}
                      </strong>{' '}
                      {inspectedFighter.weakness}
                    </div>
                    <div>
                      <strong className="font-semibold text-[#131b18] dark:text-[#f2efe9]">
                        Lore Background:
                      </strong>{' '}
                      {inspectedFighter.loreNote}
                    </div>
                  </div>
                </div>

                {/* Right Column: Full 4-Slot Kit + Cutscene + Actions */}
                <div className="flex flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64756f] dark:text-[#8ea098]">
                    <span className="font-semibold uppercase tracking-wider">
                      4-Move {inspectMode === 'balanced' ? 'Balanced Fight' : 'Lore Canon'} Kit
                    </span>
                    <span className="font-mono-label tabular-nums">
                      Charged every {inspectedFighter.chargedEvery} basic hits · Ultimate at 100 charge
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {inspectedFighter.kit.map((skill) => {
                      const slotTone =
                        skill.slot === 'ultimate'
                          ? 'text-[#a42c2d] dark:text-[#f28585]'
                          : skill.slot === 'passive'
                            ? 'text-[#8c5e14] dark:text-[#dfa53a]'
                            : skill.slot === 'charged'
                              ? 'text-[#1e5274] dark:text-[#5398db]'
                              : 'text-[#28664b] dark:text-[#36986d]';
                      const slotLabel =
                        skill.slot === 'ultimate'
                          ? 'ULTIMATE · 100 CHARGE'
                          : skill.slot === 'charged'
                            ? `CHARGED · ${inspectedFighter.chargedEvery} HITS`
                            : skill.slot === 'passive'
                              ? 'PASSIVE'
                              : 'BASIC ATTACK';

                      return (
                        <div
                          key={skill.id}
                          className="p-4 rounded-xl bg-[#eef2f0] dark:bg-[#1e2c27] border border-[#cfd9d4] dark:border-[#293832] flex flex-col gap-1.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-sm font-bold text-[#131b18] dark:text-[#f2efe9] leading-snug">
                              {skill.name}
                            </span>
                            <span className={`font-mono-label text-[10px] font-bold uppercase shrink-0 ${slotTone}`}>
                              {slotLabel}
                            </span>
                          </div>
                          <div className="text-[11px] font-medium text-[#64756f] dark:text-[#8ea098]">
                            {skill.triggerRequirement}
                            {skill.ultGain > 0 ? ` · +${skill.ultGain}% Ult` : ''}
                            {skill.slot !== 'passive' ? ` · ${skill.powerRatio}x Ratio` : ''}
                          </div>
                          <p className="text-xs text-[#43534d] dark:text-[#c0cbc6] leading-relaxed">
                            {skill.summary}
                          </p>
                          {skill.cutsceneLine && (
                            <div className="mt-1 pt-1.5 border-t border-[#cfd9d4] dark:border-[#293832] text-[11px] italic text-[#7a1e1f] dark:text-[#f28585] inline-flex items-start gap-1.5">
                              <Sparkles className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                              <span>Cutscene: &ldquo;{skill.cutsceneLine}&rdquo;</span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#eef2f0] dark:bg-[#1e2c27] border border-[#cfd9d4] dark:border-[#293832] flex flex-col gap-1.5">
                    <div className="text-xs font-semibold text-[#131b18] dark:text-[#f2efe9]">
                      Kit Breakdown
                    </div>
                    <ul className="flex flex-col gap-1 text-xs text-[#43534d] dark:text-[#c0cbc6] list-disc pl-4">
                      {inspectedFighter.abilities.map((ab) => (
                        <li key={ab}>{ab}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      disabled={bannedIds.includes(inspectedFighter.id)}
                      onClick={() => onAssignCorner('A', inspectedFighter.id)}
                      className="min-h-[40px] px-4 py-2 rounded-lg border border-[#7a1e1f] bg-[#a42c2d] text-white dark:bg-[#e05656] dark:border-[#e05656] dark:text-[#0e1613] text-xs font-semibold cursor-pointer disabled:opacity-40"
                    >
                      Send to Corner A
                    </button>
                    <button
                      type="button"
                      disabled={bannedIds.includes(inspectedFighter.id)}
                      onClick={() => onAssignCorner('B', inspectedFighter.id)}
                      className="min-h-[40px] px-4 py-2 rounded-lg border border-[#143952] bg-[#1e5274] text-white dark:bg-[#5398db] dark:border-[#5398db] dark:text-[#0e1613] text-xs font-semibold cursor-pointer disabled:opacity-40"
                    >
                      Send to Corner B
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleBan(inspectedFighter.id)}
                      className="min-h-[40px] px-3.5 py-2 rounded-lg border border-[#cfd9d4] dark:border-[#293832] bg-[#eef2f0] dark:bg-[#1e2c27] text-xs font-semibold text-[#a42c2d] dark:text-[#e05656] cursor-pointer"
                    >
                      {bannedIds.includes(inspectedFighter.id) ? 'Unban Character' : 'Ban Character'}
                    </button>
                    {onTestDummy && (
                      <button
                        type="button"
                        onClick={() => onTestDummy(inspectedFighter.id)}
                        className="min-h-[40px] px-4 py-2 rounded-lg border border-[#1b4b36] bg-[#28664b] text-white dark:bg-[#36986d] dark:border-[#36986d] dark:text-[#0e1613] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Target className="w-3.5 h-3.5" aria-hidden="true" />
                        Test vs Dummy
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </div>

      {filteredList.length === 0 ? (
        <div className="board-card rounded-2xl p-8 border border-[#cfd9d4] dark:border-[#293832] text-center">
          <p className="text-sm text-[#43534d] dark:text-[#c0cbc6]">
            No profiled combatants match your current filters.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredList.map((c) => {
            const isCornerA = c.id === fighterAId;
            const isCornerB = c.id === fighterBId;
            const isFav = favorites.includes(c.id);
            const isBanned = bannedIds.includes(c.id);
            const isSelected = selectedId === c.id;

            return (
              <motion.article
                key={c.id}
                whileHover={{ y: -2 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                onClick={() => handleSelectCharacter(c.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSelectCharacter(c.id);
                  }
                }}
                aria-expanded={isSelected}
                aria-label={`Inspect ${c.name} stats and abilities`}
                className={`board-card rounded-2xl p-5 border flex flex-col justify-between gap-4 transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-[#28664b] dark:border-[#36986d] ring-2 ring-[#28664b]/35 dark:ring-[#36986d]/35'
                    : isBanned
                      ? 'border-[#a42c2d]/55 dark:border-[#e05656]/45 opacity-80'
                      : isCornerA
                        ? 'border-[#a42c2d] dark:border-[#e05656]'
                        : isCornerB
                          ? 'border-[#1e5274] dark:border-[#5398db]'
                          : 'border-[#cfd9d4] dark:border-[#293832] hover:border-[#28664b]/60 dark:hover:border-[#36986d]/60'
                }`}
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-3.5 pb-3 border-b border-[#cfd9d4] dark:border-[#293832]">
                    <div
                      className={`w-11 h-11 shrink-0 rounded-xl flex items-center justify-center ${
                        isBanned
                          ? 'bg-[#fbf0f0] dark:bg-[#e05656]/15'
                          : isCornerA
                            ? 'bg-[#fbf0f0] dark:bg-[#e05656]/15'
                            : isCornerB
                              ? 'bg-[#eef4f9] dark:bg-[#5398db]/15'
                              : 'bg-[#eef2f0] dark:bg-[#1e2c27]'
                      }`}
                    >
                      <FighterSigil
                        sigil={c.sigil}
                        color={
                          isBanned
                            ? isDark
                              ? '#e05656'
                              : '#a42c2d'
                            : isCornerA
                              ? isDark
                                ? '#e05656'
                                : '#a42c2d'
                              : isCornerB
                                ? isDark
                                  ? '#5398db'
                                  : '#1e5274'
                                : isDark
                                  ? '#36986d'
                                  : '#28664b'
                        }
                        size={24}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3
                          className={`font-headline font-bold text-base text-[#131b18] dark:text-[#f2efe9] truncate ${
                            isBanned ? 'line-through' : ''
                          }`}
                        >
                          {c.name}
                        </h3>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono-label text-[11px] font-semibold text-[#64756f] dark:text-[#8ea098] tabular-nums">
                            T{c.tier}
                          </span>
                          <button
                            type="button"
                            aria-pressed={isFav}
                            aria-label={`Pin ${c.name}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleFavorite(c.id);
                            }}
                            className="p-1 rounded-md hover:bg-[#eef2f0] dark:hover:bg-[#1e2c27] cursor-pointer"
                          >
                            <Star
                              className={`w-3.5 h-3.5 ${
                                isFav
                                  ? 'fill-[#8c5e14] text-[#8c5e14] dark:fill-[#dfa53a] dark:text-[#dfa53a]'
                                  : 'text-[#64756f] dark:text-[#8ea098]'
                              }`}
                              aria-hidden="true"
                            />
                          </button>
                        </div>
                      </div>
                      <div className="text-xs text-[#43534d] dark:text-[#c0cbc6] truncate">
                        {isBanned ? 'Banned from Active Roster' : c.title}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="font-mono-label font-semibold uppercase text-[#43534d] dark:text-[#c0cbc6]">
                      {ROLE_META[c.role].label} · {ROLE_META[c.role].subtitle}
                    </span>
                    <span className="font-mono-label font-semibold text-[#1b4b36] dark:text-[#56b88e] tabular-nums">
                      {c.maxHp} HP
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#64756f] dark:text-[#8ea098]">
                    {c.tags.map((t, idx) => (
                      <span key={t} className="inline-flex items-center gap-1.5">
                        {idx > 0 && (
                          <span aria-hidden="true" className="text-[#b2c1ba] dark:text-[#394d45]">·</span>
                        )}
                        <span>{t}</span>
                      </span>
                    ))}
                  </div>

                  <div className="flex flex-col gap-1.5">
                    {c.kit.map((skill) => {
                      const badge =
                        skill.slot === 'ultimate'
                          ? 'text-[#7a1e1f] dark:text-[#f28585]'
                          : skill.slot === 'passive'
                            ? 'text-[#8c5e14] dark:text-[#dfa53a]'
                            : skill.slot === 'charged'
                              ? 'text-[#1e5274] dark:text-[#5398db]'
                              : 'text-[#28664b] dark:text-[#36986d]';
                      const slotLabel =
                        skill.slot === 'ultimate'
                          ? 'ULT'
                          : skill.slot === 'charged'
                            ? 'CHARGED'
                            : skill.slot === 'passive'
                              ? 'PASSIVE'
                              : 'ATTACK';
                      return (
                        <div
                          key={skill.id}
                          className="flex items-baseline gap-2 text-xs leading-snug"
                        >
                          <span
                            className={`font-mono-label text-[10px] font-semibold uppercase w-16 shrink-0 ${badge}`}
                          >
                            {slotLabel}
                          </span>
                          <span className="text-[#131b18] dark:text-[#f2efe9] font-medium truncate">
                            {skill.name}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col gap-2 pt-3 border-t border-[#cfd9d4] dark:border-[#293832]">
                  <div className="text-[11px] font-medium text-[#28664b] dark:text-[#36986d]">
                    {isSelected ? 'Inspecting kit above' : 'Tap card to inspect full kit & stats'}
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      disabled={isBanned}
                      onClick={(e) => {
                        e.stopPropagation();
                        onAssignCorner('A', c.id);
                      }}
                      className={`min-h-[38px] px-2 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                        isCornerA && !isBanned
                          ? 'border-[#7a1e1f] bg-[#a42c2d] text-white dark:bg-[#e05656] dark:text-[#0e1613]'
                          : 'border-[#e3bcbc] dark:border-[#e05656]/35 bg-[#fbf0f0] dark:bg-[#e05656]/10 text-[#7a1e1f] dark:text-[#f28585]'
                      }`}
                    >
                      {isCornerA && !isBanned ? 'Active A' : 'Set A'}
                    </button>
                    <button
                      type="button"
                      disabled={isBanned}
                      onClick={(e) => {
                        e.stopPropagation();
                        onAssignCorner('B', c.id);
                      }}
                      className={`min-h-[38px] px-2 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                        isCornerB && !isBanned
                          ? 'border-[#143952] bg-[#1e5274] text-white dark:bg-[#5398db] dark:text-[#0e1613]'
                          : 'border-[#b6cde0] dark:border-[#5398db]/35 bg-[#eef4f9] dark:bg-[#5398db]/10 text-[#143952] dark:text-[#85bbf0]'
                      }`}
                    >
                      {isCornerB && !isBanned ? 'Active B' : 'Set B'}
                    </button>
                    <button
                      type="button"
                      aria-pressed={isBanned}
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleBan(c.id);
                      }}
                      className={`min-h-[38px] px-2 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap inline-flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                        isBanned
                          ? 'border-[#1b4b36] bg-[#28664b] text-white dark:bg-[#36986d] dark:text-[#0e1613]'
                          : 'border-[#cfd9d4] dark:border-[#293832] bg-[#eef2f0] dark:bg-[#1e2c27] text-[#a42c2d] dark:text-[#e05656]'
                      }`}
                    >
                      {isBanned ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          Unban
                        </>
                      ) : (
                        <>
                          <Ban className="w-3.5 h-3.5" aria-hidden="true" />
                          Ban
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}

      <div className="board-card rounded-2xl p-6 border border-[#cfd9d4] dark:border-[#293832]">
        <div className="flex flex-col gap-0.5 mb-2">
          <span className="text-xs font-medium text-[#64756f] dark:text-[#8ea098]">
            Archived Characters (10 Visual-Only Records)
          </span>
          <h3 className="font-headline font-bold text-lg text-[#131b18] dark:text-[#f2efe9]">
            Characters Awaiting Lore Profiles
          </h3>
        </div>
        <p className="text-sm text-[#43534d] dark:text-[#c0cbc6] mb-5 max-w-[70ch]">
          These ten Warvel Universe characters appear in the visual roster archive without
          accompanying written power profiles. To keep every fight simulation strictly faithful to
          canon lore, they are cataloged here rather than assigned invented abilities on the
          wheels.
        </p>

        {filteredUnprofiled.length === 0 ? (
          <p className="text-sm text-[#43534d] dark:text-[#c0cbc6]">
            No archived visual dossiers match your search.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 border border-[#cfd9d4] dark:border-[#293832] gap-px bg-[#cfd9d4] dark:bg-[#293832] rounded-xl overflow-hidden">
            {filteredUnprofiled.map((u) => (
              <div key={u.name} className="p-4 bg-[#ffffff] dark:bg-[#16221e] flex flex-col gap-1">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[#8c5e14] dark:text-[#dfa53a]">
                  {u.status}
                </div>
                <div className="font-headline font-bold text-base text-[#131b18] dark:text-[#f2efe9]">
                  {u.name}
                </div>
                <p className="text-xs text-[#43534d] dark:text-[#c0cbc6] leading-relaxed">
                  {u.note}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
