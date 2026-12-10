import { useEffect, useMemo, useRef, useState } from "react";
import {
  Play,
  Pause,
  SkipForward,
  RotateCcw,
  Volume2,
  VolumeX,
  Download,
  Sun,
  Moon,
  Speech,
} from "lucide-react";
import {
  type CuePresetId,
  type SimulationConfig,
  type SteppingMode,
  getCueForPreset,
  runSimulation,
  summarizeSimulation,
} from "./lib/fibonacciJung";
import {
  buildTrajectoryWavBlob,
  playStepTone,
  speakPhaseText,
} from "./lib/sonification";
import { TrajectoryChart } from "./components/TrajectoryChart";
import { PhasePortraitChart } from "./components/PhasePortraitChart";
import { CueSequencer } from "./components/CueSequencer";
import {
  AnalysisPanel,
  type TrajectoryAnalysis,
} from "./components/AnalysisPanel";
import { StateLedger } from "./components/StateLedger";
import { ModelSpecPanel } from "./components/ModelSpecPanel";

const PRESET_OPTIONS: { id: CuePresetId; label: string }[] = [
  { id: "reference", label: "Reference (8, 13)" },
  { id: "fibonacci_pulses", label: "Fibonacci Pulses" },
  { id: "shadow_surge", label: "Shadow Surge" },
  { id: "autonomous_decay", label: "Autonomous Decay" },
  { id: "custom", label: "Custom Cues" },
];

export default function App() {
  const [darkMode, setDarkMode] = useState(false);
  const [config, setConfig] = useState<SimulationConfig>({
    horizon: 34,
    bandwidth: 0.65,
    initialConscious: 0.5,
    initialUnconscious: 0.5,
    steppingMode: "fibonacci",
    preset: "reference",
    customCues: {},
  });

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [sonifyEnabled, setSonifyEnabled] = useState(true);
  const [baseFreq, setBaseFreq] = useState(220);

  const [analysis, setAnalysis] = useState<TrajectoryAnalysis | null>(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [darkMode]);

  const { model, states } = useMemo(() => runSimulation(config), [config]);
  const summary = useMemo(() => summarizeSimulation(states), [states]);

  // Keep activeIndex in bounds when horizon or steppingMode changes
  useEffect(() => {
    if (activeIndex >= states.length) {
      setActiveIndex(Math.max(0, states.length - 1));
    }
  }, [states.length, activeIndex]);

  // Playback loop
  useEffect(() => {
    if (!isPlaying) {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    timerRef.current = window.setInterval(() => {
      setActiveIndex((prev) => {
        const next = prev + 1;
        if (next >= states.length) {
          setIsPlaying(false);
          return prev;
        }
        if (sonifyEnabled && states[next]) {
          playStepTone(states[next], baseFreq);
        }
        return next;
      });
    }, 340);

    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isPlaying, states, sonifyEnabled, baseFreq]);

  const activeState = states[activeIndex] ?? states[0];

  const handleSelectIndex = (idx: number) => {
    const bounded = Math.max(0, Math.min(states.length - 1, idx));
    setActiveIndex(bounded);
    if (sonifyEnabled && states[bounded]) {
      playStepTone(states[bounded], baseFreq);
    }
  };

  const handlePlayToggle = () => {
    if (!isPlaying && activeIndex >= states.length - 1) {
      setActiveIndex(0);
      if (sonifyEnabled && states[0]) {
        playStepTone(states[0], baseFreq);
      }
    } else if (!isPlaying && sonifyEnabled && activeState) {
      playStepTone(activeState, baseFreq);
    }
    setIsPlaying((p) => !p);
  };

  const handleStepForward = () => {
    setIsPlaying(false);
    const next = activeIndex + 1 >= states.length ? 0 : activeIndex + 1;
    handleSelectIndex(next);
  };

  const handleReset = () => {
    setIsPlaying(false);
    setActiveIndex(0);
  };

  const handlePresetChange = (presetId: CuePresetId) => {
    if (presetId === "custom" && config.preset !== "custom") {
      // Seed custom map from current preset values
      const seeded: Record<number, number> = {};
      for (const s of states) {
        seeded[s.step] = getCueForPreset(config.preset, s.step, model.fibSet, config.customCues);
      }
      setConfig((prev) => ({ ...prev, preset: "custom", customCues: seeded }));
      return;
    }
    setConfig((prev) => ({ ...prev, preset: presetId }));
  };

  const handleUpdateCue = (step: number, value: number) => {
    setConfig((prev) => {
      const nextCustom: Record<number, number> =
        prev.preset === "custom" ? { ...prev.customCues } : {};
      if (prev.preset !== "custom") {
        for (const s of states) {
          nextCustom[s.step] = s.externalCue;
        }
      }
      nextCustom[step] = value;
      return {
        ...prev,
        preset: "custom",
        customCues: nextCustom,
      };
    });
  };

  const handleExportWav = () => {
    if (states.length === 0) return;
    const wavBlob = buildTrajectoryWavBlob(states, baseFreq);
    const url = URL.createObjectURL(wavBlob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `fibonacci-jung-h${config.horizon}.wav`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSpeakActiveState = () => {
    if (!activeState) return;
    const speech = `Step ${activeState.step}. Conscious weight ${activeState.consciousWeight.toFixed(
      3
    )}. Unconscious weight ${activeState.unconsciousWeight.toFixed(
      3
    )}. Transcendent synthesis ${activeState.synthesisScore.toFixed(
      3
    )}. Resonance peak ${activeState.resonancePeak.toFixed(3)}.`;
    speakPhaseText(speech);
  };

  const handleRunAnalysis = async () => {
    setAnalysisLoading(true);
    setAnalysisError(null);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          horizon: config.horizon,
          bandwidth: config.bandwidth,
          initialConscious: config.initialConscious,
          initialUnconscious: config.initialUnconscious,
          steppingMode: config.steppingMode,
          states,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `Request failed with status ${res.status}`);
      }
      setAnalysis(data as TrajectoryAnalysis);
    } catch (err: unknown) {
      setAnalysisError(
        err instanceof Error ? err.message : "Failed to analyze trajectory."
      );
    } finally {
      setAnalysisLoading(false);
    }
  };

  const handleJumpToStep = (stepNumber: number) => {
    let bestIdx = 0;
    let bestDist = Infinity;
    states.forEach((s, idx) => {
      const d = Math.abs(s.step - stepNumber);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = idx;
      }
    });
    handleSelectIndex(bestIdx);
    document.getElementById("trajectory")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B0E17] text-[#0F172A] dark:text-[#F1F5F9]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]">
        <div className="max-w-[1440px] mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <a
            href="#trajectory"
            className="font-display text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
          >
            Jungian Fibonacci Lab
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a
              href="#trajectory"
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Trajectory
            </a>
            <a
              href="#phase-portrait"
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Phase Portrait
            </a>
            <a
              href="#state-ledger"
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              State Ledger
            </a>
            <a
              href="#model-spec"
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Model Spec
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleRunAnalysis}
              disabled={analysisLoading}
              className="px-4 py-2 text-xs font-semibold rounded-md bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-60 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0"
            >
              {analysisLoading ? "Analyzing..." : "Analyze Trajectory"}
            </button>
          </div>
        </div>
      </header>

      {/* Workspace Telemetry & Transport Toolbar */}
      <div className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-[#0E1320]">
        <div className="max-w-[1440px] mx-auto px-6 py-2.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePlayToggle}
              className="px-3 py-1.5 text-xs font-medium rounded bg-sky-600 text-white hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 transition-colors flex items-center gap-1.5 whitespace-nowrap"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {isPlaying ? "Pause" : "Play"}
            </button>
            <button
              type="button"
              onClick={handleStepForward}
              className="px-3 py-1.5 text-xs font-medium rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-1.5 whitespace-nowrap"
            >
              <SkipForward className="w-3.5 h-3.5" />
              Step
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="px-3 py-1.5 text-xs font-medium rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-1.5 whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400 ml-2">
              {activeIndex + 1} / {states.length} · Pole: {summary.dominantPole}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSonifyEnabled((s) => !s)}
              className={`px-3 py-1.5 text-xs font-medium rounded border transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                sonifyEnabled
                  ? "border-sky-600/40 bg-sky-50 text-sky-800 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-500/40"
                  : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300"
              }`}
            >
              {sonifyEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              {sonifyEnabled ? "Audio On" : "Audio Muted"}
            </button>
            <button
              type="button"
              onClick={handleSpeakActiveState}
              className="px-3 py-1.5 text-xs font-medium rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-1.5 whitespace-nowrap"
            >
              <Speech className="w-3.5 h-3.5" />
              Speak State
            </button>
            <button
              type="button"
              onClick={handleExportWav}
              className="px-3 py-1.5 text-xs font-medium rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-1.5 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Export WAV
            </button>
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
              className="px-2.5 py-1.5 text-xs font-medium rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-1.5 whitespace-nowrap"
            >
              {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              {darkMode ? "Light" : "Dark"}
            </button>
          </div>
        </div>
      </div>

      {/* Main Split Scientific Console */}
      <main className="max-w-[1440px] mx-auto px-6 py-6 grid grid-cols-1 lg:grid-cols-[330px_1fr] gap-6 items-start">
        {/* Left Control & Parameter Column */}
        <aside className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-6 lg:sticky lg:top-6">
          <div>
            <h1 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100 leading-snug">
              Transcendent Function Simulator
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              Calibrate golden-ratio coupling horizon, Gaussian checkpoint bandwidth, and external unconscious cues.
            </p>
          </div>

          {/* Stepping Mode Segmented Control */}
          <div className="space-y-2">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
              Time Stepping Mode
            </span>
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-md border border-slate-200/70 dark:border-slate-800">
              {(["fibonacci", "continuous"] as SteppingMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setConfig((prev) => ({ ...prev, steppingMode: mode }))}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                    config.steppingMode === mode
                      ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                  }`}
                >
                  {mode === "fibonacci" ? "Fibonacci Nodes" : "Continuous 1..N"}
                </button>
              ))}
            </div>
          </div>

          {/* Model Parameter Sliders */}
          <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <label htmlFor="horizon-slider" className="font-medium text-slate-700 dark:text-slate-300">
                  Horizon (N steps)
                </label>
                <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                  {config.horizon}
                </span>
              </div>
              <input
                id="horizon-slider"
                type="range"
                min={13}
                max={89}
                step={1}
                value={config.horizon}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, horizon: Number(e.target.value) }))
                }
                className="lab-slider w-full bg-slate-200 dark:bg-slate-700"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <label htmlFor="bandwidth-slider" className="font-medium text-slate-700 dark:text-slate-300">
                  Gaussian Bandwidth (σ)
                </label>
                <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                  {config.bandwidth.toFixed(2)}
                </span>
              </div>
              <input
                id="bandwidth-slider"
                type="range"
                min={0.15}
                max={2.5}
                step={0.05}
                value={config.bandwidth}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, bandwidth: Number(e.target.value) }))
                }
                className="lab-slider w-full bg-slate-200 dark:bg-slate-700"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <label htmlFor="init-c-slider" className="font-medium text-slate-700 dark:text-slate-300">
                  Initial Conscious (C₀)
                </label>
                <span className="font-mono font-semibold text-sky-700 dark:text-sky-300">
                  {config.initialConscious.toFixed(2)}
                </span>
              </div>
              <input
                id="init-c-slider"
                type="range"
                min={0.05}
                max={1.0}
                step={0.05}
                value={config.initialConscious}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    initialConscious: Number(e.target.value),
                  }))
                }
                className="lab-slider w-full bg-slate-200 dark:bg-slate-700"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <label htmlFor="init-u-slider" className="font-medium text-slate-700 dark:text-slate-300">
                  Initial Unconscious (U₀)
                </label>
                <span className="font-mono font-semibold text-amber-700 dark:text-amber-300">
                  {config.initialUnconscious.toFixed(2)}
                </span>
              </div>
              <input
                id="init-u-slider"
                type="range"
                min={0.05}
                max={1.0}
                step={0.05}
                value={config.initialUnconscious}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    initialUnconscious: Number(e.target.value),
                  }))
                }
                className="lab-slider w-full bg-slate-200 dark:bg-slate-700"
              />
            </div>
          </div>

          {/* Cue Schedule Presets */}
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
              External Cue Schedule
            </span>
            <div className="grid grid-cols-1 gap-1.5">
              {PRESET_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handlePresetChange(opt.id)}
                  className={`px-3 py-2 text-left text-xs font-medium rounded border transition-colors whitespace-nowrap ${
                    config.preset === opt.id
                      ? "bg-slate-900 text-white border-slate-900 dark:bg-sky-500 dark:text-slate-950 dark:border-sky-500"
                      : "border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Acoustic Carrier Base Frequency */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex justify-between text-xs mb-1.5">
              <label htmlFor="freq-slider" className="font-medium text-slate-700 dark:text-slate-300">
                Harmonic Root (Hz)
              </label>
              <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                {baseFreq} Hz
              </span>
            </div>
            <input
              id="freq-slider"
              type="range"
              min={110}
              max={440}
              step={10}
              value={baseFreq}
              onChange={(e) => setBaseFreq(Number(e.target.value))}
              className="lab-slider w-full bg-slate-200 dark:bg-slate-700"
            />
          </div>
        </aside>

        {/* Right Main Visualization & Analysis Stage */}
        <div className="space-y-6 min-w-0">
          {/* 4-Column Precision Telemetry Readout Strip */}
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg p-4">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Conscious Weight (C)
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-2xl font-mono font-semibold text-sky-700 dark:text-sky-300">
                  {activeState ? activeState.consciousWeight.toFixed(4) : "0.0000"}
                </span>
                <span className="text-xs font-mono text-slate-400">
                  t={activeState?.step ?? 1}
                </span>
              </div>
            </div>

            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg p-4">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Unconscious Weight (U)
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-2xl font-mono font-semibold text-amber-700 dark:text-amber-300">
                  {activeState ? activeState.unconsciousWeight.toFixed(4) : "0.0000"}
                </span>
                <span className="text-xs font-mono text-slate-400">
                  cue {activeState ? activeState.externalCue.toFixed(2) : "0.00"}
                </span>
              </div>
            </div>

            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg p-4">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Transcendent Synthesis (S)
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-2xl font-mono font-semibold text-emerald-700 dark:text-emerald-300">
                  {activeState ? activeState.synthesisScore.toFixed(4) : "0.0000"}
                </span>
                <span className="text-xs font-mono text-slate-400">
                  peak {summary.peakSynthesis.toFixed(3)}
                </span>
              </div>
            </div>

            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg p-4">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Gaussian Resonance (R)
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-2xl font-mono font-semibold text-indigo-700 dark:text-indigo-300">
                  {activeState ? activeState.resonancePeak.toFixed(4) : "0.0000"}
                </span>
                <span className="text-xs font-mono text-slate-400">
                  F{activeState?.nearestFibonacci ?? 1} (Δ{activeState?.distanceToFibonacci ?? 0})
                </span>
              </div>
            </div>
          </div>

          {/* Primary Trajectory Plot */}
          <TrajectoryChart
            states={states}
            fibList={model.fibList}
            activeIndex={activeIndex}
            onSelectIndex={handleSelectIndex}
          />

          {/* Secondary Two-Column Analysis Row */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-stretch">
            <PhasePortraitChart
              states={states}
              activeIndex={activeIndex}
              onSelectIndex={handleSelectIndex}
            />
            <CueSequencer
              states={states}
              activeIndex={activeIndex}
              onSelectIndex={handleSelectIndex}
              onUpdateCue={handleUpdateCue}
            />
          </div>

          {/* Gemini Trajectory Analysis */}
          <AnalysisPanel
            analysis={analysis}
            loading={analysisLoading}
            error={analysisError}
            onRunAnalysis={handleRunAnalysis}
            onJumpToStep={handleJumpToStep}
          />

          {/* Full Precision State Ledger */}
          <StateLedger
            states={states}
            activeIndex={activeIndex}
            onSelectIndex={handleSelectIndex}
          />

          {/* Mathematical Equations & Reference Python Snippet */}
          <ModelSpecPanel />
        </div>
      </main>
    </div>
  );
}
