import { createOtpClient } from '../src/client';
const signal = new AbortController().signal;
function mock(...replies: unknown[]) {
  const fetchImpl = jest.fn(async (_url: string, _init: RequestInit) => {
    const data = replies.shift();
    const status = typeof data === 'number' ? data : 200;
    return {
      ok: status === 200,
      status,
      json: async () => data,
      headers: { get: () => (status === 429 ? '75' : null) },
    };
  });
  const client = createOtpClient({
    baseUrl: 'https://api.example.com/otp/',
    fetchImpl: fetchImpl as unknown as typeof fetch,
  });
  return { client, fetchImpl };
}
const a = { challengeId: 'first', retryAfterSeconds: 15 };
test('POST contract: new challenge on resend and string OTP', async () => {
  const { client, fetchImpl } = mock(
    a,
    { challengeId: 'new', retryAfterSeconds: 49 },
    { verified: true, proof: 'ticket' },
  );
  const session = await client.start('  demo@example.com  ');
  expect(session.retryAfterSeconds).toBe(15);
  expect(await session.resend(signal)).toBe(49);
  expect(await session.verify('090810', signal)).toEqual({
    verified: true,
    proof: 'ticket',
  });
  expect(
    fetchImpl.mock.calls.map(([url, opts]) => [
      url,
      opts.method,
      JSON.parse(String(opts.body)),
    ]),
  ).toEqual([
    [
      'https://api.example.com/otp/start',
      'POST',
      { email: 'demo@example.com' },
    ],
    ['https://api.example.com/otp/resend', 'POST', { challengeId: 'first' }],
    [
      'https://api.example.com/otp/verify',
      'POST',
      { challengeId: 'new', code: '090810' },
    ],
  ]);
});
test('failed resend keeps original challenge; wrong code is not a network failure', async () => {
  const { client, fetchImpl } = mock(a, 429, { verified: false });
  const s = await client.start('a@b.co');
  await expect(s.resend(signal)).rejects.toMatchObject({
    status: 429,
    retryAfter: 75,
  });
  expect(await s.verify('111111', signal)).toBe(false);
  expect(JSON.parse(String(fetchImpl.mock.calls[2][1].body)).challengeId).toBe(
    'first',
  );
});
test('rejects missing proof, unexpected types and HTTP 500', async () => {
  const { client } = mock(a, { verified: true }, { verified: 'true' }, 500);
  const s = await client.start('a@b.co');
  for (const status of [502, 502, 500])
    await expect(s.verify('090810', signal)).rejects.toMatchObject({ status });
});
test('separate users keep separate challenges', async () => {
  const { client, fetchImpl } = mock(
    a,
    { challengeId: 'other' },
    { verified: false },
    { verified: false },
  );
  const first = await client.start('a@b.co'),
    second = await client.start('b@b.co');
  await first.verify('222222', signal);
  await second.verify('333333', signal);
  expect(
    fetchImpl.mock.calls
      .slice(2)
      .map(([, o]) => JSON.parse(String(o.body)).challengeId),
  ).toEqual(['first', 'other']);
});
