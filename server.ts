import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Initialize Gemini AI client
  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });

  // AI assistant math explanation / solver route
  app.post("/api/gemini/explain", async (req: express.Request, res: express.Response) => {
    try {
      const { expression, result, query, history, mode } = req.body;
      
      let prompt = "";
      if (mode === 'explain') {
        prompt = `You are an expert math teacher and a digital version of a classic Casio Scientific Calculator manual.
Explain the following calculation step-by-step:
Expression entered: "${expression}"
Result obtained: "${result}"

Please do the following:
1. Explain what each operator or function does (e.g. sin, cos, factorials, powers, matrix operations, statistical modes).
2. Show the mathematical intermediate values (for example, if sin(30) is involved, calculate its step-by-step resolution).
3. Confirm how the final value of "${result}" is reached under standard calculation priorities (PEMDAS / BODMAS) and explain if degree or radian mode changes the result.
Ensure your response is highly pedagogical, clean, formatted in nice clear Markdown elements. Keep it encouraging but direct.`;
      } else if (mode === 'solve') {
        prompt = `You are an advanced AI math advisor built into a professional scientific calculator.
Solve the following mathematical question, algebra equation, limit, derivative, or calculus integration step-by-step:
"${query}"

Please provide.
- **Problem analysis**: Identify the type of problem and relevant formulas or algebraic laws (e.g., quadratic formula, integration by parts, trigonometric identities).
- **Step-by-step resolution**: Provide a sequential derivation with brief annotations explaining each step.
- **Final solution**: State the final resolved value or expression clearly in a callout block.
Ensure all mathematical syntax uses standard notation. Formulate the response in elegant Markdown.`;
      } else {
        prompt = `You are a STEM education tutor and scientific calculator assistant.
Answer the following user query about mathematical principles, study tips, or calculator usage:
"${query}"

Be informative, precise, and use lists or tables to format variables/constants. Frame the answer with beautiful Markdown styling.`;
      }

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
      });

      res.json({ text: response.text });
    } catch (error: any) {
      console.error("Gemini API error:", error);
      res.status(500).json({ error: error.message || "Failed to call Gemini AI." });
    }
  });

  // Real API integration for currency exchange rates proxy
  app.get("/api/currency-rates", async (req: express.Request, res: express.Response) => {
    try {
      const url = "https://open.er-api.com/v6/latest/USD";
      const fetchRes = await fetch(url);
      if (!fetchRes.ok) {
        throw new Error("Unable to fetch live rates");
      }
      const data = await fetchRes.json();
      res.json(data);
    } catch (err) {
      console.warn("Using offline fallback exchange rates for currency conversion:", err);
      // High-quality offline fallback rates relative to USD in 2026
      res.json({
        result: "fallback",
        rates: {
          USD: 1.0,
          EUR: 0.92,
          GBP: 0.79,
          JPY: 155.0,
          INR: 83.5,
          AUD: 1.51,
          CAD: 1.37,
          CHF: 0.89,
          CNY: 7.25,
          SGD: 1.35
        }
      });
    }
  });

  // Vite development middleware vs production static server
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: express.Request, res: express.Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
