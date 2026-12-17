import type { MetadataRoute } from 'next';
import { NAV } from '@/lib/data';
import { SITE } from '@/lib/seo';
export const dynamic = 'force-static';
// Add a page to NAV (lib/data.ts) and it appears here automatically. lastmod is omitted rather than guessed.
export default function sitemap(): MetadataRoute.Sitemap {
  return ['/', ...NAV.map(n => n[1] as string), '/privacy/'].map(p => ({ url: SITE + p }));
}
