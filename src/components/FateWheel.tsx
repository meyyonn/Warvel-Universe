import { useEffect, useRef } from 'react';
import { BookOpen, Lock, RefreshCw, Unlock } from 'lucide-react';
import { ROLE_META } from '../data/warvelData';
import type { Combatant, CombatStance } from '../types/warvel';
import { STANCE_CONFIGS } from '../engine/matchupEngine';
import { FighterSigil } from './FighterSigil';

interface FateWheelProps {
  side: 'A' | 'B';
  combatants: Combatant[];
  selectedFighter: Combatant | null;
  stance: CombatStance;
  angle: number;
  locked: boolean;
  spinning: boolean;
  disabled: boolean;
  isDark: boolean;
  onToggleLock: () => void;
  onSpinSingle: () => void;
  onManualSelect: (id: string) => void;
  onStanceChange: (stance: CombatStance) => void;
  onInspectFighter: (id: string) => void;
}

const SLICE_LIGHT_A = ['#f3eceb', '#e8dcdc', '#f8f2f2', '#dfcece'];
const SLICE_LIGHT_B = ['#ecf2f7', '#dce6ef', '#f2f7fb', '#cddce9'];
const SLICE_DARK_A = ['#231a1b', '#2c1f20', '#1d1617', '#352425'];
const SLICE_DARK_B = ['#16212a', '#1b2833', '#131d24', '#21313f'];

export function FateWheel({
  side,
  combatants,
  selectedFighter,
  stance,
  angle,
  locked,
  spinning,
  disabled,
  isDark,
  onToggleLock,
  onSpinSingle,
  onManualSelect,
  onStanceChange,
  onInspectFighter,
}: FateWheelProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isSideA = side === 'A';
  const accentHex = isSideA
    ? isDark
      ? '#e05656'
      : '#a42c2d'
    : isDark
      ? '#5398db'
      : '#1e5274';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const size = 250;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cx = size / 2;
    const cy = size / 2;
    const radius = 112;
    ctx.clearRect(0, 0, size, size);

    if (combatants.length === 0) {
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fillStyle = isDark ? '#1e2c27' : '#e3eae6';
      ctx.fill();
      ctx.fillStyle = isDark ? '#8ea098' : '#64756f';
      ctx.font = '600 12px "Manrope", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('All Fighters Banned', cx, cy);
      return;
    }

    const total = combatants.length;
    const slice = (Math.PI * 2) / total;
    const palette = isSideA
      ? isDark
        ? SLICE_DARK_A
        : SLICE_LIGHT_A
      : isDark
        ? SLICE_DARK_B
        : SLICE_LIGHT_B;

    combatants.forEach((c, idx) => {
      const start = angle + idx * slice;
      const end = start + slice;
      const mid = start + slice / 2;
      const isSelected = selectedFighter && c.id === selectedFighter.id && !spinning;

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, start, end);
      ctx.closePath();
      ctx.fillStyle = isSelected ? accentHex : palette[idx % palette.length];
      ctx.fill();

      ctx.strokeStyle = isDark ? '#293832' : '#cfd9d4';
      ctx.lineWidth = 1.25;
      ctx.stroke();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(mid);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.font = isSelected ? '700 11px "Manrope", sans-serif' : '600 10px "Manrope", sans-serif';
      ctx.fillStyle = isSelected ? '#ffffff' : isDark ? '#d9e0dc' : '#131b18';
      ctx.fillText(c.shortLabel, radius - 10, 0);
      ctx.restore();
    });

    // Outer wooden/brass ring
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 3, 0, Math.PI * 2);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Center hub
    ctx.beginPath();
    ctx.arc(cx, cy, 19, 0, Math.PI * 2);
    ctx.fillStyle = isDark ? '#16221e' : '#ffffff';
    ctx.fill();
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = accentHex;
    ctx.font = '700 12px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(side, cx, cy);
  }, [accentHex, angle, combatants, isDark, isSideA, selectedFighter, side, spinning]);

  return (
    <div className="board-card rounded-2xl overflow-hidden border border-[#cfd9d4] dark:border-[#293832] flex flex-col justify-between">
      <div
        className={`h-1 w-full ${
          isSideA ? 'bg-[#a42c2d] dark:bg-[#e05656]' : 'bg-[#1e5274] dark:bg-[#5398db]'
        }`}
      />
      <div className="p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`font-headline font-bold text-sm ${
                isSideA ? 'text-[#a42c2d] dark:text-[#e05656]' : 'text-[#1e5274] dark:text-[#5398db]'
              }`}
            >
              Corner {side}
            </span>
            <span className="text-xs text-[#64756f] dark:text-[#8ea098] truncate">
              · {selectedFighter ? `Tier ${selectedFighter.tier}` : 'No Fighter'}
            </span>
          </div>

          <button
            type="button"
            aria-pressed={locked}
            disabled={disabled || combatants.length === 0}
            onClick={onToggleLock}
            className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-45 ${
              locked
                ? 'border-[#dfca9e] bg-[#faf3e4] text-[#8c5e14] dark:border-[#dfa53a]/40 dark:bg-[#dfa53a]/15 dark:text-[#dfa53a]'
                : 'border-[#cfd9d4] dark:border-[#293832] bg-[#eef2f0] dark:bg-[#1e2c27] text-[#43534d] dark:text-[#c0cbc6]'
            }`}
          >
            {locked ? <Lock className="w-3 h-3" aria-hidden="true" /> : <Unlock className="w-3 h-3" aria-hidden="true" />}
            {locked ? 'Locked' : 'Lock'}
          </button>
        </div>

        <div className="relative flex flex-col items-center">
          <div
            aria-hidden="true"
            className="w-0 h-0 border-l-[8px] border-r-[8px] border-t-[12px] border-l-transparent border-r-transparent mb-[-6px] z-10"
            style={{ borderTopColor: accentHex }}
          />
          <canvas
            ref={canvasRef}
            width={250}
            height={250}
            className="w-[236px] h-[236px] sm:w-[250px] sm:h-[250px]"
            aria-label={`Corner ${side} selection wheel`}
          />
        </div>

        {selectedFighter && (
          <div className="flex flex-col gap-2 p-3 rounded-xl bg-[#eef2f0] dark:bg-[#1e2c27] border border-[#cfd9d4] dark:border-[#293832]">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#ffffff] dark:bg-[#16221e] flex items-center justify-center shrink-0">
                <FighterSigil sigil={selectedFighter.sigil} color={accentHex} size={20} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-headline font-bold text-sm text-[#131b18] dark:text-[#f2efe9] truncate">
                    {selectedFighter.name}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 font-mono-label text-[10px]">
                    <span className="font-semibold uppercase text-[#43534d] dark:text-[#c0cbc6]">
                      {ROLE_META[selectedFighter.role].label}
                    </span>
                    <span aria-hidden="true" className="text-[#b2c1ba] dark:text-[#394d45]">·</span>
                    <span className="font-semibold text-[#1b4b36] dark:text-[#56b88e] tabular-nums">
                      {selectedFighter.maxHp} HP
                    </span>
                  </div>
                </div>
                <div className="text-xs text-[#64756f] dark:text-[#8ea098] truncate">
                  {selectedFighter.title}
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] text-[#43534d] dark:text-[#c0cbc6] leading-snug truncate">
                {selectedFighter.roleNote}
              </p>
              <button
                type="button"
                onClick={() => onInspectFighter(selectedFighter.id)}
                className="text-[11px] font-semibold text-[#28664b] dark:text-[#36986d] inline-flex items-center gap-1 shrink-0 hover:underline cursor-pointer"
              >
                <BookOpen className="w-3 h-3" aria-hidden="true" />
                Abilities
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <select
            aria-label={`Select Corner ${side} fighter`}
            disabled={disabled || spinning || combatants.length === 0}
            value={selectedFighter?.id || ''}
            onChange={(e) => onManualSelect(e.target.value)}
            className="min-h-[40px] px-2.5 py-1.5 rounded-lg bg-[#ffffff] dark:bg-[#1e2c27] border border-[#b2c1ba] dark:border-[#394d45] text-xs font-medium text-[#131b18] dark:text-[#f2efe9] cursor-pointer disabled:opacity-45"
          >
            {combatants.length === 0 ? (
              <option value="">No unbanned fighters</option>
            ) : (
              combatants.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} (T{c.tier})
                </option>
              ))
            )}
          </select>

          <select
            aria-label={`Select Corner ${side} stance`}
            disabled={disabled || spinning}
            value={stance}
            onChange={(e) => onStanceChange(e.target.value as CombatStance)}
            className="min-h-[40px] px-2.5 py-1.5 rounded-lg bg-[#ffffff] dark:bg-[#1e2c27] border border-[#b2c1ba] dark:border-[#394d45] text-xs font-medium text-[#131b18] dark:text-[#f2efe9] cursor-pointer disabled:opacity-45"
          >
            {(Object.keys(STANCE_CONFIGS) as CombatStance[]).map((st) => (
              <option key={st} value={st}>
                Stance: {STANCE_CONFIGS[st].label}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          disabled={disabled || spinning || locked || combatants.length === 0}
          onClick={onSpinSingle}
          className="min-h-[40px] w-full px-4 py-2 rounded-lg border border-[#cfd9d4] dark:border-[#293832] bg-[#eef2f0] dark:bg-[#1e2c27] text-xs font-semibold text-[#131b18] dark:text-[#f2efe9] inline-flex items-center justify-center gap-2 hover:border-[#28664b] dark:hover:border-[#36986d] transition-colors cursor-pointer disabled:opacity-45"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${spinning ? 'animate-spin' : ''}`} aria-hidden="true" />
          Spin Corner {side}
        </button>
      </div>
    </div>
  );
}
