export type VerificationResult = boolean | { verified: true; proof: string };
export type OtpSession = {
  email: string;
  retryAfterSeconds: number;
  verify(code: string, signal: AbortSignal): Promise<VerificationResult>;
  resend(signal: AbortSignal): Promise<number | void>;
};

type Options = {
  baseUrl: string;
  fetchImpl?: typeof fetch;
  getHeaders?: () => Record<string, string>;
};

export class OtpError extends Error {
  constructor(
    public readonly status: number,
    public readonly retryAfter?: number,
  ) {
    super('OTP request failed');
    this.name = 'OtpError';
  }
}
export function delaySeconds(value: unknown, fallback = 30) {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
    ? value
    : fallback;
}

// One isolated session per sign-in attempt. Resending can rotate the challenge.
export function createOtpClient({
  baseUrl,
  fetchImpl = fetch,
  getHeaders,
}: Options) {
  const root = baseUrl.replace(/\/+$/, '');
  if (!/^https:\/\/[^/]+/i.test(root))
    throw new Error('Use an HTTPS OTP endpoint');
  async function post(
    path: string,
    body: Record<string, string>,
    signal: AbortSignal,
  ) {
    const response = await fetchImpl(root + path, {
      method: 'POST',
      signal,
      headers: {
        ...getHeaders?.(),
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const header = response.headers.get('Retry-After');
      throw new OtpError(
        response.status,
        response.status === 429
          ? delaySeconds(header ? Number(header) : undefined)
          : undefined,
      );
    }
    const data: unknown = await response.json();
    if (!data || typeof data !== 'object' || Array.isArray(data))
      throw new OtpError(502);
    return data as Record<string, unknown>;
  }
  function parseChallenge(data: Record<string, unknown>) {
    if (typeof data.challengeId !== 'string' || !data.challengeId.trim())
      throw new OtpError(502);
    return {
      id: data.challengeId,
      seconds: delaySeconds(data.retryAfterSeconds),
    };
  }
  return {
    async start(
      address: string,
      externalSignal?: AbortSignal,
    ): Promise<OtpSession> {
      const email = address.trim();
      if (!email) throw new Error('Email required');
      const ctrl = new AbortController();
      const cancel = () => ctrl.abort();
      if (externalSignal?.aborted) throw new OtpError(0);
      externalSignal?.addEventListener('abort', cancel);
      const timer = setTimeout(cancel, 15000);
      let challenge: ReturnType<typeof parseChallenge>;
      try {
        challenge = parseChallenge(
          await post('/start', { email }, ctrl.signal),
        );
        if (ctrl.signal.aborted) throw new OtpError(0);
      } finally {
        clearTimeout(timer);
        externalSignal?.removeEventListener('abort', cancel);
      }
      return {
        email,
        get retryAfterSeconds() {
          return challenge.seconds;
        },
        async verify(code, signal) {
          if (!/^\d{6}$/.test(code)) return false;
          const data = await post(
            '/verify',
            { challengeId: challenge.id, code },
            signal,
          );
          if (data.verified === false) return false;
          if (
            data.verified !== true ||
            typeof data.proof !== 'string' ||
            !data.proof.trim()
          )
            throw new OtpError(502);
          return { verified: true, proof: data.proof };
        },
        async resend(signal) {
          const next = parseChallenge(
            await post('/resend', { challengeId: challenge.id }, signal),
          );
          if (signal.aborted) throw new OtpError(0);
          challenge = next;
          return next.seconds;
        },
      };
    },
  };
}
