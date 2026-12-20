import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  type SharedValue,
  Easing,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withRepeat,
  cancelAnimation,
  useReducedMotion,
} from 'react-native-reanimated';
import {
  colors,
  cells,
  pose,
  PITCH,
  CENTER,
  ROW,
  smooth,
  unit,
} from './motion';
import { accent, Badge, ui } from './Art';

export type Motion = Record<
  'entry' | 'bend' | 'spin' | 'close' | 'tick' | 'shake' | 'error' | 'erase',
  SharedValue<number>
>;

function Tile({
  index,
  digit,
  motion: m,
}: {
  index: number;
  digit: string;
  motion: Motion;
}) {
  const roll = useSharedValue(0);
  useEffect(() => {
    if (!digit) {
      roll.value = 0;
      return;
    }
    roll.value = 0;
    roll.value = withTiming(1, {
      duration: 240,
      easing: Easing.out(Easing.cubic),
    });
  }, [digit, roll]);

  const wrap = useAnimatedStyle(() => {
    const p = pose(
      index,
      m.entry.value,
      m.bend.value,
      m.spin.value,
      m.close.value,
    );
    return {
      opacity: p.opacity,
      transform: [
        { translateX: p.x + m.shake.value },
        { translateY: p.y - ROW },
        { rotate: p.rotation + 'deg' },
        { scale: p.scale },
      ],
    };
  });
  const box = useAnimatedStyle(() => ({
    borderColor: m.error.value > 0.5 ? '#f15268' : '#d2d4dd',
    opacity: 1 - smooth(m.bend.value * 4),
  }));
  const petal = useAnimatedStyle(() => {
    const b = m.bend.value;
    return {
      opacity: smooth(b * 5),
      backgroundColor: interpolateColor(
        index * 30 -
          75 +
          smooth((b - 0.62) / 0.38) *
            (pose(index, 1, 1, m.spin.value, m.close.value).y -
              CENTER -
              (index * 30 - 75)),
        [-75, 0, 75],
        ['#d74bd9', '#a34ced', '#5349ec'],
      ),
      borderRadius: 14 + 13 * smooth(b * 1.5),
      transform: [{ scaleX: 1 - b * 0.09 }, { scaleY: 1.37 + b * 0.04 }],
    };
  });
  const strip = useAnimatedStyle(() => ({
    transform: [
      {
        translateY:
          -roll.value * 148 -
          78 * smooth((m.erase.value - (5 - index) * 0.135) / 0.325),
      },
    ],
  }));
  const num = Number(digit);
  return (
    <Animated.View style={[styles.tile, wrap]}>
      <Animated.View style={[styles.box, box]}>
        {!!digit && (
          <Animated.View style={[styles.strip, strip]}>
            {[(num + 8) % 10, (num + 9) % 10, num].map((d, j) => (
              <Text
                key={j}
                style={[
                  ui.regular,
                  styles.number,
                  { opacity: j === 2 ? 1 : 0.42 },
                ]}
              >
                {d}
              </Text>
            ))}
          </Animated.View>
        )}
      </Animated.View>
      <Animated.View
        style={[styles.petal, { backgroundColor: colors[index] }, petal]}
      />
    </Animated.View>
  );
}

function Cursor({
  index,
  active,
  entry,
}: {
  index: number;
  active: boolean;
  entry: SharedValue<number>;
}) {
  const x = useSharedValue(index),
    blink = useSharedValue(1);
  const reduced = useReducedMotion();
  useEffect(() => {
    x.value = withTiming(index, { duration: 150 });
    blink.value = 1;
    if (active && !reduced)
      blink.value = withRepeat(withTiming(0.06, { duration: 560 }), -1, true);
    return () => cancelAnimation(blink);
  }, [active, index, x, blink, reduced]);
  const outline = useAnimatedStyle(() => ({
    opacity: active ? smooth((entry.value - 0.78) / 0.22) : 0,
    transform: [{ translateX: (x.value - 2.5) * PITCH }],
  }));
  const caret = useAnimatedStyle(() => ({ opacity: blink.value }));
  return (
    <Animated.View style={[styles.tile, styles.cursor, outline]}>
      <Animated.View
        style={[{ width: 1.7, height: 30, backgroundColor: accent }, caret]}
      />
    </Animated.View>
  );
}

function Check({ motion: m }: { motion: Motion }) {
  const badge = useAnimatedStyle(() => ({
    opacity: smooth((m.close.value - 0.35) / 0.37),
    transform: [
      {
        scale:
          0.4 +
          0.6 * m.close.value +
          0.135 * Math.sin(Math.PI * m.close.value ** 3),
      },
    ],
  }));
  const short = useAnimatedStyle(() => ({
    width: 24 * unit(m.tick.value * 2.7),
  }));
  const long = useAnimatedStyle(() => ({
    width: 47 * unit((m.tick.value - 0.36) / 0.64),
  }));
  return (
    <Animated.View
      style={[{ position: 'absolute', top: CENTER - 65, left: 155 }, badge]}
    >
      <Badge />
      <View
        style={{
          position: 'absolute',
          top: 61,
          left: 37,
          width: 24,
          transform: [{ rotate: '45deg' }],
        }}
      >
        <Animated.View style={[styles.stroke, short]} />
      </View>
      <View
        style={{
          position: 'absolute',
          top: 53,
          left: 46,
          width: 47,
          transform: [{ rotate: '-45deg' }],
        }}
      >
        <Animated.View style={[styles.stroke, long]} />
      </View>
    </Animated.View>
  );
}

export function Tiles({
  code,
  motion,
  focused,
}: {
  code: string;
  motion: Motion;
  focused: boolean;
}) {
  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {cells.map((i) => (
        <Tile key={i} digit={code[i] ?? ''} index={i} motion={motion} />
      ))}
      <Cursor
        index={Math.min(5, code.length)}
        active={focused && code.length < 6}
        entry={motion.entry}
      />
      <Check motion={motion} />
    </View>
  );
}
const styles = StyleSheet.create({
  tile: {
    position: 'absolute',
    left: 193,
    top: ROW - 37,
    width: 54,
    height: 74,
    alignItems: 'center',
    justifyContent: 'center',
  },
  box: {
    width: 54,
    height: 74,
    borderRadius: 14,
    borderWidth: 1.5,
    backgroundColor: 'white',
    overflow: 'hidden',
  },
  petal: { position: 'absolute', width: 54, height: 54 },
  strip: { position: 'absolute', left: 0, right: 0, top: -1.5 },
  number: {
    fontSize: 30,
    lineHeight: 74,
    textAlign: 'center',
    height: 74,
    includeFontPadding: false,
  },
  cursor: { borderWidth: 2, borderColor: accent, borderRadius: 14 },
  stroke: { height: 8, backgroundColor: 'white', borderRadius: 4 },
});
