import React, { useState } from "react";
import { Volume2, Square, ArrowUpRight, Loader2 } from "lucide-react";
import { speakPhaseText, stopSpeaking } from "../lib/sonification";

export interface TrajectoryAnalysis {
  regimeSummary: string;
  fibonacciAlignment: string;
  transcendentSynthesis: string;
  keyInflectionStep: number;
  recommendedNextExperiment: string;
}

interface AnalysisPanelProps {
  analysis: TrajectoryAnalysis | null;
  loading: boolean;
  error: string | null;
  onRunAnalysis: () => void;
  onJumpToStep: (step: number) => void;
}

export const AnalysisPanel: React.FC<AnalysisPanelProps> = ({
  analysis,
  loading,
  error,
  onRunAnalysis,
  onJumpToStep,
}) => {
  const [speaking, setSpeaking] = useState(false);

  const handleToggleSpeech = () => {
    if (!analysis) return;
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    const text = `${analysis.regimeSummary} ${analysis.fibonacciAlignment} ${analysis.transcendentSynthesis} Recommended next experiment: ${analysis.recommendedNextExperiment}`;
    const started = speakPhaseText(text, () => setSpeaking(false));
    if (started) {
      setSpeaking(true);
    }
  };

  return (
    <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg p-5">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-slate-100 dark:border-slate-800/80">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Analytical Psychology & Regime Interpretation
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Synthesizes conscious-unconscious convergence and Fibonacci checkpoint alignment from the active run
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {analysis && (
            <button
              type="button"
              onClick={handleToggleSpeech}
              className="px-3 py-1.5 text-xs font-medium rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors flex items-center gap-1.5 whitespace-nowrap"
            >
              {speaking ? (
                <>
                  <Square className="w-3.5 h-3.5" />
                  Stop Voice
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5" />
                  Speak Brief
                </>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={onRunAnalysis}
            disabled={loading}
            className="px-3.5 py-1.5 text-xs font-medium rounded bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-60 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 transition-colors flex items-center gap-1.5 whitespace-nowrap"
          >
            {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {loading ? "Analyzing Run..." : analysis ? "Refresh Analysis" : "Analyze Trajectory"}
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 p-3.5 rounded border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-800 dark:text-rose-200"
        >
          <span className="font-semibold">Analysis Error: </span>
          {error}
        </div>
      )}

      {!analysis && !loading && !error && (
        <div className="mt-4 py-6 px-4 rounded bg-slate-50 dark:bg-slate-900/50 border border-dashed border-slate-200 dark:border-slate-800 text-center">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Adjust horizon, Gaussian bandwidth, or cue impulses, then run an analytical interpretation of the simulated phase trajectory.
          </p>
        </div>
      )}

      {analysis && (
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div>
              <h4 className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Equilibrium & Dominance Regime
              </h4>
              <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                {analysis.regimeSummary}
              </p>
            </div>
            <div>
              <h4 className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Fibonacci Checkpoint Alignment
              </h4>
              <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                {analysis.fibonacciAlignment}
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <h4 className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Transcendent Function Reading
                </h4>
                <button
                  type="button"
                  onClick={() => onJumpToStep(analysis.keyInflectionStep)}
                  className="text-xs font-mono text-sky-700 dark:text-sky-300 hover:underline flex items-center gap-1 whitespace-nowrap"
                >
                  Inspect inflection t={analysis.keyInflectionStep}
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                {analysis.transcendentSynthesis}
              </p>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
              <h4 className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Suggested Next Experiment
              </h4>
              <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {analysis.recommendedNextExperiment}
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
