import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type, type Content, type FunctionDeclaration } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

interface ChatHistoryMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface ForecastAction {
  horizonDays: number;
  metric: 'admissions' | 'occupancy' | 'staffing';
  department: string;
}

interface ChatRequestBody {
  message?: unknown;
  history?: unknown;
  dataContext?: Record<string, unknown>;
}

const updateDashboardForecastTool: FunctionDeclaration = {
  name: 'updateDashboardForecast',
  description:
    'Updates the live forecast chart in the hospital operations dashboard to project future admissions, bed occupancy rate, or staffing requirements over a specified horizon (7 to 30 days) and optional department filter.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      horizonDays: {
        type: Type.NUMBER,
        description: 'Number of days to forecast into the future, clamped between 7 and 30 (e.g., 14 for 2 weeks).',
      },
      metric: {
        type: Type.STRING,
        description: "The target metric to display on the forecast chart: 'admissions', 'occupancy', or 'staffing'.",
      },
      department: {
        type: Type.STRING,
        description: "Department name (e.g. 'Emergency', 'Cardiology') or 'All' for hospital-wide totals.",
      },
    },
    required: ['horizonDays', 'metric', 'department'],
  },
};

function sanitizeDepartment(raw: unknown): string {
  if (typeof raw !== 'string' || !raw.trim()) return 'All';
  return raw.trim();
}

function sanitizeMetric(raw: unknown): 'admissions' | 'occupancy' | 'staffing' {
  if (raw === 'occupancy' || raw === 'staffing' || raw === 'admissions') return raw;
  if (typeof raw === 'string') {
    const lower = raw.toLowerCase();
    if (lower.includes('bed') || lower.includes('occ')) return 'occupancy';
    if (lower.includes('staff') || lower.includes('nurse') || lower.includes('doctor')) return 'staffing';
  }
  return 'admissions';
}

function clampHorizon(raw: unknown): number {
  const n = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(n)) return 14;
  return Math.max(7, Math.min(30, Math.round(n)));
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/chat', async (req, res) => {
    try {
      const body = (req.body || {}) as ChatRequestBody;
      const message = typeof body.message === 'string' ? body.message.trim() : '';
      if (!message) {
        res.status(400).json({ error: 'Message is required.' });
        return;
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        res.status(503).json({
          error: 'AI analyst is unavailable because GEMINI_API_KEY is not configured on the server.',
        });
        return;
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const dataContext = body.dataContext && typeof body.dataContext === 'object' ? body.dataContext : {};
      const historyRaw = Array.isArray(body.history) ? body.history : [];
      const history: ChatHistoryMessage[] = historyRaw
        .filter(
          (item): item is ChatHistoryMessage =>
            Boolean(item) &&
            typeof item === 'object' &&
            ((item as ChatHistoryMessage).role === 'user' || (item as ChatHistoryMessage).role === 'assistant') &&
            typeof (item as ChatHistoryMessage).content === 'string'
        )
        .slice(-10);

      const systemInstruction = [
        'You are the Meridian HealthOps Executive Operations Analyst embedded in a Hospital Operations Analytics Dashboard.',
        'STRICT GROUNDING RULES:',
        '1. Answer ONLY using the real computed dataset summary and query results provided in the context JSON below. Never guess, extrapolate beyond the provided forecast outputs, or fabricate numbers.',
        '2. Always explicitly cite the dataset scope used for your answer (e.g., exact record counts, active department filter, and date range such as "Based on 1,200 patient admission records and 3,650 daily department logs from 2025-01-01 to 2025-12-31").',
        '3. If the user asks a question that cannot be answered from the loaded hospital datasets (for instance: medication stock levels, utility bills, individual staff salaries, non-existent columns, or dates outside the loaded range), clearly explain that the loaded dataset does not contain that information and list what metrics are available instead.',
        '4. Whenever the user asks to forecast, predict, or project future admissions, demand, bed occupancy, or staffing needs (e.g., "Forecast admissions for the next 2 weeks"), call the updateDashboardForecast tool so the live dashboard forecast chart updates simultaneously, and clearly label all projected numbers as statistical estimates with confidence intervals.',
        '5. Note data anomalies honestly when relevant: for example, if OvertimeHours_Logged equals 0.0 across daily logs despite high patient-to-staff ratios or understaffed shifts, state that logged overtime is 0.0 hrs and distinguish it from estimated overtime/pressure cost.',
        '6. Currency in treatment cost data is Nigerian Naira (NGN / ₦) unless the uploaded custom CSV specifies otherwise.',
        '7. Format responses concisely with crisp bullet points and bolded key numbers for hospital leadership.',
        '',
        'LIVE COMPUTED HOSPITAL DATASET CONTEXT:',
        JSON.stringify(dataContext),
      ].join('\n');

      const contents: Content[] = [
        ...history.map((msg) => ({
          role: msg.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: msg.content }],
        })),
        {
          role: 'user',
          parts: [{ text: message }],
        },
      ];

      const response1 = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction,
          tools: [{ functionDeclarations: [updateDashboardForecastTool] }],
        },
      });

      let forecastAction: ForecastAction | null = null;
      let finalReply = response1.text || '';

      const firstCandidateContent = response1.candidates?.[0]?.content;
      const fnCall = firstCandidateContent?.parts?.find((part) => part.functionCall)?.functionCall;

      if (fnCall && fnCall.name === 'updateDashboardForecast' && firstCandidateContent) {
        const args = (fnCall.args || {}) as Record<string, unknown>;
        forecastAction = {
          horizonDays: clampHorizon(args.horizonDays),
          metric: sanitizeMetric(args.metric),
          department: sanitizeDepartment(args.department),
        };

        const response2 = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: [
            ...contents,
            firstCandidateContent,
            {
              role: 'user',
              parts: [
                {
                  functionResponse: {
                    id: fnCall.id,
                    name: fnCall.name,
                    response: {
                      status: 'updated',
                      appliedHorizonDays: forecastAction.horizonDays,
                      appliedMetric: forecastAction.metric,
                      appliedDepartment: forecastAction.department,
                      note: 'The dashboard Bottlenecks & Forecasting chart has been updated with these parameters. Summarize the matching forecast estimates from the LIVE COMPUTED HOSPITAL DATASET CONTEXT and cite the record counts and date range.',
                    },
                  },
                },
              ],
            },
          ],
          config: {
            systemInstruction,
            tools: [{ functionDeclarations: [updateDashboardForecastTool] }],
          },
        });

        finalReply = response2.text || finalReply;
      }

      if (!finalReply) {
        finalReply =
          'I could not generate a complete analytical summary from that prompt. Please try asking about admissions, wait times, bed occupancy, staffing ratios, or a 7–30 day forecast.';
      }

      res.json({
        reply: finalReply,
        forecastAction,
      });
    } catch (error) {
      console.error('Chat API error:', error);
      res.status(500).json({
        error: 'Failed to analyze hospital data with Gemini. Please try again.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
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

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Meridian HealthOps server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
