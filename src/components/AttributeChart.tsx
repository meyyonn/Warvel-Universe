import { useEffect, useRef } from 'react';
import type { Combatant } from '../types/warvel';

interface AttributeChartProps {
  fighterA: Combatant;
  fighterB: Combatant;
  isDark: boolean;
}

const AXES: Array<{ key: keyof Combatant['stats']; label: string }> = [
  { key: 'offense', label: 'Offense' },
  { key: 'defense', label: 'Durability' },
  { key: 'tactics', label: 'Tactics' },
  { key: 'hax', label: 'Special' },
  { key: 'mobility', label: 'Mobility' },
];

export function AttributeChart({ fighterA, fighterB, isDark }: AttributeChartProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const size = 280;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cx = size / 2;
    const cy = size / 2 + 4;
    const maxR = 92;
    ctx.clearRect(0, 0, size, size);

    const angleFor = (idx: number) => -Math.PI / 2 + (idx * Math.PI * 2) / AXES.length;

    // Grid rings
    [0.25, 0.5, 0.75, 1].forEach((scale) => {
      ctx.beginPath();
      AXES.forEach((_, idx) => {
        const a = angleFor(idx);
        const x = cx + Math.cos(a) * maxR * scale;
        const y = cy + Math.sin(a) * maxR * scale;
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.closePath();
      ctx.strokeStyle = isDark ? 'rgba(192,203,198,0.16)' : 'rgba(67,83,77,0.16)';
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    // Spokes & labels
    AXES.forEach((axis, idx) => {
      const a = angleFor(idx);
      const x = cx + Math.cos(a) * maxR;
      const y = cy + Math.sin(a) * maxR;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(x, y);
      ctx.strokeStyle = isDark ? 'rgba(192,203,198,0.18)' : 'rgba(67,83,77,0.18)';
      ctx.stroke();

      const lx = cx + Math.cos(a) * (maxR + 22);
      const ly = cy + Math.sin(a) * (maxR + 18);
      ctx.fillStyle = isDark ? '#c0cbc6' : '#43534d';
      ctx.font = '600 11px "Manrope", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(axis.label, lx, ly);
    });

    const drawPolygon = (fighter: Combatant, stroke: string, fill: string) => {
      ctx.beginPath();
      AXES.forEach((axis, idx) => {
        const val = Math.max(0, Math.min(100, fighter.stats[axis.key])) / 100;
        const a = angleFor(idx);
        const x = cx + Math.cos(a) * maxR * val;
        const y = cy + Math.sin(a) * maxR * val;
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.stroke();
    };

    drawPolygon(
      fighterA,
      isDark ? '#e05656' : '#a42c2d',
      isDark ? 'rgba(224,86,86,0.22)' : 'rgba(164,44,45,0.20)'
    );
    drawPolygon(
      fighterB,
      isDark ? '#5398db' : '#1e5274',
      isDark ? 'rgba(83,152,219,0.22)' : 'rgba(30,82,116,0.20)'
    );
  }, [fighterA, fighterB, isDark]);

  return (
    <div className="flex flex-col items-center gap-3 w-full">
      <canvas
        ref={canvasRef}
        width={280}
        height={280}
        className="w-[260px] h-[260px] sm:w-[280px] sm:h-[280px]"
        aria-label={`5-axis stat comparison between ${fighterA.name} and ${fighterB.name}`}
      />
      <div className="flex flex-wrap items-center justify-center gap-4 text-xs">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#a42c2d] dark:text-[#e05656]">
          <span className="w-2.5 h-2.5 rounded-sm bg-[#a42c2d] dark:bg-[#e05656]" aria-hidden="true" />
          {fighterA.shortLabel}
        </span>
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#1e5274] dark:text-[#5398db]">
          <span className="w-2.5 h-2.5 rounded-sm bg-[#1e5274] dark:bg-[#5398db]" aria-hidden="true" />
          {fighterB.shortLabel}
        </span>
      </div>
    </div>
  );
}
