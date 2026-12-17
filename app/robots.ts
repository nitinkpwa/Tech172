import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/seo';
export const dynamic = 'force-static';
const search = ['Googlebot', 'Bingbot', 'OAI-SearchBot', 'PerplexityBot']; // search / answer-engine crawlers
const training = ['GPTBot', 'Google-Extended', 'CCBot', 'ClaudeBot']; // model-training crawlers: separate decision, blocked by default
export default function robots(): MetadataRoute.Robots {
  return { rules: [
    { userAgent: '*', allow: '/', disallow: '/api/' },
    ...search.map(userAgent => ({ userAgent, allow: '/', disallow: '/api/' })),
    ...training.map(userAgent => ({ userAgent, disallow: '/' })),
  ], sitemap: SITE + '/sitemap.xml', host: SITE };
}
