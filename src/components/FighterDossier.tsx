import { BookOpen, Star } from 'lucide-react';
import { ROLE_META } from '../data/warvelData';
import type { BattleMutators, Combatant, CombatStance } from '../types/warvel';
import { applyStanceAndMutators, DEFAULT_MUTATORS, STANCE_CONFIGS } from '../engine/matchupEngine';
import { FighterSigil } from './FighterSigil';

interface FighterDossierProps {
  side: 'A' | 'B';
  fighter: Combatant;
  stance: CombatStance;
  mutators?: BattleMutators;
  isFavorite: boolean;
  isDark: boolean;
  onToggleFavorite: (id: string) => void;
  onInspectFighter: (id: string) => void;
}

const STAT_ROWS: Array<{ key: keyof Combatant['stats']; label: string }> = [
  { key: 'offense', label: 'Offense' },
  { key: 'defense', label: 'Durability' },
  { key: 'tactics', label: 'Tactics & IQ' },
  { key: 'hax', label: 'Special / Hax' },
  { key: 'mobility', label: 'Mobility' },
];

export function FighterDossier({
  side,
  fighter,
  stance,
  mutators = DEFAULT_MUTATORS,
  isFavorite,
  isDark,
  onToggleFavorite,
  onInspectFighter,
}: FighterDossierProps) {
  const effective = applyStanceAndMutators(fighter, stance, mutators);
  const isSideA = side === 'A';
  const accentHex = isSideA
    ? isDark
      ? '#e05656'
      : '#a42c2d'
    : isDark
      ? '#5398db'
      : '#1e5274';

  return (
    <article className="board-card rounded-2xl overflow-hidden border border-[#cfd9d4] dark:border-[#293832] flex flex-col justify-between">
      <div
        className={`h-1 w-full ${
          isSideA ? 'bg-[#a42c2d] dark:bg-[#e05656]' : 'bg-[#1e5274] dark:bg-[#5398db]'
        }`}
      />
      <div className="p-6 flex flex-col gap-5">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#cfd9d4] dark:border-[#293832]">
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                isSideA ? 'bg-[#fbf0f0] dark:bg-[#e05656]/15' : 'bg-[#eef4f9] dark:bg-[#5398db]/15'
              }`}
            >
              <FighterSigil sigil={fighter.sigil} color={accentHex} size={26} />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#64756f] dark:text-[#8ea098]">
                <span className="font-semibold" style={{ color: accentHex }}>
                  Corner {side}
                </span>
                <span aria-hidden="true">·</span>
                <span>{fighter.species}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-label tabular-nums">Tier {fighter.tier}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-label font-semibold uppercase text-[#131b18] dark:text-[#f2efe9]">
                  {ROLE_META[fighter.role].label}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-label font-semibold text-[#1b4b36] dark:text-[#56b88e] tabular-nums">
                  {fighter.maxHp} HP
                </span>
              </div>
              <h3 className="font-headline font-bold text-xl text-[#131b18] dark:text-[#f2efe9] truncate">
                {fighter.fullName}
              </h3>
              <p className="text-xs text-[#43534d] dark:text-[#c0cbc6] truncate">
                {fighter.title} · Stance: {STANCE_CONFIGS[stance].label}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onInspectFighter(fighter.id)}
              title={`Open ${fighter.name} in Ability Codex`}
              className="min-h-[34px] px-2.5 py-1.5 rounded-lg border border-[#cfd9d4] dark:border-[#293832] bg-[#eef2f0] dark:bg-[#1e2c27] text-xs font-semibold text-[#28664b] dark:text-[#36986d] inline-flex items-center gap-1 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              Kit
            </button>

            <button
              type="button"
              aria-pressed={isFavorite}
              aria-label={`Pin ${fighter.name}`}
              onClick={() => onToggleFavorite(fighter.id)}
              className="p-2 rounded-lg border border-[#cfd9d4] dark:border-[#293832] hover:bg-[#eef2f0] dark:hover:bg-[#1e2c27] cursor-pointer shrink-0"
            >
              <Star
                className={`w-4 h-4 ${
                  isFavorite
                    ? 'fill-[#8c5e14] text-[#8c5e14] dark:fill-[#dfa53a] dark:text-[#dfa53a]'
                    : 'text-[#64756f] dark:text-[#8ea098]'
                }`}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-[#eef2f0] dark:bg-[#1e2c27] border border-[#cfd9d4] dark:border-[#293832] text-xs text-[#43534d] dark:text-[#c0cbc6] leading-relaxed">
          <strong className="font-semibold text-[#131b18] dark:text-[#f2efe9]">
            {ROLE_META[fighter.role].label} Role ({ROLE_META[fighter.role].subtitle}):
          </strong>{' '}
          {fighter.roleNote}
        </div>

        {/* Stat Bars */}
        <div className="flex flex-col gap-2.5">
          {STAT_ROWS.map((row) => {
            const val = effective.stats[row.key];
            const delta = val - fighter.stats[row.key];
            return (
              <div key={row.key} className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#43534d] dark:text-[#c0cbc6]">{row.label}</span>
                  <span className="font-mono-label font-semibold text-[#131b18] dark:text-[#f2efe9] tabular-nums">
                    {val}
                    {delta !== 0 && (
                      <span
                        className={`ml-1 ${
                          delta > 0
                            ? 'text-[#28664b] dark:text-[#36986d]'
                            : 'text-[#a42c2d] dark:text-[#e05656]'
                        }`}
                      >
                        ({delta > 0 ? `+${delta}` : delta})
                      </span>
                    )}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#e3eae6] dark:bg-[#1e2c27] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${val}%`, backgroundColor: accentHex }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Canon Combat Kit */}
        <div className="flex flex-col gap-2.5 pt-3 border-t border-[#cfd9d4] dark:border-[#293832]">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#64756f] dark:text-[#8ea098]">
            Canon Combat Kit
          </div>
          <div className="flex flex-col gap-2">
            {fighter.kit.map((skill) => {
              const slotTone =
                skill.slot === 'ultimate'
                  ? 'text-[#a42c2d] dark:text-[#e05656]'
                  : skill.slot === 'passive'
                    ? 'text-[#8c5e14] dark:text-[#dfa53a]'
                    : skill.slot === 'charged'
                      ? 'text-[#1e5274] dark:text-[#5398db]'
                      : 'text-[#28664b] dark:text-[#36986d]';
              const slotLabel =
                skill.slot === 'ultimate'
                  ? 'ULTIMATE · 100 CHARGE'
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
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#131b18] dark:text-[#f2efe9]">
                      {skill.name}
                    </span>
                    <span className={`font-mono-label text-[10px] font-bold uppercase shrink-0 ${slotTone}`}>
                      {slotLabel}
                    </span>
                  </div>
                  <div className="text-[11px] font-medium text-[#64756f] dark:text-[#8ea098]">
                    {skill.triggerRequirement}
                    {skill.ultGain > 0 ? ` · +${skill.ultGain}% Ult` : ''}
                  </div>
                  <p className="text-xs text-[#43534d] dark:text-[#c0cbc6] leading-relaxed">
                    {skill.summary}
                  </p>
                  {skill.cutsceneLine && (
                    <div className="text-[11px] italic text-[#7a1e1f] dark:text-[#f28585] pt-0.5">
                      Cutscene: &ldquo;{skill.cutsceneLine}&rdquo;
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="pt-3 border-t border-[#cfd9d4] dark:border-[#293832] text-xs text-[#43534d] dark:text-[#c0cbc6] flex flex-col gap-1">
          <div>
            <strong className="font-semibold text-[#131b18] dark:text-[#f2efe9]">Exploit / Weakness:</strong>{' '}
            {fighter.weakness}
          </div>
          <div>
            <strong className="font-semibold text-[#131b18] dark:text-[#f2efe9]">Lore Note:</strong>{' '}
            {fighter.loreNote}
          </div>
        </div>
      </div>
    </article>
  );
}
