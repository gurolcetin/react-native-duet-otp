import React, { useEffect, useState, useMemo } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
  View,
  Text,
  StyleSheet,
} from 'react-native';
import { colors, cells, pose, PITCH, CENTER, ROW } from './motion';
import { accent, Badge, ui } from './Art';

export function useReducedMotion() {
  const [enabled, set] = useState(false);
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (active) set(value);
      })
      .catch(() => {});
    const listener = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      set,
    );
    return () => {
      active = false;
      listener.remove();
    };
  }, []);
  return enabled;
}

export const timing = (
  v: Animated.Value,
  toValue: number,
  duration: number,
  easing = Easing.linear,
  delay = 0,
) =>
  Animated.timing(v, {
    toValue,
    duration,
    easing,
    delay,
    useNativeDriver: Platform.OS !== 'web',
    isInteraction: false,
  });

export function makeMotion() {
  return {
    curve: new Animated.Value(-1),
    spin: new Animated.Value(0),
    close: new Animated.Value(0),
    tick: new Animated.Value(0),
    shake: new Animated.Value(0),
    erase: new Animated.Value(0),
  };
}
type Motion = ReturnType<typeof makeMotion>;
const sample = (
  v: Animated.Value,
  inputRange: number[],
  outputRange: number[],
) => v.interpolate({ inputRange, outputRange, extrapolate: 'clamp' });

// Sample the original curve once. The native driver interpolates it in both
// directions, with -1 for the envelope, 0 for the row and 1 for the ring.
const points = Array.from({ length: 81 }, (_, i) => (i - 40) / 40);
const poses = cells.map((i) =>
  points.map((t) => pose(i, Math.min(1, t + 1), Math.max(0, t), 0, 0)),
);

function Tile({
  index,
  digit,
  motion: m,
  error,
  reduced,
}: {
  index: number;
  digit: string;
  motion: Motion;
  error: boolean;
  reduced: boolean;
}) {
  const [roll] = useState(() => new Animated.Value(0));
  useEffect(() => {
    roll.setValue(reduced ? 1 : 0);
    if (!digit || reduced) return;
    const anim = timing(roll, 1, 240, Easing.out(Easing.cubic));
    anim.start();
    return () => anim.stop();
  }, [digit, roll, reduced]);
  const { wrap, box, petal, strip } = useMemo(() => {
    const path = poses[index];
    const track = (fn: (p: ReturnType<typeof pose>) => number) =>
      sample(m.curve, points, path.map(fn));
    const start = (5 - index) * 0.135;
    return {
      wrap: {
        opacity: Animated.multiply(
          track((p) => p.opacity),
          sample(m.close, [0, 0.56, 1], [1, 1, 0]),
        ),
        transform: [
          { translateX: track((p) => p.x) },
          { translateY: track((p) => p.y - CENTER) },
          {
            rotate: m.curve.interpolate({
              inputRange: points,
              outputRange: path.map((p) => p.rotation + 'deg'),
            }),
          },
          {
            scale: Animated.multiply(
              track((p) => p.scale),
              sample(m.close, [0, 0.5, 1], [1, 1.36, 2.68]),
            ),
          },
        ],
      },
      box: { opacity: sample(m.curve, [0, 0.25], [1, 0]) },
      petal: {
        opacity: sample(m.curve, [0, 0.2], [0, 1]),
        backgroundColor: colors[index],
        transform: [
          { scaleX: sample(m.curve, [0, 1], [1, 0.91]) },
          { scaleY: sample(m.curve, [0, 1], [1.37, 1.41]) },
        ],
      },
      strip: Animated.add(
        Animated.multiply(roll, -148),
        sample(m.erase, [start, start + 0.325], [0, -78]),
      ),
    };
  }, [index, m, roll]);
  const num = Number(digit);
  return (
    <Animated.View style={[styles.tile, wrap]}>
      <Animated.View
        style={[
          styles.box,
          box,
          { borderColor: error ? '#f15268' : '#d2d4dd' },
        ]}
      >
        {!!digit && (
          <Animated.View
            style={[styles.strip, { transform: [{ translateY: strip }] }]}
          >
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

      <Animated.View style={[styles.petal, { borderRadius: 27 }, petal]} />
    </Animated.View>
  );
}
function Cursor({
  index,
  active,
  reduced,
  curve,
}: {
  index: number;
  active: boolean;
  reduced: boolean;
  curve: Animated.Value;
}) {
  const [x] = useState(() => new Animated.Value(index));
  const [blink] = useState(() => new Animated.Value(1));
  useEffect(() => {
    const move = timing(x, index, reduced ? 0 : 150);
    const flash = Animated.loop(
      Animated.sequence([timing(blink, 0.06, 560), timing(blink, 1, 560)]),
    );
    blink.setValue(1);
    move.start();
    if (active && !reduced) flash.start();
    return () => {
      move.stop();
      flash.stop();
    };
  }, [index, active, reduced, x, blink]);
  if (!active) return null;
  return (
    <Animated.View
      style={[
        styles.tile,
        styles.cursor,
        {
          top: ROW - 37,
          opacity: sample(curve, [-0.22, 0], [0, 1]),
          transform: [
            { translateX: sample(x, [0, 5], [-2.5 * PITCH, 2.5 * PITCH]) },
          ],
        },
      ]}
    >
      <Animated.View
        style={{
          width: 1.7,
          height: 30,
          backgroundColor: accent,
          opacity: blink,
        }}
      />
    </Animated.View>
  );
}

function Check({ motion: m }: { motion: Motion }) {
  return (
    <Animated.View
      style={{
        position: 'absolute',
        top: CENTER - 65,
        left: 155,
        opacity: sample(m.close, [0.35, 0.72], [0, 1]),
        transform: [
          { scale: sample(m.close, [0, 0.62, 0.86, 1], [0.4, 0.86, 1.06, 1]) },
        ],
      }}
    >
      <Badge />
      {[
        { left: 37, top: 61, width: 24, rotate: '45deg', range: [0, 0.37] },
        { left: 46, top: 53, width: 47, rotate: '-45deg', range: [0.36, 1] },
      ].map(({ left, top, width, rotate, range }) => (
        <View
          key={left}
          style={{
            position: 'absolute',
            top,
            left,
            width,
            transform: [{ rotate }],
          }}
        >
          <Animated.View
            style={[
              styles.stroke,
              {
                width,
                opacity: sample(m.tick, [range[0], range[0] + 0.04], [0, 1]),
                transform: [
                  { translateX: sample(m.tick, range, [-width / 2, 0]) },
                  { scaleX: sample(m.tick, range, [0, 1]) },
                ],
              },
            ]}
          />
        </View>
      ))}
    </Animated.View>
  );
}

export function Tiles({
  code,
  focused,
  motion: m,
  error,
  reduced,
}: {
  code: string;
  focused: boolean;
  motion: Motion;
  error: boolean;
  reduced: boolean;
}) {
  const turn = useMemo(
    () =>
      Animated.add(m.spin, Animated.multiply(m.close, 65)).interpolate({
        inputRange: [0, 425],
        outputRange: ['0deg', '425deg'],
      }),
    [m],
  );
  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Animated.View
        style={{
          position: 'absolute',
          left: 0,
          top: CENTER - 220,
          width: 440,
          height: 440,
          transform: [
            { translateX: m.shake },
            { rotate: turn },
            { scale: sample(m.close, [0, 1], [1, 0.28]) },
          ],
        }}
      >
        {cells.map((i) => (
          <Tile
            key={i}
            index={i}
            digit={code[i] ?? ''}
            motion={m}
            error={error}
            reduced={reduced}
          />
        ))}
      </Animated.View>
      <Cursor
        index={Math.min(5, code.length)}
        active={focused}
        reduced={reduced}
        curve={m.curve}
      />
      <Check motion={m} />
    </View>
  );
}
const styles = StyleSheet.create({
  tile: {
    position: 'absolute',
    left: 193,
    top: 183,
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
