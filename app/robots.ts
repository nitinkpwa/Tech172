import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/seo';
// Tech 172 (https://tech172.com) — search bots below; training crawlers blocked separately.
export const dynamic = 'force-static';
const search = ['Googlebot', 'Bingbot', 'OAI-SearchBot', 'PerplexityBot', 'Claude-SearchBot', 'Claude-User']; // search, answer-engine and user-requested fetchers
const training = ['GPTBot', 'Google-Extended', 'CCBot', 'ClaudeBot']; // model-training crawlers: separate decision, blocked by default
export default function robots(): MetadataRoute.Robots {
  return { rules: [
    { userAgent: '*', allow: '/', disallow: '/api/' },
    ...search.map(userAgent => ({ userAgent, allow: '/', disallow: '/api/' })),
    ...training.map(userAgent => ({ userAgent, disallow: '/' })),
  ], sitemap: SITE + '/sitemap.xml', host: SITE };
}
