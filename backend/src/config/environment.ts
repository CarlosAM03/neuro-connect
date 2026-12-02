import { GROQ_MODEL } from '../ai/ai.provider';

export function validateEnvironment(env: Record<string, unknown>) {
  for (const key of [
    'DATABASE_URL',
    'JWT_SECRET',
    'JWT_EXPIRES_IN',
    'CORS_ORIGINS',
  ]) {
    if (typeof env[key] !== 'string' || !env[key].trim())
      throw new Error(`Missing ${key}`);
  }
  if ((env.JWT_SECRET as string).length < 32)
    throw new Error('JWT_SECRET must have at least 32 characters');
  const database = new URL(env.DATABASE_URL as string);
  if (!['postgresql:', 'postgres:'].includes(database.protocol))
    throw new Error('DATABASE_URL must use PostgreSQL');
  if (!/^[1-9]\d*(ms|s|m|h|d|w)$/.test(env.JWT_EXPIRES_IN as string))
    throw new Error(
      'Invalid JWT_EXPIRES_IN; use a positive duration such as 8h',
    );
  const port = Number(env.PORT ?? 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw new Error('Invalid PORT');
  for (const origin of (env.CORS_ORIGINS as string).split(',')) {
    const url = new URL(origin.trim());
    if (
      !['http:', 'https:'].includes(url.protocol) ||
      url.origin !== origin.trim()
    )
      throw new Error('Invalid CORS_ORIGINS');
  }
  const preview = env.AI_PREVIEW_ENABLED ?? 'false';
  if (!['true', 'false'].includes(String(preview)))
    throw new Error('AI_PREVIEW_ENABLED must be true or false');
  if (env.NODE_ENV === 'production' && String(preview) === 'true')
    throw new Error('AI_PREVIEW_ENABLED must be false in production');
  const production = env.NODE_ENV === 'production';
  const configuredProvider =
    env.AI_PROVIDER ?? (production ? 'disabled' : 'mock');
  if (
    configuredProvider !== 'disabled' &&
    configuredProvider !== 'mock' &&
    configuredProvider !== 'groq'
  )
    throw new Error('Invalid AI_PROVIDER');
  // Existing Render configuration stays inert until a reviewed activation.
  const provider =
    production && configuredProvider === 'mock'
      ? 'disabled'
      : configuredProvider;
  const model = env.AI_MODEL ?? GROQ_MODEL;
  const owners = String(env.AI_SYNTHETIC_OWNER_IDS ?? '')
    .split(',')
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
  if (provider === 'groq') {
    if (model !== GROQ_MODEL) throw new Error('Invalid AI_MODEL for Groq');
    if (typeof env.AI_API_KEY !== 'string' || !/^\S+$/.test(env.AI_API_KEY))
      throw new Error('Missing or invalid AI_API_KEY');
    if (
      !owners.length ||
      owners.some(
        (id) =>
          !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(
            id,
          ),
      )
    )
      throw new Error(
        'AI_SYNTHETIC_OWNER_IDS must contain synthetic account UUIDs',
      );
  }
  return {
    ...env,
    PORT: port,
    AI_PREVIEW_ENABLED: String(preview) === 'true',
    AI_PROVIDER: provider,
    AI_MODEL: model,
    AI_SYNTHETIC_OWNER_IDS: owners,
  };
}
