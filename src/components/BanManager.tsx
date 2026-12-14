import { Ban, CheckCircle2, RotateCcw, ShieldBan } from 'lucide-react';
import type { Combatant } from '../types/warvel';
import { FighterSigil } from './FighterSigil';

interface BanManagerProps {
  combatants: Combatant[];
  bannedIds: string[];
  isDark: boolean;
  onToggleBan: (id: string) => void;
  onBanMany: (ids: string[]) => void;
  onClearBans: () => void;
}

export function BanManager({
  combatants,
  bannedIds,
  isDark,
  onToggleBan,
  onBanMany,
  onClearBans,
}: BanManagerProps) {
  const bannedSet = new Set(bannedIds);
  const activeCount = combatants.length - bannedIds.length;

  const handleBanHighTier = () => {
    const ids = combatants.filter((c) => c.tier >= 90).map((c) => c.id);
    onBanMany(ids);
  };

  const handleBanCosmic = () => {
    const ids = combatants.filter((c) => c.category === 'cosmic').map((c) => c.id);
    onBanMany(ids);
  };

  return (
    <div className="board-card rounded-2xl p-5 border border-[#cfd9d4] dark:border-[#293832] flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#cfd9d4] dark:border-[#293832]">
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#a42c2d] dark:text-[#e05656]">
            <ShieldBan className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Character Ban Pool (Unlimited)</span>
          </div>
          <p className="text-xs text-[#43534d] dark:text-[#c0cbc6]">
            Ban as many characters as you want. Banned fighters are excluded from wheels, random
            squad drafts, brackets, and gauntlets.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono-label text-xs font-semibold text-[#131b18] dark:text-[#f2efe9] mr-1 tabular-nums">
            {activeCount} Active · {bannedIds.length} Banned
          </span>
          <button
            type="button"
            onClick={handleBanHighTier}
            className="min-h-[34px] px-3 py-1 rounded-lg border border-[#cfd9d4] dark:border-[#293832] bg-[#eef2f0] dark:bg-[#1e2c27] text-xs font-semibold text-[#131b18] dark:text-[#f2efe9] hover:border-[#a42c2d] cursor-pointer"
          >
            Ban Tier 90+
          </button>
          <button
            type="button"
            onClick={handleBanCosmic}
            className="min-h-[34px] px-3 py-1 rounded-lg border border-[#cfd9d4] dark:border-[#293832] bg-[#eef2f0] dark:bg-[#1e2c27] text-xs font-semibold text-[#131b18] dark:text-[#f2efe9] hover:border-[#a42c2d] cursor-pointer"
          >
            Ban Cosmic
          </button>
          <button
            type="button"
            disabled={bannedIds.length === 0}
            onClick={onClearBans}
            className="min-h-[34px] px-3 py-1 rounded-lg border border-[#cfd9d4] dark:border-[#293832] bg-[#ffffff] dark:bg-[#16221e] text-xs font-semibold text-[#28664b] dark:text-[#36986d] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            Clear Bans
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
        {combatants.map((c) => {
          const isBanned = bannedSet.has(c.id);
          return (
            <button
              key={c.id}
              type="button"
              aria-pressed={isBanned}
              onClick={() => onToggleBan(c.id)}
              className={`min-h-[46px] p-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                isBanned
                  ? 'border-[#a42c2d] bg-[#fbf0f0] text-[#7a1e1f] dark:border-[#e05656]/55 dark:bg-[#e05656]/15 dark:text-[#f28585]'
                  : 'border-[#cfd9d4] bg-[#ffffff] text-[#131b18] dark:border-[#293832] dark:bg-[#1e2c27] dark:text-[#f2efe9] hover:border-[#28664b]'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <FighterSigil
                  sigil={c.sigil}
                  color={isBanned ? (isDark ? '#e05656' : '#a42c2d') : isDark ? '#36986d' : '#28664b'}
                  size={16}
                />
                <div className="min-w-0">
                  <div className={`text-xs font-semibold truncate ${isBanned ? 'line-through' : ''}`}>
                    {c.shortLabel}
                  </div>
                  <div className="text-[10px] font-mono-label opacity-75 tabular-nums">
                    T{c.tier}
                  </div>
                </div>
              </div>
              {isBanned ? (
                <Ban className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5 text-[#28664b] dark:text-[#36986d] shrink-0" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
