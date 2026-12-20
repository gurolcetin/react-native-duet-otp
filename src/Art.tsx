import React from 'react';
import { Image, StyleSheet, Text, Pressable, View } from 'react-native';
import { lerp, smooth } from './motion';

export const ink = '#111537',
  accent = '#514bdc';
export const ui = StyleSheet.create({
  regular: { fontWeight: '400', color: ink, fontSize: 16 },
  medium: { fontWeight: '500', color: ink, fontSize: 17 },
  title: {
    fontWeight: '400',
    color: ink,
    fontSize: 34,
    lineHeight: 45,
    letterSpacing: -1.05,
  },
  center: { position: 'absolute', width: 440, alignItems: 'center' },
});

// Static images are bundled by Metro. Each flap still moves independently.
const art = {
  waves: require('./waves.png'),
  seal: require('./seal.png'),
  bottom: require('./bottom.png'),
  lid: require('./lid.png'),
  badge: require('./badge.png'),
  action: require('./action.png'),
};

// The two side flaps and then the lid close over the header as it shrinks.
export function Paper({ t }: { t: number }) {
  const fold = smooth((t - 0.08) / 0.42),
    lid = smooth((t - 0.36) / 0.23),
    settle = smooth((t - 0.59) / 0.41);
  const w = lerp(lerp(440, 226, fold), 110, settle);
  const h = lerp(lerp(446, 155, fold), 75, settle);
  const cy = lerp(lerp(223, 213, fold), 166, settle);
  const f = fold * 0.52,
    tip = h * (0.15 + 0.52 * lid);
  const radius = lerp(16, w * 0.109, fold) * 1.05;
  const r = 13 * fold * (1 - 0.48 * settle);
  return (
    <View
      style={{
        position: 'absolute',
        left: 220 - w / 2,
        top: cy - h / 2,
        width: w,
        height: h,
        overflow: 'hidden',
        borderRadius: r,
      }}
      pointerEvents="none"
    >
      {lid < 1 && (
        <Image
          source={art.waves}
          resizeMode="stretch"
          style={{ width: w, height: h }}
        />
      )}
      <View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: '#484add', opacity: lid },
        ]}
      />
      {fold > 0 && (
        <>
          {(['left', 'right'] as const).map((side) => (
            <View
              key={side}
              style={{
                position: 'absolute',
                top: 0,
                [side]: 0,
                width: 0,
                height: 0,
                borderColor: 'transparent',
                borderTopWidth: h * 0.56,
                borderBottomWidth: h * 0.44,
                borderLeftColor: '#494edb',
                borderLeftWidth: w * f,
                opacity: fold,
                transform: [{ scaleX: side === 'left' ? 1 : -1 }],
              }}
            />
          ))}
          <Image
            source={art.bottom}
            resizeMode="stretch"
            style={{
              position: 'absolute',
              bottom: 0,
              width: w,
              height: h * 0.58 * fold,
              opacity: fold,
            }}
          />
          <Image
            source={art.lid}
            resizeMode="stretch"
            style={{
              position: 'absolute',
              top: 0,
              width: w,
              height: tip,
              opacity: lid,
            }}
          />
        </>
      )}
      <Image
        source={art.seal}
        style={{
          position: 'absolute',
          width: radius * 2,
          height: radius * 2,
          left: lerp(46, w / 2, fold) - radius,
          top: lerp(97, h * 0.54, fold) - radius,
        }}
      />
    </View>
  );
}

export function Badge() {
  return <Image source={art.badge} style={{ width: 130, height: 130 }} />;
}

export function Button({
  label,
  onPress,
  testID,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  testID?: string;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      testID={testID}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        width: 382,
        height: 57,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.55 : pressed ? 0.8 : 1,
      })}
    >
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Image source={art.action} style={{ width: 382, height: 57 }} />
      </View>
      <Text style={[ui.medium, { color: 'white' }]}>{label}</Text>
    </Pressable>
  );
}
