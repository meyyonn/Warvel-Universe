import { useMemo, useState } from 'react';
import { BarChart3, Play } from 'lucide-react';
import type {
  BalanceMode,
  BattleMutators,
  Combatant,
  CombatStance,
  MatchMode,
  MonteCarloSummary,
} from '../types/warvel';
import { runMonteCarloSimulation } from '../engine/matchupEngine';

interface MonteCarloLabProps {
  matchMode: MatchMode;
  balanceMode: BalanceMode;
  teamA: Combatant[];
  teamB: Combatant[];
  stanceA: CombatStance;
  stanceB: CombatStance;
  forcedArenaName: string | null;
  mutators: BattleMutators;
}

export function MonteCarloLab({
  matchMode,
  balanceMode,
  teamA,
  teamB,
  stanceA,
  stanceB,
  forcedArenaName,
  mutators,
}: MonteCarloLabProps) {
  const [runs, setRuns] = useState<number>(100);
  const [nonce, setNonce] = useState<number>(1);

  const summary: MonteCarloSummary = useMemo(() => {
    void nonce;
    return runMonteCarloSimulation(teamA, teamB, runs, matchMode, {
      stanceA,
      stanceB,
      forcedArenaName,
      mutators,
      balanceMode,
    });
  }, [teamA, teamB, runs, matchMode, stanceA, stanceB, forcedArenaName, mutators, balanceMode, nonce]);

  const isSingle = matchMode === '1v1' && teamA.length === 1 && teamB.length === 1;
  const labelA = isSingle ? teamA[0].shortLabel : 'Squad Alpha';
  const labelB = isSingle ? teamB[0].shortLabel : 'Squad Bravo';
  const rateA = Math.round((summary.winsA / summary.runs) * 100);
  const rateB = 100 - rateA;

  return (
    <div className="board-card rounded-2xl p-6 border border-[#cfd9d4] dark:border-[#293832] flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#cfd9d4] dark:border-[#293832]">
        <div className="flex flex-col gap-0.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#28664b] dark:text-[#36986d] inline-flex items-center gap-1.5">
            <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
            Probability Lab · {teamA.length}v{teamB.length} ·{' '}
            {balanceMode === 'balanced' ? 'Balanced Fight' : 'Lore Canon'}
          </span>
          <h3 className="font-headline font-bold text-xl text-[#131b18] dark:text-[#f2efe9]">
            Monte Carlo Sample ({summary.runs} Simulated Duels)
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#e3eae6] dark:bg-[#1e2c27] border border-[#cfd9d4] dark:border-[#293832]"
            role="group"
            aria-label="Monte Carlo sample size"
          >
            {[100, 500].map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => setRuns(val)}
                className={`min-h-[34px] px-3 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                  runs === val
                    ? 'bg-[#ffffff] dark:bg-[#16221e] text-[#131b18] dark:text-[#f2efe9] shadow-sm'
                    : 'text-[#43534d] dark:text-[#c0cbc6]'
                }`}
              >
                {val} Duels
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setNonce((n) => n + 1)}
            className="min-h-[40px] px-4 py-2 rounded-lg border border-[#1b4b36] bg-[#28664b] dark:bg-[#36986d] dark:border-[#36986d] text-white dark:text-[#0e1613] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" aria-hidden="true" />
            Re-Sample {runs}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-[#eef2f0] dark:bg-[#1e2c27]">
          <div className="text-xs text-[#64756f] dark:text-[#8ea098]">{labelA} Win Rate</div>
          <div className="font-headline font-bold text-2xl text-[#a42c2d] dark:text-[#e05656] tabular-nums">
            {rateA}% ({summary.winsA})
          </div>
        </div>
        <div className="p-4 rounded-xl bg-[#eef2f0] dark:bg-[#1e2c27]">
          <div className="text-xs text-[#64756f] dark:text-[#8ea098]">{labelB} Win Rate</div>
          <div className="font-headline font-bold text-2xl text-[#1e5274] dark:text-[#5398db] tabular-nums">
            {rateB}% ({summary.winsB})
          </div>
        </div>
        <div className="p-4 rounded-xl bg-[#eef2f0] dark:bg-[#1e2c27]">
          <div className="text-xs text-[#64756f] dark:text-[#8ea098]">Underdog Upsets</div>
          <div className="font-headline font-bold text-2xl text-[#8c5e14] dark:text-[#dfa53a] tabular-nums">
            {summary.upsets} ({Math.round((summary.upsets / summary.runs) * 100)}%)
          </div>
        </div>
        <div className="p-4 rounded-xl bg-[#eef2f0] dark:bg-[#1e2c27]">
          <div className="text-xs text-[#64756f] dark:text-[#8ea098]">Dominant Archetype</div>
          <div className="font-headline font-bold text-base text-[#131b18] dark:text-[#f2efe9] mt-1">
            {summary.topArchetype}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <div className="text-xs font-semibold uppercase tracking-wider text-[#64756f] dark:text-[#8ea098]">
          Arena Win Rate Distribution ({labelA})
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
          {summary.arenaBreakdown.map((item) => (
            <div
              key={item.name}
              className="p-3 rounded-lg border border-[#cfd9d4] dark:border-[#293832] flex items-center justify-between gap-2"
            >
              <span className="font-medium text-[#131b18] dark:text-[#f2efe9] truncate">
                {item.name}
              </span>
              <span className="font-mono-label tabular-nums text-[#43534d] dark:text-[#c0cbc6] shrink-0">
                {item.aWinRate}% ({item.count})
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
