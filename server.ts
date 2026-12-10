import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

interface PhaseStateInput {
  step: number;
  consciousWeight: number;
  unconsciousWeight: number;
  synthesisScore: number;
  resonancePeak: number;
  externalCue: number;
  nearestFibonacci: number;
}

interface AnalyzeRequestBody {
  horizon: number;
  bandwidth: number;
  initialConscious: number;
  initialUnconscious: number;
  steppingMode: "continuous" | "fibonacci";
  states: PhaseStateInput[];
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.post("/api/analyze", async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
      res.status(500).json({
        error: "GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.",
      });
      return;
    }

    const body = req.body as AnalyzeRequestBody | undefined;
    if (!body || !Array.isArray(body.states) || body.states.length === 0) {
      res.status(400).json({ error: "Missing simulation trajectory states." });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });

    const statesSample =
      body.states.length > 40
        ? body.states.filter(
            (_, idx) =>
              idx === 0 ||
              idx === body.states.length - 1 ||
              idx % Math.ceil(body.states.length / 32) === 0 ||
              body.states[idx].externalCue > 0.05 ||
              body.states[idx].resonancePeak >= 0.99
          )
        : body.states;

    const first = body.states[0];
    const last = body.states[body.states.length - 1];
    const maxSynthesis = Math.max(...body.states.map((s) => s.synthesisScore));
    const activeCues = body.states
      .filter((s) => s.externalCue > 0)
      .map((s) => `t=${s.step}: cue=${s.externalCue.toFixed(2)} (R=${s.resonancePeak.toFixed(2)})`);

    const prompt = `Analyze this Fibonacci-Jung Transcendent Function phase transition run.

Model equations:
- PHI = (1 + sqrt(5)) / 2 ≈ 1.618034
- raw_synthesis = (C_{t-1} + U_{t-1}) / PHI
- C_t = 0.618 * C_{t-1} + 0.382 * raw_synthesis
- U_t = 0.618 * (U_{t-1} + external_cue_t) + 0.382 * raw_synthesis
- resonance_t = exp(-|t - F_nearest|^2 / (2 * bandwidth^2))

Run Configuration:
- Horizon: ${body.horizon}
- Bandwidth (sigma): ${body.bandwidth}
- Stepping Mode: ${body.steppingMode}
- Initial State: C_0=${body.initialConscious}, U_0=${body.initialUnconscious}
- First Recorded Step (t=${first.step}): C=${first.consciousWeight}, U=${first.unconsciousWeight}, S=${first.synthesisScore}, R=${first.resonancePeak}
- Final Recorded Step (t=${last.step}): C=${last.consciousWeight}, U=${last.unconsciousWeight}, S=${last.synthesisScore}, R=${last.resonancePeak}
- Peak Synthesis Score: ${maxSynthesis}
- Active External Cues: ${activeCues.slice(0, 16).join("; ") || "None"}

Sampled Trajectory:
${JSON.stringify(statesSample)}

Provide a grounded quantitative and analytical psychology interpretation.`;

    try {
      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: prompt,
        config: {
          systemInstruction:
            "You are a mathematical physicist and Jungian analytical theorist. Interpret the Fibonacci-Jung phase transition trajectory concisely with exact numeric citations from the provided run. Keep each field crisp, plain prose without markdown bullets or filler.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              regimeSummary: {
                type: Type.STRING,
                description:
                  "1-2 sentences describing conscious vs unconscious convergence, asymmetry, and final ratio.",
              },
              fibonacciAlignment: {
                type: Type.STRING,
                description:
                  "1-2 sentences analyzing how external cues aligned or collided with Fibonacci Gaussian resonance checkpoints.",
              },
              transcendentSynthesis: {
                type: Type.STRING,
                description:
                  "2-3 sentences interpreting the synthesis trajectory through Carl Jung's concept of the transcendent function bridging opposites.",
              },
              keyInflectionStep: {
                type: Type.INTEGER,
                description:
                  "The discrete step t where the most significant synthesis shift or resonant perturbation occurred.",
              },
              recommendedNextExperiment: {
                type: Type.STRING,
                description:
                  "One concrete parameter or cue adjustment to explore next in the simulator.",
              },
            },
            required: [
              "regimeSummary",
              "fibonacciAlignment",
              "transcendentSynthesis",
              "keyInflectionStep",
              "recommendedNextExperiment",
            ],
          },
        },
      });

      const rawText = (response.text ?? "{}").trim();
      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to generate trajectory analysis.";
      res.status(502).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("/{*splat}", (_req, res) => {
      const indexFile = path.join(distDir, "index.html");
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send("Build artifacts not found. Run npm run build first.");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
