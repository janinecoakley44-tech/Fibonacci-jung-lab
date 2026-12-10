import { PHI, type JungianPhaseState } from "./fibonacciJung";

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === "suspended") {
    void sharedAudioCtx.resume();
  }
  return sharedAudioCtx;
}

export function playStepTone(
  state: JungianPhaseState,
  baseFreq = 220,
  durationSec = 0.24
): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.exponentialRampToValueAtTime(0.14, now + 0.025);
  master.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
  master.connect(ctx.destination);

  // Conscious oscillator (left channel bias, pure sine)
  const oscC = ctx.createOscillator();
  const gainC = ctx.createGain();
  oscC.type = "sine";
  const freqC = baseFreq * (0.75 + Math.min(2.0, state.consciousWeight) * 0.75);
  oscC.frequency.setValueAtTime(freqC, now);
  gainC.gain.setValueAtTime(0.45, now);
  oscC.connect(gainC);
  gainC.connect(master);

  // Unconscious oscillator (golden-ratio harmonic, warm triangle)
  const oscU = ctx.createOscillator();
  const gainU = ctx.createGain();
  oscU.type = "triangle";
  const freqU =
    baseFreq * PHI * (0.65 + Math.min(2.0, state.unconsciousWeight) * 0.65);
  oscU.frequency.setValueAtTime(freqU, now);
  gainU.gain.setValueAtTime(0.32, now);
  oscU.connect(gainU);
  gainU.connect(master);

  // Fibonacci resonance shimmer chime when near a checkpoint
  if (state.resonancePeak > 0.45) {
    const oscR = ctx.createOscillator();
    const gainR = ctx.createGain();
    oscR.type = "sine";
    oscR.frequency.setValueAtTime(
      baseFreq * PHI * PHI * (0.9 + state.synthesisScore * 0.2),
      now
    );
    gainR.gain.setValueAtTime(0.22 * state.resonancePeak, now);
    oscR.connect(gainR);
    gainR.connect(master);
    oscR.start(now);
    oscR.stop(now + durationSec + 0.05);
  }

  oscC.start(now);
  oscU.start(now);
  oscC.stop(now + durationSec + 0.02);
  oscU.stop(now + durationSec + 0.02);
}

export function buildTrajectoryWavBlob(
  states: JungianPhaseState[],
  baseFreq = 220,
  stepSec = 0.28
): Blob {
  const sampleRate = 44100;
  const numChannels = 2;
  const stepSamples = Math.floor(sampleRate * stepSec);
  const totalSamples = Math.max(1, states.length * stepSamples);
  const dataLength = totalSamples * numChannels * 2;
  const buffer = new ArrayBuffer(44 + dataLength);
  const view = new DataView(buffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  // RIFF header
  writeString(0, "RIFF");
  view.setUint32(4, 36 + dataLength, true);
  writeString(8, "WAVE");
  writeString(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true);
  writeString(36, "data");
  view.setUint32(40, dataLength, true);

  let phaseC = 0;
  let phaseU = 0;
  let phaseR = 0;
  let writeOffset = 44;

  for (let sIdx = 0; sIdx < states.length; sIdx++) {
    const state = states[sIdx];
    const freqC = baseFreq * (0.75 + Math.min(2.0, state.consciousWeight) * 0.75);
    const freqU =
      baseFreq * PHI * (0.65 + Math.min(2.0, state.unconsciousWeight) * 0.65);
    const freqR = baseFreq * PHI * PHI * (0.9 + state.synthesisScore * 0.2);

    const dPhaseC = (2 * Math.PI * freqC) / sampleRate;
    const dPhaseU = (2 * Math.PI * freqU) / sampleRate;
    const dPhaseR = (2 * Math.PI * freqR) / sampleRate;

    for (let i = 0; i < stepSamples; i++) {
      const tNorm = i / stepSamples;
      // Smooth Hann-like step envelope
      const env = Math.sin(Math.PI * tNorm) ** 0.65;

      const sigC = Math.sin(phaseC) * 0.45;
      // Soft triangle approximation for unconscious tone
      const triPhase = (phaseU / (2 * Math.PI)) % 1;
      const sigU = (4 * Math.abs(triPhase - 0.5) - 1) * 0.28;
      const sigR =
        state.resonancePeak > 0.35
          ? Math.sin(phaseR) * 0.22 * state.resonancePeak
          : 0;

      const left = Math.max(-0.95, Math.min(0.95, (sigC + sigR * 0.6 + sigU * 0.4) * env));
      const right = Math.max(-0.95, Math.min(0.95, (sigU + sigR * 0.6 + sigC * 0.4) * env));

      view.setInt16(writeOffset, Math.round(left * 32767), true);
      view.setInt16(writeOffset + 2, Math.round(right * 32767), true);
      writeOffset += 4;

      phaseC += dPhaseC;
      phaseU += dPhaseU;
      phaseR += dPhaseR;
    }
  }

  return new Blob([buffer], { type: "audio/wav" });
}

export function speakPhaseText(text: string, onEnd?: () => void): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return false;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 0.98;
  utterance.pitch = 1.0;
  if (onEnd) {
    utterance.onend = onEnd;
    utterance.onerror = onEnd;
  }
  window.speechSynthesis.speak(utterance);
  return true;
}

export function stopSpeaking(): void {
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}
