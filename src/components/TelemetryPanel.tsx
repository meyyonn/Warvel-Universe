import { useState } from 'react';
import { Download, Swords, Trash2, Trophy } from 'lucide-react';
import type { Combatant, CombatantRecord, MatchHistoryEntry } from '../types/warvel';

interface TelemetryPanelProps {
  combatants: Combatant[];
  history: MatchHistoryEntry[];
  records: Record<string, CombatantRecord>;
  onLoadRivalry: (idA: string, idB: string) => void;
  onExportCsv: () => void;
  onResetHistory: () => void;
}

export function TelemetryPanel({
  combatants,
  history,
  records,
  onLoadRivalry,
  onExportCsv,
  onResetHistory,
}: TelemetryPanelProps) {
  const [rivalA, setRivalA] = useState<string>('allen');
  const [rivalB, setRivalB] = useState<string>('satanstar');

  const leaderboard = [...combatants]
    .map((c) => {
      const rec = records[c.id] || { wins: 0, losses: 0 };
      const total = rec.wins + rec.losses;
      const winRate = total > 0 ? Math.round((rec.wins / total) * 100) : 0;
      return { fighter: c, wins: rec.wins, losses: rec.losses, total, winRate };
    })
    .sort((a, b) => b.wins - a.wins || b.winRate - a.winRate || b.fighter.tier - a.fighter.tier);

  const h2hMatches = history.filter(
    (h) =>
      (!h.mode || h.mode === '1v1') &&
      ((h.idA === rivalA && h.idB === rivalB) || (h.idA === rivalB && h.idB === rivalA))
  );
  const winsRivalA = h2hMatches.filter((h) => h.winnerId === rivalA).length;
  const winsRivalB = h2hMatches.filter((h) => h.winnerId === rivalB).length;

  return (
    <section aria-labelledby="heading-standings" className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-0.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#28664b] dark:text-[#36986d]">
            Standings &amp; Match Archive
          </span>
          <h2
            id="heading-standings"
            className="font-headline font-bold text-2xl sm:text-3xl text-[#131b18] dark:text-[#f2efe9]"
          >
            Session Win-Loss Ledger &amp; Head-to-Head Records
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={history.length === 0}
            onClick={onExportCsv}
            className="min-h-[40px] px-4 py-2 rounded-lg border border-[#cfd9d4] dark:border-[#293832] bg-[#ffffff] dark:bg-[#1e2c27] text-xs font-semibold text-[#131b18] dark:text-[#f2efe9] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Export CSV
          </button>
          <button
            type="button"
            disabled={history.length === 0}
            onClick={onResetHistory}
            className="min-h-[40px] px-4 py-2 rounded-lg border border-[#e3bcbc] dark:border-[#e05656]/35 bg-[#fbf0f0] dark:bg-[#e05656]/10 text-xs font-semibold text-[#7a1e1f] dark:text-[#f28585] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            Clear Log
          </button>
        </div>
      </div>

      {/* Head-to-Head Rivalry Checker */}
      <div className="board-card rounded-2xl p-5 sm:p-6 border border-[#cfd9d4] dark:border-[#293832] flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#8c5e14] dark:text-[#dfa53a]">
            Head-to-Head Check
          </span>
          <select
            aria-label="Rivalry fighter A"
            value={rivalA}
            onChange={(e) => setRivalA(e.target.value)}
            className="min-h-[40px] px-3 py-1.5 rounded-lg bg-[#eef2f0] dark:bg-[#1e2c27] border border-[#b2c1ba] dark:border-[#394d45] text-xs font-semibold text-[#131b18] dark:text-[#f2efe9]"
          >
            {combatants.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <span className="text-xs text-[#64756f] dark:text-[#8ea098]">vs</span>
          <select
            aria-label="Rivalry fighter B"
            value={rivalB}
            onChange={(e) => setRivalB(e.target.value)}
            className="min-h-[40px] px-3 py-1.5 rounded-lg bg-[#eef2f0] dark:bg-[#1e2c27] border border-[#b2c1ba] dark:border-[#394d45] text-xs font-semibold text-[#131b18] dark:text-[#f2efe9]"
          >
            {combatants.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="font-mono-label text-sm font-bold tabular-nums text-[#131b18] dark:text-[#f2efe9]">
            {winsRivalA} – {winsRivalB} ({h2hMatches.length} duels)
          </div>
          <button
            type="button"
            onClick={() => onLoadRivalry(rivalA, rivalB)}
            className="min-h-[40px] px-4 py-2 rounded-lg border border-[#1b4b36] bg-[#28664b] dark:bg-[#36986d] dark:border-[#36986d] text-white dark:text-[#0e1613] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Swords className="w-3.5 h-3.5" aria-hidden="true" />
            Load in Arena
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Standings Table */}
        <div className="board-card rounded-2xl p-6 border border-[#cfd9d4] dark:border-[#293832]">
          <div className="flex items-center gap-2 pb-3 mb-4 border-b border-[#cfd9d4] dark:border-[#293832]">
            <Trophy className="w-4 h-4 text-[#8c5e14] dark:text-[#dfa53a]" aria-hidden="true" />
            <h3 className="font-headline font-bold text-lg text-[#131b18] dark:text-[#f2efe9]">
              Combatant Standings
            </h3>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#cfd9d4] dark:border-[#293832] text-[#64756f] dark:text-[#8ea098]">
                  <th className="py-2 pr-3 font-semibold">Fighter</th>
                  <th className="py-2 px-2 font-semibold text-right">W</th>
                  <th className="py-2 px-2 font-semibold text-right">L</th>
                  <th className="py-2 pl-2 font-semibold text-right">Win %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#cfd9d4] dark:divide-[#293832]">
                {leaderboard.map((row) => (
                  <tr key={row.fighter.id}>
                    <td className="py-2.5 pr-3 font-semibold text-[#131b18] dark:text-[#f2efe9]">
                      {row.fighter.name}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono-label tabular-nums text-[#28664b] dark:text-[#36986d]">
                      {row.wins}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono-label tabular-nums text-[#a42c2d] dark:text-[#e05656]">
                      {row.losses}
                    </td>
                    <td className="py-2.5 pl-2 text-right font-mono-label tabular-nums text-[#43534d] dark:text-[#c0cbc6]">
                      {row.total > 0 ? `${row.winRate}%` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Match History */}
        <div className="board-card rounded-2xl p-6 border border-[#cfd9d4] dark:border-[#293832]">
          <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-[#cfd9d4] dark:border-[#293832]">
            <h3 className="font-headline font-bold text-lg text-[#131b18] dark:text-[#f2efe9]">
              Recent Duels ({history.length})
            </h3>
          </div>

          {history.length === 0 ? (
            <p className="text-sm text-[#43534d] dark:text-[#c0cbc6] py-6">
              No duels recorded yet. Run a 1v1, 2v2, 4v4, or tournament clash to populate the log.
            </p>
          ) : (
            <div className="flex flex-col divide-y divide-[#cfd9d4] dark:divide-[#293832]">
              {history.map((h, i) => (
                <div key={`${h.timestamp}-${i}`} className="py-3 flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#131b18] dark:text-[#f2efe9]">
                      {h.nameA} vs {h.nameB}
                    </span>
                    <span className="font-mono-label text-[#64756f] dark:text-[#8ea098] tabular-nums">
                      {h.timestamp}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#43534d] dark:text-[#c0cbc6]">
                    <span className="font-semibold text-[#28664b] dark:text-[#36986d]">
                      Winner: {h.winnerName}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {h.mode ? `${h.mode} · ` : ''}
                      {h.seriesLabel || 'Single Duel'}
                    </span>
                    {h.wasUpset && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[#a42c2d] dark:text-[#e05656]">
                          Upset
                        </span>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
