import React from 'react';
import { View, useWindowDimensions } from 'react-native';
import { Paper } from './Art';
import { Verification, type VerificationProps } from './Verification';

export function Artboard({ children }: { children: React.ReactNode }) {
  const { width, height } = useWindowDimensions();
  const scale = Math.max(0.01, Math.min(width / 440, height / 802, 1.16));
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
