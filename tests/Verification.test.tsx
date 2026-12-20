import React from 'react';
import { Platform } from 'react-native';
import { render, fireEvent, screen, act } from '@testing-library/react-native';
import { OtpScreen, OtpError, type OtpScreenProps } from '../src';

beforeEach(() => {
  jest.useFakeTimers();
});
afterEach(() => {
  jest.clearAllTimers();
  jest.useRealTimers();
});
const advance = async (ms: number) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
const code = () => screen.getByTestId('otp-code');
const enter = async (text: string) => fireEvent.changeText(code(), text);
async function view(options: Partial<OtpScreenProps> = {}) {
  const props = {
    email: 'hello@example.com',
    verify: jest.fn(async () => true),
    resend: jest.fn(async () => 30),
    onContinue: jest.fn(),
    onBack: jest.fn(),
    ...options,
  };
  await render(<OtpScreen {...props} />);
  await advance(920);
  return props;
}

test('uses platform OTP autofill and a numeric keyboard', async () => {
  await view();
  expect(code().props.autoComplete).toBe(
    Platform.OS === 'ios' ? 'one-time-code' : 'sms-otp',
  );
  expect(code().props.keyboardType).toBe('number-pad');
});
test('preserves zero, ignores a partial input and submits once', async () => {
  const p = await view();
  await enter('09x');
  expect(code().props.value).toBe('09');
  expect(p.verify).not.toHaveBeenCalled();
  await enter('09 08-10');
  await enter('123456');
  expect(p.verify).toHaveBeenCalledTimes(1);
  expect(p.verify).toHaveBeenCalledWith('090810', expect.anything());
  await advance(4100);
  await fireEvent.press(screen.getByTestId('otp-continue'));
  expect(p.onContinue).toHaveBeenCalledTimes(1);
});
test('clears wrong code and hands off proof only after success', async () => {
  const verify = jest
    .fn()
    .mockResolvedValueOnce(false)
    .mockResolvedValueOnce({ verified: true, proof: 'ticket' });
  const p = await view({ verify });
  await enter('187594');
  await advance(3300);
  expect(screen.getByText('That code isn’t right.')).toBeTruthy();
  await advance(1900);
  expect(code().props.value).toBe('');
  await enter('090810');
  await advance(4100);
  expect(p.onContinue).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByTestId('otp-continue'));
  expect(p.onContinue).toHaveBeenCalledWith('ticket');
});
test('connection failure and malformed responses do not approve a code', async () => {
  const p = await view({
    verify: jest
      .fn()
      .mockRejectedValueOnce(new Error())
      .mockResolvedValueOnce({ verified: 'false' }),
  });
  for (const attempt of [1, 2]) {
    await enter('090810');
    await advance(3300);
    expect(screen.getByText('Couldn’t verify. Please try again.')).toBeTruthy();
    await advance(1900);
    expect(p.verify).toHaveBeenCalledTimes(attempt);
    expect(p.onContinue).not.toHaveBeenCalled();
  }
});
test('resend is locked until the cooldown expires, then takes server duration', async () => {
  const p = await view({
    retryAfterSeconds: 3,
    resend: jest.fn(async () => 60),
  });
  await fireEvent.press(screen.getByTestId('otp-resend'));
  expect(p.resend).not.toHaveBeenCalled();
  await advance(3000);
  await fireEvent.press(screen.getByTestId('otp-resend'));
  expect(p.resend).toHaveBeenCalledTimes(1);
  expect(screen.getByText('Resend code in 60s')).toBeTruthy();
});
test('429 locks both actions for the indicated interval', async () => {
  await view({ verify: jest.fn().mockRejectedValue(new OtpError(429, 10)) });
  await enter('090810');
  await advance(5100);
  expect(code().props.editable).toBe(false);
  await advance(5200);
  expect(code().props.editable).toBe(true);
});
test('timeout cancels the request and returns to the form', async () => {
  const verify = jest.fn(
    (_code: string, _signal: AbortSignal) => new Promise<boolean>(() => {}),
  );
  await view({ verify });
  await enter('090810');
  await advance(19000);
  expect(verify.mock.calls[0][1].aborted).toBe(true);
  expect(code().props.value).toBe('');
});
test('unmount aborts a pending request', async () => {
  const verify = jest.fn(
    (_code: string, _signal: AbortSignal) => new Promise<boolean>(() => {}),
  );
  await view({ verify });
  await enter('090810');
  await screen.unmount();
  expect(verify.mock.calls[0][1].aborted).toBe(true);
});
