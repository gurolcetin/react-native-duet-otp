import React, { useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  Pressable,
  Text,
  TextInput,
  View,
  StyleSheet,
  Platform,
} from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  useReducedMotion,
  useSharedValue,
  withTiming,
  withSequence,
  withDelay,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { delaySeconds, OtpError, type OtpSession } from './client';
import { Tiles, type Motion } from './Tiles';
import { times, cleanCode, ROW } from './motion';
import { accent, ui, Button, ink } from './Art';

type Phase = 'edit' | 'checking' | 'wrong' | 'offline' | 'success';
export type VerificationProps = {
  email: string;
  verify: OtpSession['verify'];
  resend: OtpSession['resend'];
  retryAfterSeconds?: number;
  continueLabel?: string;
  onBack: () => void;
  onContinue: (proof?: string) => void;
};
const pause = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));
const title = {
  edit: 'Check your email',
  checking: 'Checking your code',
  wrong: 'Let’s try again',
  offline: 'Let’s try again',
  success: 'You’re verified',
};
const ease = Easing.bezier(0.58, 0, 0.23, 1);

export function Verification({
  email,
  verify,
  resend,
  onBack,
  onContinue,
  retryAfterSeconds = 30,
  continueLabel = 'Continue',
}: VerificationProps) {
  const [phase, setPhase] = useState<Phase>('edit');
  const [code, setCode] = useState('');
  const [seconds, setSeconds] = useState(delaySeconds(retryAfterSeconds));
  const [notice, setNotice] = useState('');
  const [focused, setFocused] = useState(false);
  const [sending, setSending] = useState(false);
  const [complete, setComplete] = useState(false);
  const expires = useRef(Date.now() + seconds * 1000);
  const request = useRef<AbortController | null>(null);
  const proof = useRef<string | undefined>(undefined);
  const blocked = useRef(0);
  const continued = useRef(false);
  function cooldown(n: number) {
    expires.current = Date.now() + n * 1000;
    setSeconds(n);
  }
  function throttled(err: unknown) {
    if (err instanceof OtpError && err.status === 429) {
      const delay = Math.max(1, delaySeconds(err.retryAfter));
      cooldown(delay);
      blocked.current = expires.current;
      setNotice('Too many attempts. Please wait.');
      return true;
    }
    return false;
  }
  async function run<T>(fn: (signal: AbortSignal) => Promise<T>): Promise<T> {
    const ctrl = new AbortController();
    request.current = ctrl;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([
        fn(ctrl.signal),
        new Promise<never>((_, reject) => {
          timeout = setTimeout(() => {
            ctrl.abort();
            reject(new OtpError(0));
          }, 15000);
        }),
      ]);
    } finally {
      clearTimeout(timeout);
      if (request.current === ctrl) request.current = null;
    }
  }
  const input = useRef<React.ComponentRef<typeof TextInput>>(null);
  const busy = useRef(false);
  const alive = useRef(true);
  const retrying = useRef(false);
  const reduced = useReducedMotion();
  const m: Motion = {
    entry: useSharedValue(0),
    bend: useSharedValue(0),
    spin: useSharedValue(0),
    close: useSharedValue(0),
    tick: useSharedValue(0),
    error: useSharedValue(0),
    shake: useSharedValue(0),
    erase: useSharedValue(0),
  };
  const { entry } = m;
  useEffect(() => {
    alive.current = true;
    entry.value = withTiming(1, {
      duration: times.enter,
      easing: Easing.linear,
    });
    const timer = setInterval(
      () =>
        setSeconds(
          Math.max(0, Math.ceil((expires.current - Date.now()) / 1000)),
        ),
      500,
    );

    return () => {
      alive.current = false;
      request.current?.abort();
      clearInterval(timer);
    };
  }, [entry, reduced]);

  // Focus only after the newly rendered input has mounted.
  useEffect(() => {
    if (phase !== 'edit') return;
    const focus = setTimeout(
      () => {
        if (!busy.current) input.current?.focus();
      },
      retrying.current || reduced ? 90 : times.enter - 60,
    );
    return () => clearTimeout(focus);
  }, [phase, reduced]);
  useEffect(() => {
    if (!seconds && blocked.current && Date.now() >= blocked.current) {
      blocked.current = 0;
      setNotice('');
    }
  }, [seconds]);

  async function submit(value: string) {
    busy.current = true;
    input.current?.blur();
    Keyboard.dismiss();
    let result: Phase = 'checking';
    setNotice('');
    void run((signal) => verify(value, signal)).then(
      (response) => {
        if (!alive.current) return;
        if (response === true) result = 'success';
        else if (response === false) result = 'wrong';
        else if (
          response?.verified === true &&
          typeof response.proof === 'string' &&
          response.proof.trim()
        ) {
          proof.current = response.proof;
          result = 'success';
        } else result = 'offline';
      },
      (err) => {
        if (alive.current) throttled(err);
        result = 'offline';
      },
    );
    await pause(reduced ? 0 : 245);
    if (!alive.current) return;
    setPhase('checking');
    await pause(reduced ? 0 : times.wait);
    if (!alive.current) return;
    m.bend.value = withTiming(1, { duration: times.bend, easing: ease });
    await pause(reduced ? 0 : times.bend);
    if (!alive.current) return;
    // Always finish a revolution before the petals unfold into the original row.
    do {
      if (!reduced) {
        m.spin.value = 0;
        m.spin.value = withTiming(360, {
          duration: times.spin,
          easing: Easing.linear,
        });
      }
      await pause(reduced ? 100 : times.spin);
      if (!alive.current) return;
    } while (result === 'checking');
    const outcome = result as Phase;
    setPhase(outcome);
    if (outcome === 'success') {
      m.close.value = withTiming(1, { duration: 740, easing: ease });
      m.tick.value = withDelay(
        610,
        withTiming(1, { duration: 380, easing: Easing.inOut(Easing.quad) }),
      );
      await pause(reduced ? 0 : 900);
      if (alive.current) setComplete(true);
      return;
    }
    m.error.value = 1;
    m.bend.value = withTiming(0, { duration: times.open, easing: ease });
    await pause(reduced ? 0 : times.open);
    if (!alive.current) return;
    m.shake.value = withSequence(
      ...[-10, 9, -6, 4, 0].map((x) => withTiming(x, { duration: 68 })),
    );
    await pause(reduced ? 1300 : 700);
    if (!alive.current) return;
    m.error.value = 0;
    m.erase.value = withTiming(1, { duration: 620, easing: Easing.linear });
    await pause(reduced ? 0 : 630);
    if (!alive.current) return;
    retrying.current = true;
    setCode('');
    setPhase('edit');
    busy.current = false;
    m.erase.value = 0;
  }
  function change(text: string) {
    if (busy.current || sending || Date.now() < blocked.current) return;
    const next = cleanCode(text);
    setCode(next);
    if (next.length === 6) void submit(next);
  }
  async function sendAgain() {
    if (seconds || busy.current || sending) return;
    busy.current = true;
    setSending(true);
    try {
      const next = await run(resend);
      if (!alive.current) return;
      cooldown(delaySeconds(next));
      setCode('');
      setNotice('Code sent');
    } catch (err) {
      if (alive.current && !throttled(err))
        setNotice('Couldn’t resend. Please retry.');
    } finally {
      busy.current = false;
      if (alive.current) setSending(false);
    }
  }

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {phase !== 'success' && (
        <Pressable
          accessibilityRole="button"
          testID="otp-back"
          onPress={onBack}
          hitSlop={10}
          style={{
            position: 'absolute',
            left: 29,
            top: 75,
            height: 44,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 7,
          }}
        >
          <Svg width={20} height={20}>
            <Path
              d="M17 10H3 M9 4L3 10L9 16"
              stroke={ink}
              fill="none"
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
          <Text style={ui.medium}>Back</Text>
        </Pressable>
      )}
      <Animated.View
        testID={`otp-${phase}`}
        key={phase}
        entering={FadeIn.duration(240)}
        style={[ui.center, { top: 226 }]}
        accessibilityLiveRegion="polite"
      >
        <Text style={ui.title}>{title[phase]}</Text>
        {phase === 'edit' && (
          <>
            <Text style={[ui.regular, { marginTop: 5, color: '#535567' }]}>
              Enter the code sent to
            </Text>
            <Text numberOfLines={1} style={[ui.medium, { maxWidth: 380 }]}>
              {email}
            </Text>
          </>
        )}
        {phase === 'success' && (
          <Text style={[ui.regular, { marginTop: 6 }]}>
            Your email is confirmed.
          </Text>
        )}
        {(phase === 'wrong' || phase === 'offline') && (
          <Text style={[ui.regular, { marginTop: 6, color: '#cf304b' }]}>
            {phase === 'wrong'
              ? 'That code isn’t right.'
              : 'Couldn’t verify. Please try again.'}
          </Text>
        )}
      </Animated.View>
      <Tiles motion={m} code={code} focused={focused && phase === 'edit'} />
      {phase === 'edit' && (
        <>
          <TextInput
            testID="otp-code"
            ref={input}
            accessibilityLabel="Six-digit verification code"
            value={code}
            onChangeText={change}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            keyboardType="number-pad"
            inputMode="numeric"
            autoComplete={
              Platform.OS === 'android' ? 'sms-otp' : 'one-time-code'
            }
            caretHidden
            autoCorrect={false}
            editable={!sending && !(seconds > 0 && blocked.current > 0)}
            selectionColor="transparent"
            style={{
              position: 'absolute',
              left: 27,
              top: ROW - 39,
              width: 386,
              height: 78,
              color: 'transparent',
              fontSize: 28,
              opacity: 0.04,
            }}
          />
          <View style={[ui.center, { top: 446 }]}>
            <Pressable
              disabled={sending || seconds > 0}
              testID="otp-resend"
              onPress={sendAgain}
              accessibilityRole="button"
              style={{ padding: 12 }}
            >
              <Text
                style={[
                  ui.regular,
                  { fontSize: 15, color: seconds ? '#646577' : accent },
                ]}
              >
                {sending
                  ? 'Sending…'
                  : seconds
                    ? `Resend code in ${seconds}s`
                    : 'Resend code'}
              </Text>
            </Pressable>
            {!!notice && (
              <Text style={[ui.regular, { fontSize: 14 }]}>{notice}</Text>
            )}
          </View>
        </>
      )}
      {complete && (
        <Animated.View
          entering={FadeInDown.duration(320)}
          style={[ui.center, { bottom: 45 }]}
        >
          <Button
            testID="otp-continue"
            label={continueLabel}
            onPress={() => {
              if (continued.current) return;
              continued.current = true;
              onContinue(proof.current);
            }}
          />
        </Animated.View>
      )}
    </View>
  );
}
