export const GROQ_PUBLIC_REQUEST_RESERVE = 10;
export const GROQ_MAX_ESTIMATED_TOKENS = 6_000;

export function nonNegativeInteger(value: unknown) {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
    ? value
    : undefined;
}

function countHeader(headers: Headers, name: string) {
  const value = headers.get(name);
  return value && /^\d+$/u.test(value)
    ? nonNegativeInteger(Number(value))
    : undefined;
}

function resetMilliseconds(value: string | null, fallback: number) {
  if (!value || !/^(?:\d+(?:\.\d+)?(?:ms|s|m|h|d))+$/u.test(value))
    return fallback;
  const multiplier: Record<string, number> = {
    ms: 1,
    s: 1000,
    m: 60_000,
    h: 3_600_000,
    d: 86_400_000,
  };
  const duration = [...value.matchAll(/(\d+(?:\.\d+)?)(ms|s|m|h|d)/gu)].reduce(
    (sum, [, amount, unit]) => sum + Number(amount) * multiplier[unit],
    0,
  );
  return Number.isFinite(duration) && duration > 0 ? duration : fallback;
}

export class GroqQuota {
  private retryAt = 0;
  private requestLimit?: number;
  private tokenLimit?: number;
  private requests?: { remaining: number; resetAt: number };
  private tokens?: { remaining: number; resetAt: number };

  available(estimatedTokens = 0, now = Date.now()) {
    return (
      now >= this.retryAt &&
      (this.requestLimit === undefined ||
        this.requestLimit > GROQ_PUBLIC_REQUEST_RESERVE) &&
      (this.tokenLimit === undefined || this.tokenLimit >= estimatedTokens) &&
      (!this.requests ||
        now >= this.requests.resetAt ||
        this.requests.remaining > GROQ_PUBLIC_REQUEST_RESERVE) &&
      (!this.tokens ||
        now >= this.tokens.resetAt ||
        this.tokens.remaining >= estimatedTokens)
    );
  }

  reserve(estimatedTokens: number, now = Date.now()) {
    if (!this.available(estimatedTokens, now)) return false;
    if (this.requests && now < this.requests.resetAt) this.requests.remaining--;
    if (this.tokens && now < this.tokens.resetAt)
      this.tokens.remaining -= estimatedTokens;
    return true;
  }

  observe(headers: Headers, status: number, now = Date.now()) {
    const remainingRequests = countHeader(
      headers,
      'x-ratelimit-remaining-requests',
    );
    const remainingTokens = countHeader(
      headers,
      'x-ratelimit-remaining-tokens',
    );
    const limitRequests = countHeader(headers, 'x-ratelimit-limit-requests');
    const limitTokens = countHeader(headers, 'x-ratelimit-limit-tokens');
    if (limitRequests !== undefined) this.requestLimit = limitRequests;
    if (limitTokens !== undefined) this.tokenLimit = limitTokens;
    const resetRequestsMs = resetMilliseconds(
      headers.get('x-ratelimit-reset-requests'),
      86_400_000,
    );
    const resetTokensMs = resetMilliseconds(
      headers.get('x-ratelimit-reset-tokens'),
      60_000,
    );
    const retryAfterSeconds = countHeader(headers, 'retry-after');
    if (remainingRequests !== undefined)
      this.requests = {
        remaining: remainingRequests,
        resetAt: now + resetRequestsMs,
      };
    if (remainingTokens !== undefined)
      this.tokens = {
        remaining: remainingTokens,
        resetAt: now + resetTokensMs,
      };
    if (status === 429)
      this.retryAt = Math.max(
        this.retryAt,
        now + Math.max(1, retryAfterSeconds ?? 60) * 1000,
      );
    return {
      remainingRequests,
      remainingTokens,
      limitRequests,
      limitTokens,
      resetRequestsMs,
      resetTokensMs,
      retryAfterSeconds,
    };
  }
}
