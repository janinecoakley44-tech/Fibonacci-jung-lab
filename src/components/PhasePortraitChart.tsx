import React, { useMemo } from "react";
import { PHI, type JungianPhaseState } from "../lib/fibonacciJung";

interface PhasePortraitChartProps {
  states: JungianPhaseState[];
  activeIndex: number;
  onSelectIndex: (index: number) => void;
}

export const PhasePortraitChart: React.FC<PhasePortraitChartProps> = ({
  states,
  activeIndex,
  onSelectIndex,
}) => {
  const size = 360;
  const pad = { top: 24, right: 24, bottom: 42, left: 48 };
  const plot = size - pad.left - pad.right;

  const { domainMax, mapX, mapY } = useMemo(() => {
    let peak = 0.85;
    for (const s of states) {
      peak = Math.max(peak, s.consciousWeight, s.unconsciousWeight);
    }
    const maxVal = Math.ceil((peak + 0.08) * 5) / 5;
    const xFn = (c: number) => pad.left + (c / maxVal) * plot;
    const yFn = (u: number) => pad.top + plot - (u / maxVal) * plot;
    return { domainMax: maxVal, mapX: xFn, mapY: yFn };
  }, [states, plot, pad.left, pad.top]);

  const fullOrbit = useMemo(() => {
    if (states.length === 0) return "";
    return states
      .map(
        (s, idx) =>
          `${idx === 0 ? "M" : "L"} ${mapX(s.consciousWeight).toFixed(2)} ${mapY(
            s.unconsciousWeight
          ).toFixed(2)}`
      )
      .join(" ");
  }, [states, mapX, mapY]);

  const activeOrbit = useMemo(() => {
    const slice = states.slice(0, activeIndex + 1);
    if (slice.length === 0) return "";
    return slice
      .map(
        (s, idx) =>
          `${idx === 0 ? "M" : "L"} ${mapX(s.consciousWeight).toFixed(2)} ${mapY(
            s.unconsciousWeight
          ).toFixed(2)}`
      )
      .join(" ");
  }, [states, activeIndex, mapX, mapY]);

  const activeState = states[activeIndex] ?? states[0];
  const ticks = [0, domainMax * 0.25, domainMax * 0.5, domainMax * 0.75, domainMax];

  return (
    <section
      id="phase-portrait"
      className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg p-5 flex flex-col"
    >
      <div className="flex items-start justify-between gap-4 pb-3 border-b border-slate-100 dark:border-slate-800/80">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Phase Space Portrait (C vs U)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Attractor orbit relative to C = U equilibrium & 1/Φ harmonic slope
          </p>
        </div>
        {activeState && (
          <span className="text-xs font-mono text-slate-600 dark:text-slate-300 shrink-0">
            ({activeState.consciousWeight.toFixed(3)}, {activeState.unconsciousWeight.toFixed(3)})
          </span>
        )}
      </div>

      <div className="mt-3 flex-1 flex items-center justify-center">
        <svg
          viewBox={`0 0 ${size} ${size}`}
          className="w-full max-w-[360px] h-auto cursor-crosshair select-none"
          role="img"
          aria-label="2D Phase space attractor plot of Conscious vs Unconscious weight"
        >
          {/* Coordinate Grid */}
          {ticks.map((val, i) => (
            <g key={i}>
              <line
                x1={pad.left}
                y1={mapY(val)}
                x2={size - pad.right}
                y2={mapY(val)}
                className="stroke-slate-200/80 dark:stroke-slate-800"
                strokeWidth={1}
              />
              <line
                x1={mapX(val)}
                y1={pad.top}
                x2={mapX(val)}
                y2={size - pad.bottom}
                className="stroke-slate-200/80 dark:stroke-slate-800"
                strokeWidth={1}
              />
              <text
                x={pad.left - 8}
                y={mapY(val) + 3}
                textAnchor="end"
                className="fill-slate-400 font-mono text-[10px]"
              >
                {val.toFixed(2)}
              </text>
              <text
                x={mapX(val)}
                y={size - pad.bottom + 14}
                textAnchor="middle"
                className="fill-slate-400 font-mono text-[10px]"
              >
                {val.toFixed(2)}
              </text>
            </g>
          ))}

          {/* C = U Equilibrium Diagonal */}
          <line
            x1={mapX(0)}
            y1={mapY(0)}
            x2={mapX(domainMax)}
            y2={mapY(domainMax)}
            className="stroke-slate-300 dark:stroke-slate-700"
            strokeWidth={1}
            strokeDasharray="4 4"
          />
          <text
            x={mapX(domainMax * 0.84)}
            y={mapY(domainMax * 0.88)}
            className="fill-slate-400 font-mono text-[9px]"
          >
            C = U
          </text>

          {/* 1/PHI Harmonic Guide Line: C = U / PHI => U = C * PHI */}
          <line
            x1={mapX(0)}
            y1={mapY(0)}
            x2={mapX(domainMax / PHI)}
            y2={mapY(domainMax)}
            className="stroke-amber-400/50 dark:stroke-amber-500/35"
            strokeWidth={1}
            strokeDasharray="2 3"
          />

          {/* Full Faint Orbit */}
          <path
            d={fullOrbit}
            fill="none"
            className="stroke-slate-300 dark:stroke-slate-700"
            strokeWidth={1.5}
          />

          {/* Active Orbit Up to Current Step */}
          <path
            d={activeOrbit}
            fill="none"
            className="stroke-sky-600 dark:stroke-sky-400"
            strokeWidth={2}
          />

          {/* Step Nodes */}
          {states.map((s, idx) => {
            const cx = mapX(s.consciousWeight);
            const cy = mapY(s.unconsciousWeight);
            const isSelected = idx === activeIndex;
            const isPast = idx <= activeIndex;
            return (
              <g
                key={s.step}
                onClick={() => onSelectIndex(idx)}
                className="cursor-pointer"
              >
                <circle
                  cx={cx}
                  cy={cy}
                  r={isSelected ? 6 : s.isFibonacciNode ? 4 : 2.5}
                  className={
                    isSelected
                      ? "fill-amber-500 stroke-white dark:stroke-slate-900"
                      : s.isFibonacciNode && isPast
                        ? "fill-indigo-500 stroke-white dark:stroke-slate-900"
                        : isPast
                          ? "fill-sky-600/80 dark:fill-sky-400/80"
                          : "fill-slate-300 dark:fill-slate-700"
                  }
                  strokeWidth={isSelected ? 2 : 1}
                />
                {(s.isFibonacciNode || isSelected) && (
                  <text
                    x={cx + 7}
                    y={cy - 6}
                    className={`font-mono text-[9px] ${
                      isSelected
                        ? "fill-slate-900 dark:fill-slate-100 font-semibold"
                        : "fill-slate-500 dark:fill-slate-400"
                    }`}
                  >
                    t{s.step}
                  </text>
                )}
              </g>
            );
          })}

          {/* Axis Labels */}
          <text
            x={pad.left + plot / 2}
            y={size - 8}
            textAnchor="middle"
            className="fill-slate-600 dark:fill-slate-400 font-mono text-[11px]"
          >
            Conscious Weight (C)
          </text>
          <text
            x={14}
            y={pad.top + plot / 2}
            textAnchor="middle"
            transform={`rotate(-90 14 ${pad.top + plot / 2})`}
            className="fill-slate-600 dark:fill-slate-400 font-mono text-[11px]"
          >
            Unconscious Weight (U)
          </text>
        </svg>
      </div>
    </section>
  );
};
