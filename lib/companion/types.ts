export const MOODS = ['curious', 'happy', 'surprised', 'talking', 'thinking'] as const;
export type Mood = (typeof MOODS)[number];
export type CompanionIntent = 'chat' | 'greet' | 'observe';
export type ChatMessage = { role: 'user' | 'assistant'; content: string };
export type CompanionContext = { path: string; section: string; service: string };
export type CompanionReply = {
  reply: string;
  mood: Mood;
  offerWhatsapp: boolean;
  whatsappPrefill: string;
  source: 'openai' | 'fallback';
};
export type FallbackReason = 'unavailable' | 'rate' | 'invalid' | 'empty';
