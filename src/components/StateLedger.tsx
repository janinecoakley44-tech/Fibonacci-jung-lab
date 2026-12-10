import React from "react";
import { Download } from "lucide-react";
import type { JungianPhaseState } from "../lib/fibonacciJung";

interface StateLedgerProps {
  states: JungianPhaseState[];
  activeIndex: number;
  onSelectIndex: (index: number) => void;
}

export const StateLedger: React.FC<StateLedgerProps> = ({
  states,
  activeIndex,
  onSelectIndex,
}) => {
  const handleDownloadCsv = () => {
    const headers = [
      "step",
      "external_cue",
      "conscious_weight",
      "unconscious_weight",
      "synthesis_score",
      "resonance_peak",
      "nearest_fibonacci",
      "distance_to_fibonacci",
    ];
    const rows = states.map((s) =>
      [
        s.step,
        s.externalCue.toFixed(4),
        s.consciousWeight.toFixed(4),
        s.unconsciousWeight.toFixed(4),
        s.synthesisScore.toFixed(4),
        s.resonancePeak.toFixed(4),
        s.nearestFibonacci,
        s.distanceToFibonacci,
      ].join(",")
    );
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "fibonacci-jung-states.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(states, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "fibonacci-jung-states.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section
      id="state-ledger"
      className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-slate-100 dark:border-slate-800/80">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Jungian Phase State Ledger
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {states.length} computed steps · Click any row to synchronize charts
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="px-3 py-1.5 text-xs font-medium rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={handleDownloadJson}
            className="px-3 py-1.5 text-xs font-medium rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export JSON
          </button>
        </div>
      </div>

      <div className="mt-3 max-h-80 overflow-y-auto overflow-x-auto border border-slate-200 dark:border-slate-800 rounded">
        <table className="w-full text-left border-collapse">
          <thead className="sticky top-0 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            <tr>
              <th className="py-2.5 px-3">Step t</th>
              <th className="py-2.5 px-3">External Cue</th>
              <th className="py-2.5 px-3">Conscious (C)</th>
              <th className="py-2.5 px-3">Unconscious (U)</th>
              <th className="py-2.5 px-3">Synthesis (S)</th>
              <th className="py-2.5 px-3">Resonance (R)</th>
              <th className="py-2.5 px-3">Nearest Fib</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs font-mono">
            {states.map((s, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <tr
                  key={s.step}
                  onClick={() => onSelectIndex(idx)}
                  className={`cursor-pointer transition-colors ${
                    isSelected
                      ? "bg-sky-50 dark:bg-sky-950/40 text-slate-900 dark:text-slate-100"
                      : "hover:bg-slate-50 dark:hover:bg-slate-800/40 text-slate-700 dark:text-slate-300"
                  }`}
                >
                  <td className="py-2 px-3 font-semibold">
                    {s.step}
                    {s.isFibonacciNode ? " *" : ""}
                  </td>
                  <td className="py-2 px-3">{s.externalCue.toFixed(4)}</td>
                  <td className="py-2 px-3 text-sky-700 dark:text-sky-300">
                    {s.consciousWeight.toFixed(4)}
                  </td>
                  <td className="py-2 px-3 text-amber-700 dark:text-amber-300">
                    {s.unconsciousWeight.toFixed(4)}
                  </td>
                  <td className="py-2 px-3 text-emerald-700 dark:text-emerald-300">
                    {s.synthesisScore.toFixed(4)}
                  </td>
                  <td className="py-2 px-3 text-indigo-700 dark:text-indigo-300">
                    {s.resonancePeak.toFixed(4)}
                  </td>
                  <td className="py-2 px-3 text-slate-500 dark:text-slate-400">
                    F{s.nearestFibonacci} (Δ{s.distanceToFibonacci})
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
};
