import React from 'react';
import { View, useWindowDimensions, ActivityIndicator } from 'react-native';
import { useFonts } from 'expo-font';
import { Outfit_400Regular } from '@expo-google-fonts/outfit/400Regular';
import { Outfit_500Medium } from '@expo-google-fonts/outfit/500Medium';
import { Paper, accent } from './Art';
import { Verification, type VerificationProps } from './Verification';

export function Artboard({ children }: { children: React.ReactNode }) {
  const { width, height } = useWindowDimensions();
  const scale = Math.max(0.01, Math.min(width / 440, height / 802, 1.16));
  const [loaded, error] = useFonts({ Outfit_400Regular, Outfit_500Medium });
  if (!loaded && !error) return <ActivityIndicator color={accent} />;
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: '#f1f2fa',
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <View
        style={{
          width: 440,
          height: Math.min(980, height / scale),
          transform: [{ scale }],
          backgroundColor: 'white',
          overflow: 'hidden',
        }}
      >
        {children}
      </View>
    </View>
  );
}

// Mount as a full-screen route. A new email starts a separate verification.
export function OtpScreen(props: VerificationProps) {
  return (
    <Artboard>
      <Paper t={1} />
      <Verification key={props.email} {...props} />
    </Artboard>
  );
}
