import { useEffect, useRef } from 'react';
import type { Combatant } from '../types/warvel';

interface MomentumChartProps {
  fighterA: Combatant;
  fighterB: Combatant;
  momentum: number[];
  visiblePhases: number;
  isDark: boolean;
}

const LABELS = ['Start', 'P1', 'P2', 'P3', 'Climax'];

export function MomentumChart({
  fighterA,
  fighterB,
  momentum,
  visiblePhases,
  isDark,
}: MomentumChartProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const width = 380;
    const height = 220;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.clearRect(0, 0, width, height);

    const padX = 34;
    const padY = 26;
    const plotW = width - padX * 2;
    const plotH = height - padY * 2;
    const midY = padY + plotH / 2;

    // Reference bands
    ctx.fillStyle = isDark ? 'rgba(224,86,86,0.06)' : 'rgba(164,44,45,0.05)';
    ctx.fillRect(padX, padY, plotW, plotH / 2);
    ctx.fillStyle = isDark ? 'rgba(83,152,219,0.06)' : 'rgba(30,82,116,0.05)';
    ctx.fillRect(padX, midY, plotW, plotH / 2);

    ctx.strokeStyle = isDark ? 'rgba(192,203,198,0.22)' : 'rgba(67,83,77,0.22)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(padX, midY);
    ctx.lineTo(padX + plotW, midY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = '600 10px "Manrope", sans-serif';
    ctx.fillStyle = isDark ? '#e05656' : '#a42c2d';
    ctx.textAlign = 'left';
    ctx.fillText(`${fighterA.shortLabel} Edge`, padX + 4, padY + 12);

    ctx.fillStyle = isDark ? '#5398db' : '#1e5274';
    ctx.fillText(`${fighterB.shortLabel} Edge`, padX + 4, padY + plotH - 6);

    const visibleCount = Math.min(momentum.length, visiblePhases + 1);
    const points = momentum.slice(0, visibleCount).map((val, idx) => ({
      x: padX + (idx / Math.max(1, momentum.length - 1)) * plotW,
      y: padY + ((100 - val) / 100) * plotH,
      val,
    }));

    if (points.length > 1) {
      ctx.beginPath();
      points.forEach((p, idx) => {
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.strokeStyle = isDark ? '#dfa53a' : '#8c5e14';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    points.forEach((p, idx) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = p.val >= 50 ? (isDark ? '#e05656' : '#a42c2d') : isDark ? '#5398db' : '#1e5274';
      ctx.fill();
      ctx.strokeStyle = isDark ? '#16221e' : '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = isDark ? '#8ea098' : '#64756f';
      ctx.font = '600 10px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(LABELS[idx] || '', p.x, height - 8);
    });
  }, [fighterA, fighterB, isDark, momentum, visiblePhases]);

  return (
    <canvas
      ref={canvasRef}
      width={380}
      height={220}
      className="w-full max-w-[380px] h-auto"
      aria-label="Momentum control chart across phases"
    />
  );
}
