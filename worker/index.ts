import { handleCompanion } from '../lib/companion/handle';

type AssetFetcher = { fetch: (input: Request) => Promise<Response> };
type Env = { ASSETS: AssetFetcher; OPENAI_API_KEY?: string; OPENAI_MODEL?: string };

export default {
  async fetch(request: Request, env: Env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/companion' || url.pathname === '/api/companion/') {
      const ip = request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
      return handleCompanion(request, { apiKey: env.OPENAI_API_KEY, model: env.OPENAI_MODEL, ip });
    }
    return env.ASSETS.fetch(request);
  },
};
