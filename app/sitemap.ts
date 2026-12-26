import type { MetadataRoute } from 'next';
import { NAV } from '@/lib/data';
import { SITE } from '@/lib/seo';
import { ALL_SERVICE_PATHS } from '@/lib/services';
import { HANDSOFF_PATH } from '@/lib/handsoff';
export const dynamic = 'force-static';
// One sitemap only. lastmod is omitted rather than guessed.
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = Array.from(new Set(['/', ...NAV.map(n => n[1] as string), '/privacy/', HANDSOFF_PATH, ...ALL_SERVICE_PATHS]));
  return paths.map(p => ({ url: SITE + p }));
}
