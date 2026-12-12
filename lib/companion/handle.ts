import OpenAI, { APIError } from 'openai';
import { fallbackReply, wantsPerson, whatsappDraft } from './fallback';
import { instructions, modelInput } from './knowledge';
import { MOODS, type ChatMessage, type CompanionContext, type CompanionIntent, type CompanionReply, type Mood } from './types';

const WINDOW_MS = 60_000;
const PER_MINUTE = 8;
const SESSION_CAP = 30;
const DEFAULT_MODEL = 'gpt-4.1-mini';

const hits = new Map<string, number[]>();
const sessions = new Map<string, number>();
let missingKeyLogged = false;

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    reply: { type: 'string' },
    mood: { type: 'string', enum: [...MOODS] },
    offerWhatsapp: { type: 'boolean' },
    whatsappPrefill: { type: 'string' },
  },
  required: ['reply', 'mood', 'offerWhatsapp', 'whatsappPrefill'],
} as const;

export type CompanionConfig = { apiKey?: string; model?: string; ip: string };

function json(body: CompanionReply, status = 200) {
  return Response.json(body, { status, headers: { 'cache-control': 'no-store' } });
}

function clean(value: unknown, max: number) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

function allowed(ip: string, sessionId: string) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter(stamp => now - stamp < WINDOW_MS);
  if (recent.length >= PER_MINUTE) {
    hits.set(ip, recent);
    return false;
  }
  if ((sessions.get(sessionId) || 0) >= SESSION_CAP) return false;
  recent.push(now);
  hits.set(ip, recent);
  sessions.set(sessionId, (sessions.get(sessionId) || 0) + 1);
  if (hits.size > 500) {
    const oldest = hits.keys().next().value;
    if (oldest) hits.delete(oldest);
  }
  return true;
}

function parseBody(raw: string) {
  let data: unknown;
  try { data = JSON.parse(raw); } catch { return null; }
  if (!data || typeof data !== 'object') return null;
  const bag = data as Record<string, unknown>;
  const intent: CompanionIntent = bag.intent === 'greet' || bag.intent === 'observe' ? bag.intent : 'chat';
  const contextBag = bag.context && typeof bag.context === 'object' ? bag.context as Record<string, unknown> : {};
  const context: CompanionContext = {
    path: clean(contextBag.path, 120) || '/',
    section: clean(contextBag.section, 40) || 'home',
    service: clean(contextBag.service, 80),
  };
  const sessionId = clean(bag.sessionId, 64).replace(/[^a-zA-Z0-9_-]/g, '') || 'anon';
  const messages: ChatMessage[] = [];
  if (Array.isArray(bag.messages)) {
    for (const item of bag.messages.slice(-10)) {
      if (!item || typeof item !== 'object') continue;
      const row = item as Record<string, unknown>;
      const content = clean(row.content, 500);
      if (!content) continue;
      if (row.role !== 'user' && row.role !== 'assistant') continue;
      messages.push({ role: row.role, content });
    }
  }
  return { intent, context, sessionId, messages };
}

function moodOf(value: unknown): Mood {
  return MOODS.includes(value as Mood) ? value as Mood : 'talking';
}

function readText(response: unknown) {
  if (!response || typeof response !== 'object') return '';
  const direct = (response as { output_text?: unknown }).output_text;
  if (typeof direct === 'string' && direct.trim()) return direct;
  const chunks: string[] = [];
  const visit = (node: unknown, depth: number) => {
    if (depth > 7 || !node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      node.forEach(item => visit(item, depth + 1));
      return;
    }
    const rec = node as Record<string, unknown>;
    if (rec.type === 'output_text' && typeof rec.text === 'string') chunks.push(rec.text);
    if (rec.content) visit(rec.content, depth + 1);
  };
  visit((response as { output?: unknown }).output, 0);
  return chunks.join('');
}

function parseModel(raw: string) {
  const trimmed = raw.trim().replace(/^```(?:json)?/i, '').replace(/```$/i, '').trim();
  const start = trimmed.indexOf('{');
  const end = trimmed.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try {
    const value = JSON.parse(trimmed.slice(start, end + 1)) as Record<string, unknown>;
    const reply = clean(value.reply, 700);
    if (!reply) return null;
    return {
      reply,
      mood: moodOf(value.mood),
      offerWhatsapp: value.offerWhatsapp === true,
      whatsappPrefill: clean(value.whatsappPrefill, 300).replace(/https?:\/\/\S+/g, '').trim(),
    };
  } catch {
    return null;
  }
}

function logFailure(error: unknown) {
  const message = error instanceof Error ? error.message : 'request failed';
  if (/sk-|api[_-]?key/i.test(message)) console.error('[companion] request failed');
  else console.error('[companion]', message.slice(0, 180));
}

function modelName(value: string | undefined) {
  const name = (value || '').trim();
  return /^[a-zA-Z0-9._:-]{1,64}$/.test(name) ? name : DEFAULT_MODEL;
}

async function complete(apiKey: string, model: string, intent: CompanionIntent, messages: ChatMessage[], context: CompanionContext) {
  const client = new OpenAI({ apiKey, maxRetries: 0, timeout: 20_000 });
  const base = {
    model,
    instructions: instructions(context, intent),
    input: modelInput(intent, messages, context),
    max_output_tokens: 320,
    store: false,
  };
  try {
    return await client.responses.create({
      ...base,
      temperature: 0.7,
      text: { format: { type: 'json_schema', name: 'companion_reply', strict: true, schema: SCHEMA } },
    });
  } catch (error) {
    if (error instanceof APIError && error.status && error.status < 500 && error.status !== 401 && error.status !== 429) {
      return client.responses.create({
        ...base,
        instructions: `${base.instructions}\n\nReturn only a JSON object with keys reply, mood, offerWhatsapp, whatsappPrefill.`,
      });
    }
    throw error;
  }
}

export async function handleCompanion(request: Request, config: CompanionConfig) {
  if (request.method !== 'POST') return Response.json({ error: 'method' }, { status: 405, headers: { 'cache-control': 'no-store' } });
  let raw = '';
  try { raw = await request.text(); } catch { raw = ''; }
  if (raw.length > 24_000) {
    return json(fallbackReply({ intent: 'chat', messages: [], context: { path: '/', section: 'home', service: '' }, reason: 'invalid' }), 413);
  }
  const body = parseBody(raw);
  if (!body) {
    return json(fallbackReply({ intent: 'chat', messages: [], context: { path: '/', section: 'home', service: '' }, reason: 'invalid' }), 400);
  }
  if (body.intent === 'chat' && body.messages.at(-1)?.role !== 'user') {
    return json(fallbackReply({ ...body, reason: 'invalid' }), 400);
  }
  if (!config.apiKey) {
    if (!missingKeyLogged) {
      missingKeyLogged = true;
      console.warn('[companion] OPENAI_API_KEY is not set');
    }
    return json(fallbackReply({ ...body, reason: 'unavailable' }));
  }
  if (!allowed(config.ip || 'unknown', body.sessionId)) {
    return json(fallbackReply({ ...body, reason: 'rate' }), 429);
  }

  try {
    const response = await complete(config.apiKey, modelName(config.model), body.intent, body.messages, body.context);
    const parsed = parseModel(readText(response));
    if (!parsed) return json(fallbackReply({ ...body, reason: 'unavailable' }));
    const lastUser = [...body.messages].reverse().find(message => message.role === 'user')?.content || '';
    const offerWhatsapp = parsed.offerWhatsapp || (body.intent === 'chat' && wantsPerson(lastUser));
    const whatsappPrefill = offerWhatsapp
      ? (parsed.whatsappPrefill || whatsappDraft(body.context, body.messages)).slice(0, 300)
      : '';
    const result: CompanionReply = { ...parsed, offerWhatsapp, whatsappPrefill, source: 'openai' };
    return json(result);
  } catch (error) {
    logFailure(error);
    const reason = error instanceof APIError && error.status === 429 ? 'rate' : 'unavailable';
    return json(fallbackReply({ ...body, reason }));
  }
}
