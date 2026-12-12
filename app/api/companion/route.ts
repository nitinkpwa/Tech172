import { handleCompanion } from '@/lib/companion/handle';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  return handleCompanion(request, { apiKey: process.env.OPENAI_API_KEY, model: process.env.OPENAI_MODEL, ip });
}
