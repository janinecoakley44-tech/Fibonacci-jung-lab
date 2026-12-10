import React, { useMemo, useState } from "react";
import type { JungianPhaseState } from "../lib/fibonacciJung";

interface TrajectoryChartProps {
  states: JungianPhaseState[];
  fibList: number[];
  activeIndex: number;
  onSelectIndex: (index: number) => void;
}

export const TrajectoryChart: React.FC<TrajectoryChartProps> = ({
  states,
  fibList,
  activeIndex,
  onSelectIndex,
}) => {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const [layers, setLayers] = useState({
    conscious: true,
    unconscious: true,
    synthesis: true,
    resonance: true,
  });

  const width = 920;
  const height = 340;
  const pad = { top: 28, right: 28, bottom: 38, left: 52 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const { maxY, xCoords, yScale } = useMemo(() => {
    let peak = 1.05;
    for (const s of states) {
      peak = Math.max(
        peak,
        s.consciousWeight,
        s.unconsciousWeight,
        s.synthesisScore,
        s.resonancePeak
      );
    }
    const roundedMax = Math.ceil(peak * 5) / 5;
    const count = Math.max(1, states.length - 1);
    const xs = states.map((_, idx) =>
      states.length === 1 ? pad.left + plotW / 2 : pad.left + (idx / count) * plotW
    );
    const scaleY = (v: number) => pad.top + plotH - (v / roundedMax) * plotH;
    return { maxY: roundedMax, xCoords: xs, yScale: scaleY };
  }, [states, plotW, plotH, pad.left, pad.top]);

  const buildPath = (accessor: (s: JungianPhaseState) => number) => {
    if (states.length === 0) return "";
    return states
      .map((s, idx) => `${idx === 0 ? "M" : "L"} ${xCoords[idx].toFixed(2)} ${yScale(accessor(s)).toFixed(2)}`)
      .join(" ");
  };

  const resonanceAreaPath = useMemo(() => {
    if (states.length === 0) return "";
    const line = buildPath((s) => s.resonancePeak);
    const base = yScale(0).toFixed(2);
    return `${line} L ${xCoords[xCoords.length - 1].toFixed(2)} ${base} L ${xCoords[0].toFixed(2)} ${base} Z`;
  }, [states, xCoords, yScale]);

  const inspectedIndex = hoverIndex ?? activeIndex;
  const inspectedState = states[inspectedIndex] ?? states[0];

  const handlePointerMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (states.length === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    let closestIdx = 0;
    let minDist = Infinity;
    for (let i = 0; i < xCoords.length; i++) {
      const d = Math.abs(xCoords[i] - relX);
      if (d < minDist) {
        minDist = d;
        closestIdx = i;
      }
    }
    setHoverIndex(closestIdx);
  };

  const handleClick = () => {
    if (hoverIndex !== null) {
      onSelectIndex(hoverIndex);
    }
  };

  const yTicks = useMemo(() => {
    const ticks: number[] = [];
    const steps = 4;
    for (let i = 0; i <= steps; i++) {
      ticks.push((maxY * i) / steps);
    }
    return ticks;
  }, [maxY]);

  const fibMarkerIndices = useMemo(() => {
    const fibSet = new Set(fibList);
    return states
      .map((s, idx) => (fibSet.has(s.step) ? { step: s.step, idx } : null))
      .filter((item): item is { step: number; idx: number } => item !== null);
  }, [states, fibList]);

  return (
    <section
      id="trajectory"
      className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800/80">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Phase Transition & Gaussian Resonance
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Click anywhere on the plot to scrub active step t · Vertical hairlines mark Fibonacci checkpoints
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setLayers((p) => ({ ...p, conscious: !p.conscious }))}
            className={`px-2.5 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              layers.conscious
                ? "border-sky-600/40 bg-sky-50 text-sky-800 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-500/40"
                : "border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400"
            }`}
          >
            <span className="w-2.5 h-0.5 bg-sky-600 dark:bg-sky-400 inline-block" />
            Conscious
          </button>
          <button
            type="button"
            onClick={() => setLayers((p) => ({ ...p, unconscious: !p.unconscious }))}
            className={`px-2.5 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              layers.unconscious
                ? "border-amber-600/40 bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-500/40"
                : "border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400"
            }`}
          >
            <span className="w-2.5 h-0.5 bg-amber-600 dark:bg-amber-400 inline-block" />
            Unconscious
          </button>
          <button
            type="button"
            onClick={() => setLayers((p) => ({ ...p, synthesis: !p.synthesis }))}
            className={`px-2.5 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              layers.synthesis
                ? "border-emerald-600/40 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-500/40"
                : "border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400"
            }`}
          >
            <span className="w-2.5 h-0.5 border-t-2 border-dashed border-emerald-600 dark:border-emerald-400 inline-block" />
            Synthesis
          </button>
          <button
            type="button"
            onClick={() => setLayers((p) => ({ ...p, resonance: !p.resonance }))}
            className={`px-2.5 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              layers.resonance
                ? "border-indigo-600/40 bg-indigo-50 text-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-500/40"
                : "border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400"
            }`}
          >
            <span className="w-2.5 h-2 bg-indigo-500/30 border border-indigo-500 inline-block" />
            Resonance
          </button>
        </div>
      </div>

      {/* Live Crosshair Coordinate HUD */}
      {inspectedState && (
        <div className="flex flex-wrap items-center justify-between gap-4 py-2.5 px-3 mt-3 rounded bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 text-xs font-mono">
          <div className="flex flex-wrap items-center gap-4">
            <span className="text-slate-700 dark:text-slate-200 font-medium">
              t = {inspectedState.step}
              {inspectedState.isFibonacciNode ? " (F-node)" : ` (nearest F=${inspectedState.nearestFibonacci})`}
            </span>
            <span className="text-sky-700 dark:text-sky-300">
              C: {inspectedState.consciousWeight.toFixed(4)}
            </span>
            <span className="text-amber-700 dark:text-amber-300">
              U: {inspectedState.unconsciousWeight.toFixed(4)}
            </span>
            <span className="text-emerald-700 dark:text-emerald-300">
              S: {inspectedState.synthesisScore.toFixed(4)}
            </span>
            <span className="text-indigo-700 dark:text-indigo-300">
              R: {inspectedState.resonancePeak.toFixed(4)}
            </span>
          </div>
          <span className="text-slate-500 dark:text-slate-400">
            Cue: {inspectedState.externalCue.toFixed(2)}
          </span>
        </div>
      )}

      <div className="mt-3 w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto cursor-crosshair select-none"
          onMouseMove={handlePointerMove}
          onMouseLeave={() => setHoverIndex(null)}
          onClick={handleClick}
          role="img"
          aria-label="Fibonacci-Jung phase transition trajectory chart"
        >
          {/* Horizontal grid lines */}
          {yTicks.map((val, i) => {
            const y = yScale(val);
            return (
              <g key={i}>
                <line
                  x1={pad.left}
                  y1={y}
                  x2={width - pad.right}
                  y2={y}
                  className="stroke-slate-200 dark:stroke-slate-800"
                  strokeWidth={1}
                />
                <text
                  x={pad.left - 10}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400 dark:fill-slate-500 font-mono text-[11px]"
                >
                  {val.toFixed(2)}
                </text>
              </g>
            );
          })}

          {/* Fibonacci Checkpoint Vertical Hairlines */}
          {fibMarkerIndices.map(({ step, idx }) => {
            const x = xCoords[idx];
            return (
              <g key={`fib-${step}`}>
                <line
                  x1={x}
                  y1={pad.top}
                  x2={x}
                  y2={height - pad.bottom}
                  className="stroke-indigo-300/70 dark:stroke-indigo-500/30"
                  strokeWidth={1}
                  strokeDasharray="3 3"
                />
                <text
                  x={x}
                  y={pad.top - 9}
                  textAnchor="middle"
                  className="fill-indigo-600 dark:fill-indigo-400 font-mono text-[10px] font-medium"
                >
                  F{step}
                </text>
              </g>
            );
          })}

          {/* Resonance Gaussian Area & Curve */}
          {layers.resonance && states.length > 0 && (
            <>
              <path
                d={resonanceAreaPath}
                className="fill-indigo-500/10 dark:fill-indigo-400/15"
              />
              <path
                d={buildPath((s) => s.resonancePeak)}
                fill="none"
                className="stroke-indigo-500/75 dark:stroke-indigo-400/80"
                strokeWidth={1.5}
              />
            </>
          )}

          {/* Synthesis Dashed Line */}
          {layers.synthesis && states.length > 0 && (
            <path
              d={buildPath((s) => s.synthesisScore)}
              fill="none"
              className="stroke-emerald-600 dark:stroke-emerald-400"
              strokeWidth={2}
              strokeDasharray="6 4"
            />
          )}

          {/* Unconscious Weight */}
          {layers.unconscious && states.length > 0 && (
            <path
              d={buildPath((s) => s.unconsciousWeight)}
              fill="none"
              className="stroke-amber-600 dark:stroke-amber-400"
              strokeWidth={2.25}
            />
          )}

          {/* Conscious Weight */}
          {layers.conscious && states.length > 0 && (
            <path
              d={buildPath((s) => s.consciousWeight)}
              fill="none"
              className="stroke-sky-600 dark:stroke-sky-400"
              strokeWidth={2.25}
            />
          )}

          {/* Active Step Marker */}
          {states[activeIndex] && (
            <g>
              <line
                x1={xCoords[activeIndex]}
                y1={pad.top}
                x2={xCoords[activeIndex]}
                y2={height - pad.bottom}
                className="stroke-slate-900/50 dark:stroke-slate-200/50"
                strokeWidth={1.25}
              />
              {layers.conscious && (
                <circle
                  cx={xCoords[activeIndex]}
                  cy={yScale(states[activeIndex].consciousWeight)}
                  r={4.5}
                  className="fill-sky-600 dark:fill-sky-400 stroke-white dark:stroke-slate-900"
                  strokeWidth={1.5}
                />
              )}
              {layers.unconscious && (
                <circle
                  cx={xCoords[activeIndex]}
                  cy={yScale(states[activeIndex].unconsciousWeight)}
                  r={4.5}
                  className="fill-amber-600 dark:fill-amber-400 stroke-white dark:stroke-slate-900"
                  strokeWidth={1.5}
                />
              )}
              {layers.synthesis && (
                <circle
                  cx={xCoords[activeIndex]}
                  cy={yScale(states[activeIndex].synthesisScore)}
                  r={4}
                  className="fill-emerald-600 dark:fill-emerald-400 stroke-white dark:stroke-slate-900"
                  strokeWidth={1.5}
                />
              )}
            </g>
          )}

          {/* Hover Crosshair */}
          {hoverIndex !== null && hoverIndex !== activeIndex && states[hoverIndex] && (
            <line
              x1={xCoords[hoverIndex]}
              y1={pad.top}
              x2={xCoords[hoverIndex]}
              y2={height - pad.bottom}
              className="stroke-slate-400 dark:stroke-slate-500"
              strokeWidth={1}
              strokeDasharray="2 2"
            />
          )}

          {/* X-Axis Step Labels */}
          {states.map((s, idx) => {
            const showLabel =
              states.length <= 24 ||
              idx === 0 ||
              idx === states.length - 1 ||
              idx % Math.ceil(states.length / 12) === 0;
            if (!showLabel) return null;
            return (
              <text
                key={`x-${s.step}`}
                x={xCoords[idx]}
                y={height - 12}
                textAnchor="middle"
                className="fill-slate-500 dark:fill-slate-400 font-mono text-[11px]"
              >
                {s.step}
              </text>
            );
          })}
        </svg>
      </div>
    </section>
  );
};
