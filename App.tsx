import React, { useEffect, useState } from 'react';
import {
  Keyboard,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useReducedMotion } from 'react-native-reanimated';
import { Artboard } from './src/OtpScreen';
import { Paper, Button, ui, accent } from './src/Art';
import { Verification } from './src/Verification';
import { smooth, times } from './src/motion';

// This demo never sends an email. Replace these callbacks with your API.
const DEMO_CODE = '090810';
const verify = async (value: string) => value === DEMO_CODE;
const send = async () =>
  new Promise<void>((resolve) => setTimeout(resolve, 350));

function Demo() {
  const reduced = useReducedMotion();
  const [email, setEmail] = useState('hello@example.com');
  const [stage, setStage] = useState<'intro' | 'sending' | 'folding' | 'otp'>(
    'intro',
  );
  const [t, setT] = useState(0);
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  useEffect(() => {
    if (stage !== 'folding') return;
    let id: number;
    const start = performance.now();
    const step = () => {
      const p = reduced
        ? 1
        : Math.min(1, (performance.now() - start) / times.fold);
      setT(p);
      if (p < 1) id = requestAnimationFrame(step);
      else setStage('otp');
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [stage, reduced]);
  async function begin() {
    if (!valid || stage !== 'intro') return;
    Keyboard.dismiss();
    setStage('sending');
    await send();
    setStage('folding');
  }
  function reset() {
    setStage('intro');
    setT(0);
  }
  return (
    <Artboard>
      <StatusBar barStyle={t > 0.25 ? 'dark-content' : 'light-content'} />
      <Paper t={t} />
      {stage !== 'otp' && (
        <View
          pointerEvents={stage === 'intro' ? 'auto' : 'none'}
          style={[
            StyleSheet.absoluteFill,
            {
              opacity: 1 - smooth(t / 0.17),
              transform: [{ translateY: 20 * smooth(t / 0.17) }],
            },
          ]}
        >
          <Text
            style={[
              ui.medium,
              {
                position: 'absolute',
                top: 82,
                left: 71,
                color: 'white',
                fontSize: 22,
              },
            ]}
          >
            Duet
          </Text>
          <View style={{ position: 'absolute', top: 318, left: 30 }}>
            <Text
              style={[
                ui.title,
                { fontSize: 42, lineHeight: 54, color: 'white' },
              ]}
            >
              Welcome Back
            </Text>
            <Text style={[ui.regular, { color: '#d4d6ef' }]}>
              Pick up right where you left off.
            </Text>
          </View>
          <View
            style={{ position: 'absolute', top: 466, left: 29, width: 382 }}
          >
            <Text style={[ui.regular, { fontSize: 14, color: '#676986' }]}>
              Email
            </Text>
            <TextInput
              testID="duet-email"
              accessibilityLabel="Email"
              autoCapitalize="none"
              keyboardType="email-address"
              autoCorrect={false}
              onSubmitEditing={begin}
              value={email}
              onChangeText={setEmail}
              returnKeyType="go"
              style={[
                ui.regular,
                {
                  fontSize: 19,
                  paddingVertical: 7,
                  borderBottomWidth: 1.5,
                  borderBottomColor: accent,
                },
              ]}
            />
            <Pressable
              accessibilityRole="button"
              disabled={!valid}
              onPress={begin}
              style={{ alignSelf: 'flex-end', paddingVertical: 21 }}
            >
              <Text style={[ui.medium, { fontSize: 15, color: accent }]}>
                Forgot password?
              </Text>
            </Pressable>
            <Button
              testID="duet-start"
              disabled={!valid || stage !== 'intro'}
              label={
                stage === 'sending' ? 'Sending code…' : 'Send verification code'
              }
              onPress={begin}
            />
            <View style={{ marginTop: 29, alignItems: 'center' }}>
              <Text style={[ui.regular, { fontSize: 15, color: '#666985' }]}>
                Demo code{' '}
                <Text style={[ui.medium, { letterSpacing: 2 }]}>
                  {DEMO_CODE}
                </Text>
              </Text>
              <Text
                style={[
                  ui.regular,
                  { marginTop: 5, fontSize: 14, color: '#73758b' },
                ]}
              >
                Try any other code to see the retry animation.
              </Text>
            </View>
          </View>
        </View>
      )}
      {stage === 'otp' && (
        <Verification
          email={email.trim()}
          verify={verify}
          resend={send}
          onBack={reset}
          onContinue={reset}
          continueLabel="Back to log in"
        />
      )}
    </Artboard>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <Demo />
    </SafeAreaProvider>
  );
}
