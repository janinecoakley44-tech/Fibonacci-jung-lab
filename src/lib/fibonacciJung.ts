export const PHI = (1 + Math.sqrt(5)) / 2;

export function round4(value: number): number {
  return Math.round(value * 10000) / 10000;
}

export function fibonacciUpTo(limit: number): number[] {
  const safeLimit = Math.max(1, Math.floor(limit));
  const seq: number[] = [1, 1];
  while (seq[seq.length - 1] + seq[seq.length - 2] <= safeLimit) {
    seq.push(seq[seq.length - 1] + seq[seq.length - 2]);
  }
  return Array.from(new Set(seq));
}

export interface JungianPhaseState {
  step: number;
  consciousWeight: number;
  unconsciousWeight: number;
  synthesisScore: number;
  resonancePeak: number;
  externalCue: number;
  nearestFibonacci: number;
  distanceToFibonacci: number;
  isFibonacciNode: boolean;
}

export type SteppingMode = "continuous" | "fibonacci";

export type CuePresetId =
  | "reference"
  | "fibonacci_pulses"
  | "shadow_surge"
  | "autonomous_decay"
  | "custom";

export interface SimulationConfig {
  horizon: number;
  bandwidth: number;
  initialConscious: number;
  initialUnconscious: number;
  steppingMode: SteppingMode;
  preset: CuePresetId;
  customCues: Record<number, number>;
}

export class FibonacciJungModel {
  public readonly horizon: number;
  public readonly bandwidth: number;
  public readonly fibList: number[];
  public readonly fibSet: Set<number>;

  constructor(horizon = 89, bandwidth = 0.65) {
    this.horizon = Math.max(2, Math.floor(horizon));
    this.bandwidth = Math.max(0.05, bandwidth);
    this.fibList = fibonacciUpTo(this.horizon);
    this.fibSet = new Set(this.fibList);
  }

  public stepTransition(
    step: number,
    prevConscious: number,
    prevUnconscious: number,
    externalCue = 0.0
  ): JungianPhaseState {
    // Recursive synthesis inspired by Jung's transcendent function
    const rawSynthesis = (prevConscious + prevUnconscious) / PHI;
    const conscious = round4(prevConscious * 0.618 + rawSynthesis * 0.382);
    const unconscious = round4(
      (prevUnconscious + externalCue) * 0.618 + rawSynthesis * 0.382
    );

    // Gaussian resonance near Fibonacci checkpoints
    let nearestFib = this.fibList[0] ?? 1;
    let minDist = Math.abs(step - nearestFib);
    for (const f of this.fibList) {
      const d = Math.abs(step - f);
      if (d < minDist) {
        minDist = d;
        nearestFib = f;
      }
    }

    const resonance = round4(
      Math.exp(-(minDist ** 2) / (2 * this.bandwidth ** 2))
    );

    return {
      step,
      consciousWeight: conscious,
      unconsciousWeight: unconscious,
      synthesisScore: round4(rawSynthesis),
      resonancePeak: resonance,
      externalCue: round4(externalCue),
      nearestFibonacci: nearestFib,
      distanceToFibonacci: minDist,
      isFibonacciNode: this.fibSet.has(step),
    };
  }
}

export function getCueForPreset(
  preset: CuePresetId,
  step: number,
  fibSet: Set<number>,
  customCues: Record<number, number>
): number {
  if (preset === "custom") {
    return customCues[step] ?? 0;
  }
  if (preset === "reference") {
    return step === 8 || step === 13 ? 0.25 : 0.05;
  }
  if (preset === "fibonacci_pulses") {
    return fibSet.has(step) && step >= 5 ? 0.3 : 0.0;
  }
  if (preset === "shadow_surge") {
    return step >= 8 && step <= 13 ? 0.35 : 0.02;
  }
  return 0.0;
}

export function runSimulation(config: SimulationConfig): {
  model: FibonacciJungModel;
  states: JungianPhaseState[];
  steps: number[];
} {
  const model = new FibonacciJungModel(config.horizon, config.bandwidth);
  const steps =
    config.steppingMode === "fibonacci"
      ? model.fibList
      : Array.from({ length: model.horizon }, (_, idx) => idx + 1);

  const states: JungianPhaseState[] = [];
  let c = config.initialConscious;
  let u = config.initialUnconscious;

  for (const t of steps) {
    const cue = getCueForPreset(config.preset, t, model.fibSet, config.customCues);
    const nextState = model.stepTransition(t, c, u, cue);
    c = nextState.consciousWeight;
    u = nextState.unconsciousWeight;
    states.push(nextState);
  }

  return { model, states, steps };
}

export interface SimulationSummary {
  finalConscious: number;
  finalUnconscious: number;
  finalSynthesis: number;
  finalRatio: number;
  convergenceDelta: number;
  peakSynthesis: number;
  peakSynthesisStep: number;
  meanResonance: number;
  totalCueEnergy: number;
  dominantPole: "Conscious" | "Unconscious" | "Balanced";
}

export function summarizeSimulation(states: JungianPhaseState[]): SimulationSummary {
  if (states.length === 0) {
    return {
      finalConscious: 0,
      finalUnconscious: 0,
      finalSynthesis: 0,
      finalRatio: 1,
      convergenceDelta: 0,
      peakSynthesis: 0,
      peakSynthesisStep: 1,
      meanResonance: 0,
      totalCueEnergy: 0,
      dominantPole: "Balanced",
    };
  }

  const last = states[states.length - 1];
  let peakSynthesis = states[0].synthesisScore;
  let peakSynthesisStep = states[0].step;
  let resonanceSum = 0;
  let cueSum = 0;

  for (const s of states) {
    if (s.synthesisScore > peakSynthesis) {
      peakSynthesis = s.synthesisScore;
      peakSynthesisStep = s.step;
    }
    resonanceSum += s.resonancePeak;
    cueSum += s.externalCue;
  }

  const delta = round4(Math.abs(last.consciousWeight - last.unconsciousWeight));
  const dominantPole: SimulationSummary["dominantPole"] =
    delta < 0.015
      ? "Balanced"
      : last.consciousWeight > last.unconsciousWeight
        ? "Conscious"
        : "Unconscious";

  return {
    finalConscious: last.consciousWeight,
    finalUnconscious: last.unconsciousWeight,
    finalSynthesis: last.synthesisScore,
    finalRatio:
      last.unconsciousWeight > 0.0001
        ? round4(last.consciousWeight / last.unconsciousWeight)
        : 0,
    convergenceDelta: delta,
    peakSynthesis: round4(peakSynthesis),
    peakSynthesisStep,
    meanResonance: round4(resonanceSum / states.length),
    totalCueEnergy: round4(cueSum),
    dominantPole,
  };
}
