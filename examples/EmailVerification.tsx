import React, { useEffect, useRef, useState } from 'react';
import { Button, Text, TextInput, View } from 'react-native';
import { createOtpClient, OtpError, OtpScreen, type OtpSession } from '../src';

type Props = {
  baseUrl: string;
  onVerified: (proof: string) => void;
  onCancel: () => void;
};

// Pass an HTTPS base URL that implements the three endpoints in README.md.
export function EmailVerification({ baseUrl, onVerified, onCancel }: Props) {
  const [email, setEmail] = useState('');
  const [session, setSession] = useState<OtpSession | null>(null);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState('');
  const startRequest = useRef<AbortController | null>(null);
  useEffect(() => () => startRequest.current?.abort(), []);
  async function start() {
    if (startRequest.current || !email.trim()) return;
    const controller = new AbortController();
    startRequest.current = controller;
    setMessage('');
    setSending(true);
    try {
      const next = await createOtpClient({ baseUrl }).start(
        email,
        controller.signal,
      );
      if (!controller.signal.aborted) setSession(next);
    } catch (error) {
      if (!controller.signal.aborted)
        setMessage(
          error instanceof OtpError && error.status === 429
            ? 'Lütfen ' +
                (error.retryAfter ?? 30) +
                ' saniye sonra tekrar deneyin.'
            : 'Kod gönderilemedi. Lütfen tekrar deneyin.',
        );
    } finally {
      startRequest.current = null;
      if (!controller.signal.aborted) setSending(false);
    }
  }
  if (session)
    return (
      <OtpScreen
        {...session}
        continueLabel="Devam et"
        onBack={() => setSession(null)}
        onContinue={(proof) => {
          if (proof) onVerified(proof);
        }}
      />
    );
  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: 28, gap: 16 }}>
      <Text>E-posta adresi</Text>
      <TextInput
        value={email}
        editable={!sending}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        accessibilityLabel="E-posta adresi"
        style={{
          padding: 12,
          borderWidth: 1,
          borderColor: '#aaa',
          borderRadius: 12,
        }}
      />
      {!!message && <Text accessibilityLiveRegion="polite">{message}</Text>}
      <Button
        title={sending ? 'Gönderiliyor…' : 'Kod gönder'}
        onPress={start}
        disabled={sending || !email.trim()}
      />
      <Button
        title="Vazgeç"
        onPress={() => {
          startRequest.current?.abort();
          onCancel();
        }}
      />
    </View>
  );
}
