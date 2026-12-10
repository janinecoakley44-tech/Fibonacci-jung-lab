import React from "react";
import type { JungianPhaseState } from "../lib/fibonacciJung";

interface CueSequencerProps {
  states: JungianPhaseState[];
  activeIndex: number;
  onSelectIndex: (index: number) => void;
  onUpdateCue: (step: number, value: number) => void;
}

export const CueSequencer: React.FC<CueSequencerProps> = ({
  states,
  activeIndex,
  onSelectIndex,
  onUpdateCue,
}) => {
  const activeState = states[activeIndex] ?? states[0];
  const maxCue = 0.6;

  return (
    <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg p-5 flex flex-col justify-between">
      <div className="flex flex-wrap items-start justify-between gap-4 pb-3 border-b border-slate-100 dark:border-slate-800/80">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            External Cue & Resonance Matrix
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Select any step bar to inspect or inject an unconscious perturbation cue
          </p>
        </div>
        {activeState && (
          <div className="text-right font-mono text-xs">
            <span className="text-slate-500 dark:text-slate-400">Step t={activeState.step} · </span>
            <span className="text-amber-700 dark:text-amber-300 font-medium">
              Cue {activeState.externalCue.toFixed(2)}
            </span>
          </div>
        )}
      </div>

      {/* Interactive Bar Matrix */}
      <div className="my-4">
        <div
          className="flex items-end gap-1 h-36 px-2 pt-4 pb-2 bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 rounded overflow-x-auto"
          role="group"
          aria-label="Step external cue bars"
        >
          {states.map((s, idx) => {
            const pct = Math.min(100, Math.max(4, (s.externalCue / maxCue) * 100));
            const isSelected = idx === activeIndex;
            return (
              <button
                key={s.step}
                type="button"
                onClick={() => onSelectIndex(idx)}
                title={`t=${s.step} | Cue=${s.externalCue.toFixed(2)} | Resonance=${s.resonancePeak.toFixed(3)}`}
                className={`group flex-1 min-w-[12px] h-full flex flex-col justify-end items-center relative focus-visible:outline-2 focus-visible:outline-sky-600 rounded-sm transition-colors ${
                  isSelected ? "bg-sky-500/10 dark:bg-sky-400/10" : "hover:bg-slate-200/50 dark:hover:bg-slate-800/50"
                }`}
              >
                {/* Resonance indicator dot at top of bar column */}
                <span
                  className={`w-1.5 h-1.5 rounded-full mb-auto mt-1 transition-opacity ${
                    s.isFibonacciNode
                      ? "bg-indigo-600 dark:bg-indigo-400 opacity-100"
                      : "bg-indigo-400/50 opacity-60"
                  }`}
                  style={{ opacity: Math.max(0.18, s.resonancePeak) }}
                />

                {/* Cue magnitude bar */}
                <div
                  className={`w-full max-w-[14px] rounded-t-sm transition-all ${
                    isSelected
                      ? "bg-sky-600 dark:bg-sky-400"
                      : s.externalCue >= 0.2
                        ? "bg-amber-500 dark:bg-amber-400"
                        : "bg-slate-300 dark:bg-slate-600"
                  }`}
                  style={{ height: `${pct}%` }}
                />

                <span
                  className={`text-[9px] font-mono mt-1 ${
                    isSelected
                      ? "text-sky-700 dark:text-sky-300 font-semibold"
                      : s.isFibonacciNode
                        ? "text-indigo-600 dark:text-indigo-400"
                        : "text-slate-400"
                  }`}
                >
                  {states.length <= 21 || s.isFibonacciNode || isSelected ? s.step : ""}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Step Cue Editor */}
      {activeState && (
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <label
              htmlFor="active-cue-slider"
              className="font-medium text-slate-700 dark:text-slate-200"
            >
              Inject Cue at Step t = {activeState.step}
              {activeState.isFibonacciNode ? " (Fibonacci Node)" : ""}
            </label>
            <span className="font-mono text-slate-900 dark:text-slate-100 font-semibold">
              {activeState.externalCue.toFixed(2)}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <input
              id="active-cue-slider"
              type="range"
              min={0}
              max={0.6}
              step={0.01}
              value={activeState.externalCue}
              onChange={(e) => onUpdateCue(activeState.step, Number(e.target.value))}
              className="lab-slider flex-1 bg-slate-200 dark:bg-slate-700"
            />
            <div className="flex items-center gap-1.5 shrink-0">
              {[0, 0.05, 0.25, 0.4].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => onUpdateCue(activeState.step, val)}
                  className={`px-2 py-1 text-[11px] font-mono rounded border transition-colors whitespace-nowrap ${
                    Math.abs(activeState.externalCue - val) < 0.005
                      ? "bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100"
                      : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  {val.toFixed(2)}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
