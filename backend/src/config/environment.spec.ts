import { validateEnvironment } from './environment';
describe('environment', () => {
  const valid = {
    DATABASE_URL: 'postgresql://localhost/test',
    JWT_SECRET: 'synthetic-test-only-secret-32-characters',
    JWT_EXPIRES_IN: '8h',
    CORS_ORIGINS: 'http://localhost:5173',
  };
  it('defaults preview off and keeps the legacy production setting inactive', () => {
    expect(validateEnvironment(valid)).toMatchObject({
      AI_PREVIEW_ENABLED: false,
      AI_PROVIDER: 'mock',
    });
    expect(
      validateEnvironment({
        ...valid,
        NODE_ENV: 'production',
        AI_PROVIDER: 'mock',
      }).AI_PROVIDER,
    ).toBe('disabled');
    expect(
      validateEnvironment({ ...valid, AI_PREVIEW_ENABLED: 'true' })
        .AI_PREVIEW_ENABLED,
    ).toBe(true);
    expect(
      validateEnvironment({ ...valid, AI_PREVIEW_ENABLED: 'false' })
        .AI_PREVIEW_ENABLED,
    ).toBe(false);
  });
  it('rejects ambiguous preview configuration and real provider selection', () => {
    expect(() =>
      validateEnvironment({ ...valid, AI_PREVIEW_ENABLED: 'yes' }),
    ).toThrow('AI_PREVIEW_ENABLED');
    expect(() =>
      validateEnvironment({ ...valid, AI_PROVIDER: 'real-provider' }),
    ).toThrow('Invalid AI_PROVIDER');
  });
  it('requires the approved model, a credential and synthetic owner IDs for Groq', () => {
    const groq = { ...valid, NODE_ENV: 'production', AI_PROVIDER: 'groq' };
    expect(() => validateEnvironment(groq)).toThrow('AI_API_KEY');
    const keyed = { ...groq, AI_API_KEY: 'test-fixture' };
    expect(() => validateEnvironment({ ...keyed, AI_MODEL: 'other' })).toThrow(
      'AI_MODEL',
    );
    expect(() => validateEnvironment(keyed)).toThrow('AI_SYNTHETIC_OWNER_IDS');
    expect(
      validateEnvironment({
        ...keyed,
        AI_SYNTHETIC_OWNER_IDS: '11111111-1111-4111-8111-111111111111',
      }),
    ).toMatchObject({ AI_PROVIDER: 'groq', AI_MODEL: 'openai/gpt-oss-20b' });
  });
  it('fails closed without critical configuration', () => {
    expect(() => validateEnvironment({})).toThrow('Missing DATABASE_URL');
    expect(() =>
      validateEnvironment({
        DATABASE_URL: 'postgresql://localhost/test',
        JWT_SECRET: 'short',
        JWT_EXPIRES_IN: '8h',
        CORS_ORIGINS: 'http://localhost:8080',
      }),
    ).toThrow('JWT_SECRET');
  });
  it('rejects public development preview even if explicitly enabled', () => {
    expect(() =>
      validateEnvironment({
        ...valid,
        NODE_ENV: 'production',
        AI_PREVIEW_ENABLED: 'true',
      }),
    ).toThrow('false in production');
    expect(
      validateEnvironment({ ...valid, NODE_ENV: 'production' })
        .AI_PREVIEW_ENABLED,
    ).toBe(false);
  });
});
