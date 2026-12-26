import { PACKAGES } from '../data';
import type { ChatMessage, CompanionContext, CompanionIntent, CompanionReply, FallbackReason, Mood } from './types';

export function wantsPerson(text: string) {
  return /\b(talk to|speak (to|with)|call me|get in touch|book a|quote|pricing|how much|cost|price|hire|start(ing)? a project|get started|human)\b/i.test(text);
}

export function whatsappDraft(context: CompanionContext, messages: ChatMessage[]) {
  const last = [...messages].reverse().find(m => m.role === 'user')?.content.replace(/\s+/g, ' ').trim().slice(0, 160);
  const topic = (context.service || context.section || 'the site').replace(/\s+/g, ' ').trim();
  const detail = last ? ` I was asking about: ${last}` : '';
  return `Hi Tech 172, I was on your website looking at ${topic}.${detail} I'd like to talk.`.slice(0, 300);
}

function reply(text: string, mood: Mood, offer: boolean, context: CompanionContext, messages: ChatMessage[]): CompanionReply {
  return { reply: text, mood, offerWhatsapp: offer, whatsappPrefill: offer ? whatsappDraft(context, messages) : '', source: 'fallback' };
}

export function fallbackReply(input: {
  intent: CompanionIntent;
  messages: ChatMessage[];
  context: CompanionContext;
  reason: FallbackReason;
}): CompanionReply {
  const { intent, messages, context, reason } = input;
  const last = [...messages].reverse().find(m => m.role === 'user')?.content.trim() || '';
  const q = last.toLowerCase();
  const service = context.service.trim();
  const offer = wantsPerson(last);

  if (reason === 'rate') {
    return reply("I've been talking quite a bit. Give me a short pause and ask again, or message the team on WhatsApp and they'll pick it up.", 'thinking', true, context, messages);
  }
  if (reason === 'invalid') {
    return reply('I missed that. Try it in a sentence or two and I will pick it up from there.', 'curious', false, context, messages);
  }
  if (intent === 'greet') {
    const where = service ? ` I see you're around ${service}.` : '';
    return reply(`Hey! Welcome aboard. I'm your Tech 172 companion.${where} What brings you into our universe today?`, 'happy', false, context, messages);
  }
  if (intent === 'observe') {
    const name = service || 'this';
    return reply(`${name} is a good place to look. Are you comparing options, or do you already have a result you want from it?`, 'curious', false, context, messages);
  }
  if (/whatsapp|automat|bot|chatbot/.test(q)) {
    return reply('We can automate enquiry handling on WhatsApp: answer people, qualify them, and keep the leads in one place. Are you already on WhatsApp Business, or starting from a normal number?', 'curious', offer, context, messages);
  }
  if (/meta|facebook|instagram/.test(q)) {
    return reply('Meta Ads is where we turn attention into enquiries — campaigns, creative, and the follow-up behind the click. Do you want more enquiries, a cleaner campaign than the one you have, or broader brand visibility?', 'curious', offer, context, messages);
  }
  if (/google|seo|search ad/.test(q)) {
    return reply('On Google we cover search ads and SEO, depending on whether you need enquiries now or steadier organic traffic. Which of those is closer to what you want?', 'curious', offer, context, messages);
  }
  if (/video|reel|photo|film|shoot|edit/.test(q)) {
    return reply('The creative team handles video, photography, reels, and the edit — sound and colour included. Is this for ads, a website, or social posts?', 'happy', offer, context, messages);
  }
  if (/website|web site|e-?commerce|shopify|store/.test(q)) {
    return reply('We design and build websites and online stores that are meant to turn visits into enquiries. Do you need a new site, or is the current one not converting?', 'curious', offer, context, messages);
  }
  if (/crm|lead|follow-?up/.test(q)) {
    return reply('A smart CRM here means every lead gets captured, qualified, and followed up, including after hours. Where do enquiries land today — WhatsApp, a form, or a spreadsheet?', 'curious', offer, context, messages);
  }
  if (/price|cost|package|how much|retainer|budget/.test(q)) {
    const prices = PACKAGES.map(p => `${p.name} (₹${p.price} per month)`).join(', ');
    return reply(`The monthly retainers are ${prices}. Advertising budget sits outside those fees. Want me to point you to the one that fits, or would you rather talk it through with the team?`, 'talking', true, context, messages);
  }
  if (offer) {
    return reply('I can keep helping here, and if you want a person, the Talk to Tech 172 button opens WhatsApp with the team. What should I mention to them?', 'happy', true, context, messages);
  }
  if (service) {
    return reply(`You're around ${service}. I can explain how Tech 172 approaches it, or help you decide if it is the right piece. What are you hoping it will do for the business?`, 'curious', false, context, messages);
  }
  return reply('Tell me a little about the business and what you want to change — more enquiries, a site, creative, or the follow-up after someone messages you. Which of those is loudest right now?', 'curious', false, context, messages);
}
