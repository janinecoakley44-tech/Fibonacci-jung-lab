import React, { useState } from "react";
import { Copy, Check } from "lucide-react";

const PYTHON_SOURCE = `import math
from dataclasses import dataclass

PHI = (1 + math.sqrt(5)) / 2

def fibonacci_up_to(limit: int) -> list[int]:
    seq = [1, 1]
    while seq[-1] + seq[-2] <= limit:
        seq.append(seq[-1] + seq[-2])
    return seq

@dataclass
class JungianPhaseState:
    step: int
    conscious_weight: float
    unconscious_weight: float
    synthesis_score: float
    resonance_peak: float

class FibonacciJungModel:
    def __init__(self, horizon: int = 89, bandwidth: float = 0.65):
        self.horizon = horizon
        self.bandwidth = bandwidth
        self.fib_nodes = set(fibonacci_up_to(horizon))

    def step_transition(
        self,
        step: int,
        prev_conscious: float,
        prev_unconscious: float,
        external_cue: float = 0.0,
    ) -> JungianPhaseState:
        raw_synthesis = (prev_conscious + prev_unconscious) / PHI
        conscious = round((prev_conscious * 0.618 + raw_synthesis * 0.382), 4)
        unconscious = round(((prev_unconscious + external_cue) * 0.618 + raw_synthesis * 0.382), 4)
        nearest_fib = min(self.fib_nodes, key=lambda f: abs(f - step))
        dist = abs(step - nearest_fib)
        resonance = round(math.exp(-(dist ** 2) / (2 * (self.bandwidth ** 2))), 4)
        return JungianPhaseState(
            step=step,
            conscious_weight=conscious,
            unconscious_weight=unconscious,
            synthesis_score=round(raw_synthesis, 4),
            resonance_peak=resonance,
        )`;

export const ModelSpecPanel: React.FC = () => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(PYTHON_SOURCE);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <section
      id="model-spec"
      className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-slate-100 dark:border-slate-800/80">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Mathematical Specification & Reference Model
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Golden ratio synthesis coupling (0.618 / 0.382) with Gaussian checkpoint resonance
          </p>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="px-3 py-1.5 text-xs font-medium rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors flex items-center gap-1.5 whitespace-nowrap"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? "Copied Python" : "Copy Python Model"}
        </button>
      </div>

      <div className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-3 text-sm text-slate-700 dark:text-slate-300">
          <div className="p-3 rounded bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 font-mono text-xs space-y-2">
            <div>Φ = (1 + √5) / 2 ≈ 1.618034</div>
            <div>S_t = (C_(t-1) + U_(t-1)) / Φ</div>
            <div>C_t = 0.618 · C_(t-1) + 0.382 · S_t</div>
            <div>U_t = 0.618 · (U_(t-1) + cue_t) + 0.382 · S_t</div>
            <div>R_t = exp( -|t - F_nearest|² / (2 · σ²) )</div>
          </div>
          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            Because 1/Φ ≈ 0.6180 and 1 − 1/Φ ≈ 0.3820, each state transition contracts conscious and unconscious weights toward a shared transcendent equilibrium while amplifying unconscious perturbations proportionally to external cues. Resonance peaks at 1.0000 whenever step t coincides with a Fibonacci checkpoint node.
          </p>
        </div>

        <pre className="p-3.5 rounded bg-slate-950 text-slate-100 text-[11px] leading-relaxed overflow-x-auto border border-slate-800 max-h-64">
          <code>{PYTHON_SOURCE}</code>
        </pre>
      </div>
    </section>
  );
};
