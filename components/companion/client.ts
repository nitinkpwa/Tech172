import { fallbackReply } from '@/lib/companion/fallback';
import { MOODS, type ChatMessage, type CompanionContext, type CompanionIntent, type CompanionReply, type Mood } from '@/lib/companion/types';

function moodOf(value: unknown): Mood {
  return MOODS.includes(value as Mood) ? value as Mood : 'talking';
}

export async function requestCompanion(input: {
  intent: CompanionIntent;
  messages: ChatMessage[];
  context: CompanionContext;
  sessionId: string;
}): Promise<CompanionReply> {
  try {
    const res = await fetch('/api/companion/', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(input),
    });
    const data = await res.json() as Partial<CompanionReply>;
    if (data && typeof data.reply === 'string' && data.reply.trim()) {
      return {
        reply: data.reply.trim(),
        mood: moodOf(data.mood),
        offerWhatsapp: data.offerWhatsapp === true,
        whatsappPrefill: typeof data.whatsappPrefill === 'string' ? data.whatsappPrefill : '',
        source: data.source === 'openai' ? 'openai' : 'fallback',
      };
    }
  } catch { /* offline or non-JSON */ }
  return fallbackReply({ ...input, reason: 'unavailable' });
}
