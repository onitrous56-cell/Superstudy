import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_IMAGE_MIME = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
]);

interface CleanProfileContext {
  name: string;
  age: string;
  studying: string;
  institution: string;
  gradeOrMajor: string;
  unitSystem: 'metric' | 'imperial';
  hintStyle: 'socratic' | 'direct';
}

function cleanTextField(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.replace(/[\r\n\t]+/g, ' ').trim().slice(0, maxLen);
}

function extractProfileContext(body: Record<string, unknown>): CleanProfileContext {
  const rawProfile = (body?.profile ?? {}) as Record<string, unknown>;
  const rawSettings = (body?.settings ?? {}) as Record<string, unknown>;
  return {
    name: cleanTextField(rawProfile.name, 80),
    age: cleanTextField(rawProfile.age, 8),
    studying: cleanTextField(rawProfile.studying, 300),
    institution: cleanTextField(rawProfile.institution, 120),
    gradeOrMajor: cleanTextField(rawProfile.gradeOrMajor, 120),
    unitSystem: rawSettings.unitSystem === 'imperial' ? 'imperial' : 'metric',
    hintStyle: rawSettings.hintStyle === 'direct' ? 'direct' : 'socratic',
  };
}

function buildStudentContextPrompt(ctx: CleanProfileContext, fallbackLevel: string): string {
  const details: string[] = [];
  if (ctx.name) details.push(`Student Name: ${ctx.name}`);
  if (ctx.age) details.push(`Age: ${ctx.age}`);
  if (ctx.gradeOrMajor) details.push(`Grade / College / Major: ${ctx.gradeOrMajor}`);
  if (ctx.institution) details.push(`School / College: ${ctx.institution}`);
  if (ctx.studying) details.push(`Currently Studying: ${ctx.studying}`);
  details.push(`Preferred Units: ${ctx.unitSystem === 'imperial' ? 'US / Imperial (ft, lb, mph, °F) when applicable alongside standard formulas' : 'SI Metric (m, kg, s, J, °C/K)'}`);
  details.push(`Guidance Style: ${ctx.hintStyle === 'direct' ? 'Clear direct step explanations' : 'Socratic guided coaching that builds intuition'}`);

  if (details.length <= 2) {
    return `Target Level: ${fallbackLevel}`;
  }
  return `Student Profile:\n- ${details.join('\n- ')}\nAlways adapt your tone, math rigor, vocabulary, and examples to match this student's exact age, grade/major, and current studies. Do not assume university calculus or quantum mechanics if they are an 8th/9th grader, and address them naturally by first name if provided.`;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured. Please add your key in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sanitizeSvg(rawSvg: string): string {
  const trimmed = rawSvg.trim();
  const start = trimmed.indexOf('<svg');
  const end = trimmed.lastIndexOf('</svg>');
  let svg = start !== -1 && end !== -1 ? trimmed.slice(start, end + 6) : '';
  if (!svg) return '';
  svg = svg
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '');
  if (!/xmlns=/.test(svg)) {
    svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  return svg;
}

function mapGeminiError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (/API_KEY_INVALID|PERMISSION_DENIED|403|401/i.test(msg)) {
    return {
      status: 403,
      message: 'API key rejected or missing permissions. Please verify your Gemini API key in Settings > Secrets.',
    };
  }
  if (/RESOURCE_EXHAUSTED|429/i.test(msg)) {
    return {
      status: 429,
      message: 'Rate limit reached on Gemini API. Please wait a moment and try again.',
    };
  }
  if (/GEMINI_API_KEY is not configured/i.test(msg)) {
    return { status: 503, message: msg };
  }
  return { status: 500, message: msg || 'Failed to generate AI response.' };
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  // 1. Analyze uploaded question image & text prompt
  app.post('/api/ai/analyze-question', async (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const { prompt, imageBase64, mimeType, level } = body;
      const cleanPrompt = typeof prompt === 'string' ? prompt.trim().slice(0, 4000) : '';
      const cleanLevel = level === 'Grade 8–9' ? 'Grade 8–9 high school' : 'University / Engineering';
      const studentCtx = extractProfileContext(body);
      const profileGuidance = buildStudentContextPrompt(studentCtx, cleanLevel);

      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

      if (typeof imageBase64 === 'string' && imageBase64.length > 0) {
        const cleanMime = typeof mimeType === 'string' ? mimeType.toLowerCase() : 'image/png';
        if (!ALLOWED_IMAGE_MIME.has(cleanMime)) {
          res.status(400).json({ error: 'Unsupported image format. Use PNG, JPEG, WEBP, or GIF.' });
          return;
        }
        const rawB64 = imageBase64.replace(/^data:image\/[a-zA-Z+]+;base64,/, '');
        if (rawB64.length > 9_000_000) {
          res.status(400).json({ error: 'Image is too large. Please upload an image under 6 MB.' });
          return;
        }
        parts.push({
          inlineData: {
            mimeType: cleanMime === 'image/jpg' ? 'image/jpeg' : cleanMime,
            data: rawB64,
          },
        });
      }

      if (!cleanPrompt && parts.length === 0) {
        res.status(400).json({ error: 'Please provide a question prompt or upload an image of a question.' });
        return;
      }

      parts.push({
        text:
          cleanPrompt ||
          'Read the text, equations, or diagrams in this image carefully. Transcribe the problem statement, solve it clearly step by step at my level, verify units, and state the final answer.',
      });

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          systemInstruction: `You are Super Study AI, an expert personalized STEM problem solver.
${profileGuidance}

When an image of a question is attached:
1. First transcribe any text, numbers, equations, or diagram labels you read from the image under "Detected Problem".
2. Identify the core concept/formula appropriate for this student's grade or major.
3. Solve step-by-step with crystal-clear arithmetic, units, and checks.
4. Highlight the "Final Answer" clearly at the end.
Keep formatting clean using plain sections and legible math symbols.`,
        },
      });

      res.json({ answer: response.text ?? 'No response generated.' });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // 2. Generate crisp educational SVG visual diagram
  app.post('/api/ai/generate-diagram', async (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const { prompt, style, level } = body;
      const cleanPrompt = typeof prompt === 'string' ? prompt.trim().slice(0, 1500) : '';
      if (!cleanPrompt) {
        res.status(400).json({ error: 'Please describe the diagram or visual concept to generate.' });
        return;
      }
      const themeMode = style === 'light' ? 'light' : 'dark';
      const cleanLevel = level === 'Grade 8–9' ? 'Grade 8–9 high school' : 'University / Engineering';
      const studentCtx = extractProfileContext(body);
      const profileGuidance = buildStudentContextPrompt(studentCtx, cleanLevel);

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Create a detailed, geometrically accurate educational STEM SVG diagram illustrating: "${cleanPrompt}".
${profileGuidance}

Theme palette: ${themeMode === 'light' ? 'light clean slate background #F8FAFC with dark crisp #0F172A text/lines, cyan #0284C7 and amber #D97706 highlights' : 'deep obsidian #07090E background with crisp #E2E8F0 text/lines, laser cyan #06B6D4 and amber #F59E0B highlights'}.
Requirements:
- Must be valid standalone <svg viewBox="0 0 640 400" xmlns="http://www.w3.org/2000/svg">...</svg>
- Include background rect filling 0 0 640 400, clean grid or axes if appropriate, clear labels suited to the student's level, arrows, dimensions, and legend.
- Do NOT use <script>, external hrefs, or foreignObject.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING, description: 'Concise title of the generated diagram.' },
              caption: { type: Type.STRING, description: '2-sentence explanation tailored to the student.' },
              keyFormulas: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '1 to 3 relevant equations or takeaways.',
              },
              svgCode: { type: Type.STRING, description: 'Complete valid SVG markup string.' },
            },
            required: ['title', 'caption', 'keyFormulas', 'svgCode'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        title?: string;
        caption?: string;
        keyFormulas?: string[];
        svgCode?: string;
      };

      const safeSvg = sanitizeSvg(parsed.svgCode ?? '');
      if (!safeSvg) {
        res.status(502).json({ error: 'Generated diagram could not be rendered cleanly. Try rephrasing your prompt.' });
        return;
      }

      res.json({
        title: parsed.title || 'Generated STEM Visual',
        caption: parsed.caption || '',
        keyFormulas: Array.isArray(parsed.keyFormulas) ? parsed.keyFormulas.slice(0, 4) : [],
        svgCode: safeSvg,
      });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // 3. Special Step-by-Step Teacher Mode
  app.post('/api/ai/tutor', async (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const { topic, level, history, studentInput, action, imageBase64, mimeType } = body;
      const cleanTopic = typeof topic === 'string' ? topic.trim().slice(0, 2000) : '';
      const cleanInput = typeof studentInput === 'string' ? studentInput.trim().slice(0, 2000) : '';
      const cleanAction = typeof action === 'string' && ['start', 'check', 'hint', 'next', 'reveal'].includes(action) ? action : 'start';
      const cleanLevel = level === 'Grade 8–9' ? 'Grade 8–9 student' : 'University / Engineering student';
      const studentCtx = extractProfileContext(body);
      const profileGuidance = buildStudentContextPrompt(studentCtx, cleanLevel);

      const historyText = Array.isArray(history)
        ? history
            .slice(-10)
            .map((h: { role?: string; text?: string }) => `${h.role === 'teacher' ? 'Teacher' : 'Student'}: ${String(h.text ?? '').slice(0, 800)}`)
            .join('\n')
        : '';

      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
      if (typeof imageBase64 === 'string' && imageBase64.length > 0 && cleanAction === 'start') {
        const cleanMime = typeof mimeType === 'string' ? mimeType.toLowerCase() : 'image/png';
        if (ALLOWED_IMAGE_MIME.has(cleanMime)) {
          const rawB64 = imageBase64.replace(/^data:image\/[a-zA-Z+]+;base64,/, '');
          parts.push({
            inlineData: {
              mimeType: cleanMime === 'image/jpg' ? 'image/jpeg' : cleanMime,
              data: rawB64,
            },
          });
        }
      }

      const instructionPrompt = `Topic or Problem: "${cleanTopic || 'See attached image'}"
${profileGuidance}
Requested Action: ${cleanAction}
${historyText ? `Conversation So Far:\n${historyText}\n` : ''}
${cleanInput ? `Student's Latest Response / Question: "${cleanInput}"\n` : ''}

Act like a patient, encouraging human teacher conducting a real 1-on-1 guided lesson ONE STEP AT A TIME, tailored specifically to this student.
Rules for actions:
- "start": Greet the student (by first name if known), introduce Step 1 clearly at their exact grade/major level, explain the first concept concisely, and ask a small checkpoint question so they try Step 1. Do NOT spoil the whole final solution upfront.
- "check": Evaluate the student's response gently and specifically! Tell them what they got right, fix any mistake cleanly, and either invite them to retry OR advance naturally to the next step with a new checkpoint question.
- "hint": Give a gentle, actionable hint for the current step without giving away the answer.
- "next": Advance smoothly to the next teaching step, briefly summarizing what was learned and presenting the next concept + checkpoint question.
- "reveal": Work through the current step completely, explain why it works, and move to the next step (or summarize if finished).`;

      parts.push({ text: instructionPrompt });

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              stepNumber: { type: Type.INTEGER, description: 'Current step index starting at 1.' },
              totalSteps: { type: Type.INTEGER, description: 'Estimated total steps for this lesson (3 to 6).' },
              stepTitle: { type: Type.STRING, description: 'Short descriptive title for this step.' },
              teacherFeedback: { type: Type.STRING, description: 'Warm direct feedback on student input, or personalized welcome message on start.' },
              lessonExplanation: { type: Type.STRING, description: 'Clear teaching explanation and formula for the current step.' },
              checkpointQuestion: { type: Type.STRING, description: 'One focused question or mini-exercise for the student to try next.' },
              hint: { type: Type.STRING, description: 'A helpful scaffold hint if the student gets stuck.' },
              isComplete: { type: Type.BOOLEAN, description: 'True only when the final step of the problem/topic is mastered.' },
            },
            required: ['stepNumber', 'totalSteps', 'stepTitle', 'teacherFeedback', 'lessonExplanation', 'checkpointQuestion', 'hint', 'isComplete'],
          },
        },
      });

      const data = JSON.parse((response.text ?? '{}').trim());
      res.json(data);
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Super Study server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start Super Study server:', err);
  process.exit(1);
});
