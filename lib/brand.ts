/** Public-facing brand (human-readable). */
export const BRAND = 'Tech 172' as const;
/** Registered enterprise name. */
export const LEGAL_NAME = 'TECH 172' as const;
/** Legacy stylisation for schema alternateName and keyword overlap. */
export const BRAND_ALT = 'TECH172' as const;
export const BRAND_INTELLIGENCE = 'Tech 172 Intelligence' as const;
export const BRAND_CREATIVE = 'Tech 172 Creative' as const;
export const BRAND_TAGLINE = 'Create. Market. Automate. Grow.' as const;

export function divisionBrandName(key: 'tech' | 'ai' | 'creative'): string {
  if (key === 'ai') return BRAND_INTELLIGENCE;
  if (key === 'creative') return BRAND_CREATIVE;
  return BRAND;
}

export function divisionBrandFromServiceKey(key: 'tech' | 'intelligence' | 'creative'): string {
  if (key === 'intelligence') return BRAND_INTELLIGENCE;
  if (key === 'creative') return BRAND_CREATIVE;
  return BRAND;
}