import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import * as webpushMod from 'web-push';
import type { PushSubscription as WebPushSubscription } from 'web-push';
import { GoogleGenAI, Type } from '@google/genai';

const webpush =
  (webpushMod as unknown as { default?: typeof webpushMod }).default ?? webpushMod;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// --- Shared Gemini Client (Server-Side Only) ---
function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured. Add it in Settings > Secrets.');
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

// --- Web Push (VAPID) Setup for Closed-App Alarms ---
const VAPID_STORE_PATH = path.join(os.tmpdir(), 'noxform-vapid-keys.json');
const ALARMS_STORE_PATH = path.join(os.tmpdir(), 'noxform-push-alarms.json');

interface VapidKeys {
  publicKey: string;
  privateKey: string;
}

function loadOrCreateVapidKeys(): VapidKeys {
  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
    return {
      publicKey: process.env.VAPID_PUBLIC_KEY,
      privateKey: process.env.VAPID_PRIVATE_KEY,
    };
  }
  try {
    if (fs.existsSync(VAPID_STORE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(VAPID_STORE_PATH, 'utf-8'));
      if (parsed.publicKey && parsed.privateKey) {
        return parsed as VapidKeys;
      }
    }
  } catch {
    // Regenerate below
  }
  const generated = webpush.generateVAPIDKeys();
  try {
    fs.writeFileSync(VAPID_STORE_PATH, JSON.stringify(generated));
  } catch {
    // Non-fatal in ephemeral environments
  }
  return generated;
}

const vapidKeys = loadOrCreateVapidKeys();
webpush.setVapidDetails(
  'mailto:alerts@noxform.app',
  vapidKeys.publicKey,
  vapidKeys.privateKey
);

interface SyncedAlarm {
  id: string;
  label: string;
  time: string; // HH:MM (24h)
  daysOfWeek: number[]; // 0=Sun..6=Sat; empty means daily/one-time
  enabled: boolean;
  soundId: string;
  splitId?: string;
  splitName?: string;
}

interface PushClientRecord {
  clientId: string;
  subscription: WebPushSubscription;
  timezoneOffsetMin: number; // JS getTimezoneOffset() value (UTC - Local in minutes)
  alarms: SyncedAlarm[];
  firedKeys: Record<string, string>; // alarmId -> YYYY-MM-DD HH:MM
}

const pushClients = new Map<string, PushClientRecord>();

function loadPushClients() {
  try {
    if (fs.existsSync(ALARMS_STORE_PATH)) {
      const raw = JSON.parse(fs.readFileSync(ALARMS_STORE_PATH, 'utf-8')) as PushClientRecord[];
      for (const rec of raw) {
        if (rec.clientId && rec.subscription) {
          pushClients.set(rec.clientId, { ...rec, firedKeys: rec.firedKeys || {} });
        }
      }
    }
  } catch {
    // Start fresh
  }
}

function savePushClients() {
  try {
    fs.writeFileSync(ALARMS_STORE_PATH, JSON.stringify(Array.from(pushClients.values())));
  } catch {
    // Ignore disk write issues
  }
}

loadPushClients();

// Poll every 15 seconds to trigger closed-app Web Push alarms on schedule
setInterval(async () => {
  const nowUtcMs = Date.now();
  let dirty = false;

  for (const [clientId, record] of pushClients.entries()) {
    // Compute user's local clock using their synced timezoneOffsetMin
    const localDate = new Date(nowUtcMs - record.timezoneOffsetMin * 60_000);
    const yyyy = localDate.getUTCFullYear();
    const mm = String(localDate.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(localDate.getUTCDate()).padStart(2, '0');
    const hh = String(localDate.getUTCHours()).padStart(2, '0');
    const min = String(localDate.getUTCMinutes()).padStart(2, '0');
    const dow = localDate.getUTCDay();
    const timeKey = `${hh}:${min}`;
    const minuteStamp = `${yyyy}-${mm}-${dd} ${timeKey}`;

    for (const alarm of record.alarms) {
      if (!alarm.enabled) continue;
      if (alarm.time !== timeKey) continue;
      if (alarm.daysOfWeek.length > 0 && !alarm.daysOfWeek.includes(dow)) continue;
      if (record.firedKeys[alarm.id] === minuteStamp) continue;

      record.firedKeys[alarm.id] = minuteStamp;
      dirty = true;

      const payload = JSON.stringify({
        title: alarm.label || 'NoxForm Workout Alarm',
        body: alarm.splitName
          ? `Scheduled session: ${alarm.splitName}. Tap to open and start.`
          : 'Your scheduled training session starts now.',
        alarmId: alarm.id,
        splitId: alarm.splitId || '',
        soundId: alarm.soundId || 'horizon',
      });

      try {
        await webpush.sendNotification(record.subscription, payload);
      } catch (err: unknown) {
        const statusCode = (err as { statusCode?: number })?.statusCode;
        if (statusCode === 404 || statusCode === 410) {
          pushClients.delete(clientId);
          dirty = true;
          break;
        }
      }
    }
  }

  if (dirty) {
    savePushClients();
  }
}, 15_000);

// --- Express App ---
async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Serve push service worker cleanly
  app.get('/push-sw.js', (_req, res) => {
    const swPath = path.join(__dirname, 'public', 'push-sw.js');
    if (fs.existsSync(swPath)) {
      res.setHeader('Content-Type', 'application/javascript');
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(swPath);
    } else {
      res.status(404).send('// push-sw.js not found');
    }
  });

  // --- Push & Alarm Endpoints ---
  app.get('/api/push/vapid-public-key', (_req, res) => {
    res.json({ publicKey: vapidKeys.publicKey });
  });

  app.post('/api/alarms/sync', (req, res) => {
    const { clientId, subscription, timezoneOffsetMin, alarms } = req.body ?? {};
    if (!clientId || typeof clientId !== 'string') {
      res.status(400).json({ error: 'Missing clientId' });
      return;
    }
    if (!subscription || !subscription.endpoint) {
      pushClients.delete(clientId);
      savePushClients();
      res.json({ synced: false, count: 0 });
      return;
    }
    const existing = pushClients.get(clientId);
    const safeAlarms: SyncedAlarm[] = Array.isArray(alarms) ? alarms.slice(0, 30) : [];
    pushClients.set(clientId, {
      clientId,
      subscription,
      timezoneOffsetMin: typeof timezoneOffsetMin === 'number' ? timezoneOffsetMin : 0,
      alarms: safeAlarms,
      firedKeys: existing?.firedKeys || {},
    });
    savePushClients();
    res.json({ synced: true, count: safeAlarms.filter((a) => a.enabled).length });
  });

  app.post('/api/alarms/test-push', async (req, res) => {
    const { subscription, title, body, alarmId, soundId } = req.body ?? {};
    if (!subscription || !subscription.endpoint) {
      res.status(400).json({ error: 'No active push subscription provided.' });
      return;
    }
    try {
      await webpush.sendNotification(
        subscription,
        JSON.stringify({
          title: title || 'NoxForm Alarm Test',
          body: body || 'Background workout alarm delivery is active.',
          alarmId: alarmId || 'test-alarm',
          soundId: soundId || 'horizon',
        })
      );
      res.json({ sent: true });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Push delivery failed';
      res.status(502).json({ error: message });
    }
  });

  // --- Nox AI Endpoints (Gemini 4 Hydrogen) ---
  app.post('/api/nox/analyze', async (req, res) => {
    try {
      const ai = getGeminiClient();
      const context = req.body?.trainingContext;
      if (!context) {
        res.status(400).json({ error: 'Missing trainingContext payload.' });
        return;
      }

      const prompt = `Analyze this athlete's personal workout plan, recent training sessions, muscle group volume balance, and written goal notes. Be direct, specific, and evidence-backed—reference exact exercises, splits, set volumes, RPE trends, and goal numbers from the data.

Athlete Training Data (JSON):
${JSON.stringify(context)}

Provide a structured coaching audit telling the athlete:
1. A crisp headline and concise executive summary (2-3 sentences).
2. A readiness label reflecting their current load/recovery balance.
3. 3 to 4 concrete lacking areas (neglected muscle groups, stalled lifts, inconsistent frequency, recovery/RPE issues, or goal gaps) with exact evidence from their logs.
4. 3 to 4 actionable improvements for their upcoming training sessions tied to their personal splits.
5. Goal readiness checks for their active goals/goal notes.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are Nox, an elite strength, hypertrophy, and conditioning coach inside NoxForm. Speak in clear, direct, encouraging yet honest coaching prose. Cite real numbers from the user logs. Keep every field concise and practical—no fluff, no robotic jargon.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: {
                type: Type.STRING,
                description: 'One punchy headline summarizing the athlete current trajectory.',
              },
              executiveSummary: {
                type: Type.STRING,
                description: '2-3 concise sentences evaluating consistency, progression, and fatigue.',
              },
              readinessLabel: {
                type: Type.STRING,
                description: 'One of: Peak Ready, Balanced, Fatigue Watch, Under-Stimulated',
              },
              lackingAreas: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    area: { type: Type.STRING, description: 'Short title of what is lacking' },
                    priority: {
                      type: Type.STRING,
                      description: 'One of: High Priority, Moderate, Watch',
                    },
                    evidence: {
                      type: Type.STRING,
                      description: 'Exact evidence from their logged sessions, sets, or RPE',
                    },
                    impact: {
                      type: Type.STRING,
                      description: 'Why this gap limits their goals or injury resilience',
                    },
                  },
                  required: ['area', 'priority', 'evidence', 'impact'],
                },
              },
              sessionImprovements: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING, description: 'Actionable adjustment title' },
                    targetSplit: {
                      type: Type.STRING,
                      description: 'Which personal workout split or day this applies to',
                    },
                    action: {
                      type: Type.STRING,
                      description: 'Concrete change to sets, reps, load, rest, or exercise choice',
                    },
                    expectedOutcome: {
                      type: Type.STRING,
                      description: 'Expected measurable improvement over the next 2-4 weeks',
                    },
                  },
                  required: ['title', 'targetSplit', 'action', 'expectedOutcome'],
                },
              },
              goalCheck: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    goalTitle: { type: Type.STRING },
                    status: {
                      type: Type.STRING,
                      description: 'One of: On Track, Needs Push, At Risk',
                    },
                    recommendation: { type: Type.STRING },
                  },
                  required: ['goalTitle', 'status', 'recommendation'],
                },
              },
            },
            required: [
              'headline',
              'executiveSummary',
              'readinessLabel',
              'lackingAreas',
              'sessionImprovements',
              'goalCheck',
            ],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Nox returned an empty response. Please try again.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json({
        report: {
          ...parsed,
          generatedAt: new Date().toISOString(),
        },
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to generate Nox analysis.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/nox/chat', async (req, res) => {
    try {
      const ai = getGeminiClient();
      const { message, history, trainingContext } = req.body ?? {};
      if (!message || typeof message !== 'string' || !message.trim()) {
        res.status(400).json({ error: 'Message cannot be empty.' });
        return;
      }

      const safeHistory = Array.isArray(history)
        ? history.slice(-12).map((item: { role?: string; content?: string }) => ({
            role: item.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: String(item.content || '') }],
          }))
        : [];

      const systemInstruction = `You are Nox, a personal strength, hypertrophy, and athletic performance coach inside the NoxForm workout app.
Use the athlete's real training data below to answer questions with precision, citing their actual workout splits, recent session metrics, muscle-group set counts, and written Goal Notes.
Keep replies focused, well-structured, and practical (typically 100-220 words unless they ask for a full session template). Use plain readable formatting without excessive markdown clutter.

Current Athlete Context (JSON):
${JSON.stringify(trainingContext ?? {})}`;

      const contents = [
        ...safeHistory,
        {
          role: 'user',
          parts: [{ text: message.trim() }],
        },
      ];

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction,
        },
      });

      const reply = (response.text ?? '').trim();
      if (!reply) {
        res.status(502).json({ error: 'Nox did not return a reply. Please try again.' });
        return;
      }

      res.json({ reply });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to reach Nox AI.';
      res.status(500).json({ error: message });
    }
  });

  // --- Frontend Mounting ---
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });

    // Prevent @vite/client from opening a failing HMR WebSocket while preserving CSS updateStyle/removeStyle
    app.get('/@vite/client', (_req, res) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache');
      res.send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== '.' && url[0] !== '/') return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + (hash || '');
}
export class ErrorOverlay extends HTMLElement {}
`);
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NoxForm server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start NoxForm server:', err);
  process.exit(1);
});
