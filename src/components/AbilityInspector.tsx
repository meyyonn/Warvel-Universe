import { useMemo, useState } from 'react';
import { BookOpen, Search, Sparkles, Swords, X, Zap } from 'lucide-react';
import { COMBATANTS, ROLE_META } from '../data/warvelData';
import type { Combatant, CombatRole, KitSlotType } from '../types/warvel';
import { FighterSigil } from './FighterSigil';

interface AbilityInspectorProps {
  initialFighterId: string;
  bannedIds: string[];
  isDark: boolean;
  onClose: () => void;
  onAssignCorner: (side: 'A' | 'B', fighterId: string) => void;
}

const ROLE_FILTERS: Array<{ id: 'all' | CombatRole; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'freedom', label: 'Freedom' },
  { id: 'tank', label: 'Tank' },
  { id: 'fighter', label: 'Fighter' },
  { id: 'ranged', label: 'Ranged' },
  { id: 'dealer', label: 'Dealer' },
  { id: 'infiltrator', label: 'Infiltrator' },
];

const STAT_ROWS: Array<{ key: keyof Combatant['stats']; label: string }> = [
  { key: 'offense', label: 'Offense' },
  { key: 'defense', label: 'Durability' },
  { key: 'tactics', label: 'Tactics & IQ' },
  { key: 'hax', label: 'Special / Hax' },
  { key: 'mobility', label: 'Mobility' },
];

function getSlotMeta(slot: KitSlotType, chargedEvery: number) {
  switch (slot) {
    case 'passive':
      return {
        label: 'PASSIVE',
        accent: 'text-[#8c5e14] dark:text-[#dfa53a]',
        border: 'border-[#dfca9e] dark:border-[#dfa53a]/35',
        topBar: 'bg-[#8c5e14] dark:bg-[#dfa53a]',
        cadence: 'Always Active',
      };
    case 'attack':
      return {
        label: 'BASIC ATTACK',
        accent: 'text-[#28664b] dark:text-[#36986d]',
        border: 'border-[#b9d6c8] dark:border-[#36986d]/35',
        topBar: 'bg-[#28664b] dark:bg-[#36986d]',
        cadence: 'Core Strike',
      };
    case 'charged':
      return {
        label: `CHARGED ATTACK · EVERY ${chargedEvery} HITS`,
        accent: 'text-[#1e5274] dark:text-[#5398db]',
        border: 'border-[#b6cde0] dark:border-[#5398db]/35',
        topBar: 'bg-[#1e5274] dark:bg-[#5398db]',
        cadence: `After ${chargedEvery} consecutive attacks`,
      };
    case 'ultimate':
      return {
        label: 'ULTIMATE · 100 CHARGE',
        accent: 'text-[#a42c2d] dark:text-[#e05656]',
        border: 'border-[#e3bcbc] dark:border-[#e05656]/40',
        topBar: 'bg-[#a42c2d] dark:bg-[#e05656]',
        cadence: 'Full 100% Ultimate Charge + Cutscene',
      };
  }
}

export function AbilityInspector({
  initialFighterId,
  bannedIds,
  isDark,
  onClose,
  onAssignCorner,
}: AbilityInspectorProps) {
  const [selectedId, setSelectedId] = useState<string>(
    COMBATANTS.some((c) => c.id === initialFighterId) ? initialFighterId : COMBATANTS[0].id
  );
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | CombatRole>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return COMBATANTS.filter((c) => {
      if (roleFilter !== 'all' && c.role !== roleFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.kit.some((k) => k.name.toLowerCase().includes(q) || k.summary.toLowerCase().includes(q))
      );
    });
  }, [query, roleFilter]);

  const fighter = useMemo(
    () => COMBATANTS.find((c) => c.id === selectedId) || COMBATANTS[0],
    [selectedId]
  );

  const isBanned = bannedIds.includes(fighter.id);
  const accentHex = isDark ? '#36986d' : '#28664b';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ability-codex-title"
      className="fixed inset-0 z-50 bg-[#0e1613]/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
    >
      <div className="board-card w-full max-w-[1120px] max-h-[90vh] rounded-2xl border border-[#cfd9d4] dark:border-[#293832] overflow-hidden flex flex-col shadow-2xl">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-[#cfd9d4] dark:border-[#293832] flex items-center justify-between gap-4 bg-[#eef2f0] dark:bg-[#16221e]">
          <div className="flex items-center gap-2.5 min-w-0">
            <BookOpen className="w-5 h-5 text-[#28664b] dark:text-[#36986d] shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#28664b] dark:text-[#36986d]">
                Ability &amp; Ultimate Codex
              </div>
              <h2
                id="ability-codex-title"
                className="font-headline font-bold text-lg text-[#131b18] dark:text-[#f2efe9] truncate"
              >
                Canon Combat Kits, Charged Attacks &amp; Ultimate Cutscenes
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Ability Codex"
            className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#cfd9d4] dark:border-[#293832] bg-[#ffffff] dark:bg-[#1e2c27] text-xs font-semibold text-[#131b18] dark:text-[#f2efe9] inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#e3eae6] dark:hover:bg-[#253630]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
            Close
          </button>
        </div>

        {/* Body Split */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-[290px_minmax(0,1fr)] overflow-hidden">
          {/* Left Fighter List */}
          <aside className="border-b md:border-b-0 md:border-r border-[#cfd9d4] dark:border-[#293832] bg-[#f7faf8] dark:bg-[#121c18] p-3.5 flex flex-col gap-3 min-h-0">
            <div className="relative">
              <Search
                className="w-3.5 h-3.5 text-[#64756f] dark:text-[#8ea098] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search fighter or ability…"
                aria-label="Filter ability codex"
                className="min-h-[36px] w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#ffffff] dark:bg-[#16221e] border border-[#b2c1ba] dark:border-[#394d45] text-xs text-[#131b18] dark:text-[#f2efe9]"
              />
            </div>

            <div className="flex flex-wrap gap-1" role="group" aria-label="Filter by role">
              {ROLE_FILTERS.map((rf) => {
                const active = roleFilter === rf.id;
                return (
                  <button
                    key={rf.id}
                    type="button"
                    onClick={() => setRoleFilter(rf.id)}
                    className={`px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#28664b] text-white dark:bg-[#36986d] dark:text-[#0e1613]'
                        : 'bg-[#e3eae6] dark:bg-[#1e2c27] text-[#43534d] dark:text-[#c0cbc6]'
                    }`}
                  >
                    {rf.label}
                  </button>
                );
              })}
            </div>

            <div className="flex md:flex-col gap-1.5 overflow-x-auto md:overflow-y-auto md:flex-1 pr-0.5">
              {filtered.map((c) => {
                const active = c.id === fighter.id;
                const banned = bannedIds.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedId(c.id)}
                    className={`shrink-0 md:w-full px-3 py-2 rounded-xl border text-left flex items-center gap-2.5 cursor-pointer transition-colors ${
                      active
                        ? 'border-[#28664b] dark:border-[#36986d] bg-[#ffffff] dark:bg-[#1e2c27] shadow-sm'
                        : 'border-transparent hover:bg-[#eef2f0] dark:hover:bg-[#16221e]'
                    }`}
                  >
                    <FighterSigil
                      sigil={c.sigil}
                      color={active ? accentHex : isDark ? '#8ea098' : '#64756f'}
                      size={18}
                    />
                    <div className="min-w-0 flex-1">
                      <div
                        className={`text-xs font-bold text-[#131b18] dark:text-[#f2efe9] truncate ${
                          banned ? 'line-through opacity-60' : ''
                        }`}
                      >
                        {c.name}
                      </div>
                      <div className="text-[10px] font-mono-label text-[#64756f] dark:text-[#8ea098] truncate">
                        {ROLE_META[c.role].label} · {c.maxHp} HP
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Right Ability Breakdown */}
          <div className="p-5 sm:p-6 overflow-y-auto flex flex-col gap-5 bg-[#ffffff] dark:bg-[#0e1613]">
            {/* Hero Identity */}
            <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#cfd9d4] dark:border-[#293832]">
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-14 h-14 rounded-2xl bg-[#ecf4f0] dark:bg-[#1e2c27] border border-[#cfd9d4] dark:border-[#293832] flex items-center justify-center shrink-0">
                  <FighterSigil sigil={fighter.sigil} color={accentHex} size={30} />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#64756f] dark:text-[#8ea098]">
                    <span className="font-mono-label font-semibold uppercase text-[#28664b] dark:text-[#36986d]">
                      {ROLE_META[fighter.role].label}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{ROLE_META[fighter.role].subtitle}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-label font-semibold text-[#131b18] dark:text-[#f2efe9] tabular-nums">
                      Tier {fighter.tier}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-label font-semibold text-[#28664b] dark:text-[#56b88e] tabular-nums">
                      {fighter.maxHp} Max HP
                    </span>
                  </div>
                  <h3 className="font-headline font-bold text-2xl text-[#131b18] dark:text-[#f2efe9] truncate">
                    {fighter.fullName}
                  </h3>
                  <p className="text-xs text-[#43534d] dark:text-[#c0cbc6]">
                    {fighter.title} · Charged Attack triggers after{' '}
                    <strong className="font-semibold text-[#131b18] dark:text-[#f2efe9]">
                      {fighter.chargedEvery} consecutive basic attacks
                    </strong>{' '}
                    · Ultimate activates at{' '}
                    <strong className="font-semibold text-[#131b18] dark:text-[#f2efe9]">
                      {fighter.ultMaxCharge} Charge
                    </strong>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={isBanned}
                  onClick={() => {
                    onAssignCorner('A', fighter.id);
                    onClose();
                  }}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#e3bcbc] dark:border-[#e05656]/40 bg-[#fbf0f0] dark:bg-[#e05656]/15 text-xs font-semibold text-[#7a1e1f] dark:text-[#f28585] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                >
                  <Swords className="w-3.5 h-3.5" aria-hidden="true" />
                  Stage A
                </button>
                <button
                  type="button"
                  disabled={isBanned}
                  onClick={() => {
                    onAssignCorner('B', fighter.id);
                    onClose();
                  }}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#b6cde0] dark:border-[#5398db]/40 bg-[#eef4f9] dark:bg-[#5398db]/15 text-xs font-semibold text-[#143952] dark:text-[#85bbf0] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                >
                  <Swords className="w-3.5 h-3.5" aria-hidden="true" />
                  Stage B
                </button>
              </div>
            </div>

            {/* Compact 5-Axis Stats + Role Logic */}
            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] gap-4 items-stretch">
              <div className="p-4 rounded-xl bg-[#f7faf8] dark:bg-[#16221e] border border-[#cfd9d4] dark:border-[#293832] flex flex-col justify-between gap-2.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#64756f] dark:text-[#8ea098]">
                  Calibrated Combat Stats
                </div>
                {STAT_ROWS.map((r) => (
                  <div key={r.key} className="flex items-center gap-3 text-xs">
                    <span className="w-24 text-[#43534d] dark:text-[#c0cbc6] shrink-0">{r.label}</span>
                    <div className="flex-1 h-2 rounded-full bg-[#e3eae6] dark:bg-[#253630] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#28664b] dark:bg-[#36986d]"
                        style={{ width: `${fighter.stats[r.key]}%` }}
                      />
                    </div>
                    <span className="w-7 text-right font-mono-label font-semibold text-[#131b18] dark:text-[#f2efe9] tabular-nums">
                      {fighter.stats[r.key]}
                    </span>
                  </div>
                ))}
              </div>

              <div className="p-4 rounded-xl bg-[#f7faf8] dark:bg-[#16221e] border border-[#cfd9d4] dark:border-[#293832] flex flex-col justify-between gap-2 text-xs text-[#43534d] dark:text-[#c0cbc6] leading-relaxed">
                <div>
                  <div className="font-semibold text-[#131b18] dark:text-[#f2efe9] mb-1">
                    Role Architecture ({ROLE_META[fighter.role].label})
                  </div>
                  <p>{fighter.roleNote}</p>
                </div>
                <div className="pt-2 border-t border-[#cfd9d4] dark:border-[#293832]">
                  <strong className="font-semibold text-[#131b18] dark:text-[#f2efe9]">
                    Canon Limit / Weakness:
                  </strong>{' '}
                  {fighter.weakness}
                </div>
              </div>
            </div>

            {/* 4-Slot Workable Combat Kit */}
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#64756f] dark:text-[#8ea098]">
                  Full 4-Slot Workable Kit
                </span>
                <span className="text-xs text-[#43534d] dark:text-[#c0cbc6]">
                  Basic Attacks build Charged Stacks &amp; Ultimate Charge toward 100%
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {fighter.kit.map((skill) => {
                  const meta = getSlotMeta(skill.slot, fighter.chargedEvery);
                  return (
                    <div
                      key={skill.id}
                      className={`rounded-xl border ${meta.border} bg-[#f7faf8] dark:bg-[#16221e] overflow-hidden flex flex-col`}
                    >
                      <div className={`h-1 w-full ${meta.topBar}`} />
                      <div className="p-4 flex flex-col gap-2 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className={`font-mono-label text-[10px] font-bold uppercase tracking-wider ${meta.accent}`}>
                            {meta.label}
                          </span>
                          <span className="font-mono-label text-[11px] font-semibold text-[#64756f] dark:text-[#8ea098] tabular-nums">
                            {skill.slot === 'ultimate'
                              ? `Cost: 100% · x${skill.powerRatio}`
                              : skill.ultGain > 0
                                ? `+${skill.ultGain}% Ult · x${skill.powerRatio}`
                                : 'Trait'}
                          </span>
                        </div>

                        <h4 className="font-headline font-bold text-base text-[#131b18] dark:text-[#f2efe9]">
                          {skill.name}
                        </h4>

                        <div className="text-[11px] font-medium text-[#64756f] dark:text-[#8ea098] inline-flex items-center gap-1.5">
                          {skill.slot === 'ultimate' ? (
                            <Sparkles className="w-3.5 h-3.5 text-[#a42c2d] dark:text-[#e05656] shrink-0" aria-hidden="true" />
                          ) : (
                            <Zap className="w-3.5 h-3.5 text-[#28664b] dark:text-[#36986d] shrink-0" aria-hidden="true" />
                          )}
                          <span>{skill.triggerRequirement || meta.cadence}</span>
                        </div>

                        <p className="text-xs text-[#43534d] dark:text-[#c0cbc6] leading-relaxed">
                          {skill.summary}
                        </p>

                        {skill.cutsceneLine && (
                          <div className="mt-auto pt-2.5 border-t border-[#cfd9d4] dark:border-[#293832] text-xs italic text-[#7a1e1f] dark:text-[#f28585]">
                            Cutscene: &ldquo;{skill.cutsceneLine}&rdquo;
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="text-xs text-[#64756f] dark:text-[#8ea098] pt-1">
              <strong className="font-semibold text-[#131b18] dark:text-[#f2efe9]">Lore Archive:</strong>{' '}
              {fighter.loreNote}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
