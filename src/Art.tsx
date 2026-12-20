import React from 'react';
import { StyleSheet, Text, Pressable, View } from 'react-native';
import Svg, {
  ClipPath,
  Defs,
  G,
  LinearGradient,
  Path,
  Rect,
  Stop,
  Circle,
} from 'react-native-svg';
import { lerp, smooth } from './motion';

export const ink = '#111537',
  accent = '#514bdc';
export const ui = StyleSheet.create({
  regular: { fontFamily: 'Outfit_400Regular', color: ink, fontSize: 16 },
  medium: { fontFamily: 'Outfit_500Medium', color: ink, fontSize: 17 },
  title: {
    fontFamily: 'Outfit_400Regular',
    color: ink,
    fontSize: 34,
    lineHeight: 45,
    letterSpacing: -1.05,
  },
  center: { position: 'absolute', width: 440, alignItems: 'center' },
});

function Gradient({
  id,
  a,
  b,
  horizontal = false,
}: {
  id: string;
  a: string;
  b: string;
  horizontal?: boolean;
}) {
  return (
    <LinearGradient
      id={id}
      x1="0%"
      x2={horizontal ? '100%' : '0%'}
      y1="0%"
      y2={horizontal ? '0%' : '100%'}
    >
      <Stop offset="0" stopColor={a} />
      <Stop offset="1" stopColor={b} />
    </LinearGradient>
  );
}

function Seal({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${r / 20})`}>
      <Defs>
        <Gradient id="pearl" a="#94e1ff" b="#efb2f5" horizontal />
      </Defs>
      <Path d="M-19 5 A20 20 0 0 1 18 -9 C 0 -16 -1 11 -19 5" fill="white" />
      <Path
        d="M-18 9 A20 20 0 0 0 19 -5 C 0 -11 -1 16 -18 9"
        fill="url(#pearl)"
      />
    </G>
  );
}

// The two side flaps and then the lid close over the header as it shrinks.
export function Paper({ t }: { t: number }) {
  const fold = smooth((t - 0.08) / 0.42),
    lid = smooth((t - 0.36) / 0.23),
    settle = smooth((t - 0.59) / 0.41);
  const w = lerp(lerp(440, 226, fold), 110, settle);
  const h = lerp(lerp(446, 155, fold), 75, settle);
  const cy = lerp(lerp(223, 213, fold), 166, settle);
  const f = fold * 0.52,
    tip = h * (0.12 + 0.52 * lid);
  const r = 13 * fold * (1 - 0.48 * settle);
  return (
    <View
      style={{
        position: 'absolute',
        left: 220 - w / 2,
        top: cy - h / 2,
        width: w,
        height: h,
      }}
      pointerEvents="none"
    >
      <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        <Defs>
          <Gradient id="navy" a="#0c103f" b="#17207c" horizontal />
          <Gradient id="blue" a="#292992" b="#505ded" horizontal />
          <Gradient id="sky" a="#475bef" b="#8addff" horizontal />
          <Gradient id="iris" a="#7065ec" b="#c7adff" horizontal />
          <Gradient id="pink" a="#ac73ef" b="#f4aeed" horizontal />
          <Gradient id="paper" a="#646aec" b="#4446d7" />
          <Gradient id="lid" a="#878af9" b="#5e60e2" />
          <ClipPath id="round">
            <Rect width={w} height={h} rx={r} />
          </ClipPath>
        </Defs>
        <G clipPath="url(#round)">
          <G transform={`scale(${w / 440} ${h / 446})`}>
            <Path d="M0 0H440V397C265 396 132 445 0 445Z" fill="url(#navy)" />
            <Path
              d="M0 171 C167 254 304 -70 440 -62 L440 292 C300 238 142 347 0 245Z"
              fill="url(#blue)"
            />
            <Path
              d="M0 213 C156 327 281 50 440 82 L440 295 C303 238 142 347 0 245Z"
              fill="url(#sky)"
            />
            <Path
              d="M0 227 C163 332 303 123 440 152 L440 295 C303 238 142 347 0 245Z"
              fill="url(#iris)"
            />
            <Path
              d="M0 245 C183 339 308 166 440 225 L440 295 C303 238 142 347 0 245Z"
              fill="url(#pink)"
            />
          </G>
          <Rect width={w} height={h} fill="#484add" opacity={lid} />
          <Path
            d={`M0 0 L${w * f} ${h * 0.56} L0 ${h} Z M${w} 0 L${w * (1 - f)} ${h * 0.56} L${w} ${h}Z`}
            fill="#494edb"
            opacity={fold}
          />
          <Path
            d={`M0 ${h} L${w / 2} ${h * (1 - 0.58 * fold)} L${w} ${h}Z`}
            opacity={fold}
            stroke="#7479ef"
            strokeWidth={w / 180}
            fill="url(#paper)"
          />
          <Path
            d={`M0 0 H${w} L${w * 0.54} ${tip} Q${w * 0.5} ${tip + h * 0.06} ${w * 0.46} ${tip}Z`}
            opacity={lid}
            fill="url(#lid)"
          />
          <Seal
            x={lerp(46, w / 2, fold)}
            y={lerp(97, h * 0.54, fold)}
            r={lerp(16, w * 0.109, fold)}
          />
        </G>
      </Svg>
    </View>
  );
}

function rosette() {
  const pts = [];
  for (let n = 0; n < 120; n++) {
    const a = (n * Math.PI) / 60,
      r = 61 + 2.5 * Math.cos(6 * a);
    pts.push(
      (n ? 'L' : 'M') + (65 + Math.cos(a) * r) + ' ' + (65 + Math.sin(a) * r),
    );
  }
  return pts.join(' ') + 'Z';
}
const contour = rosette();
export function Badge() {
  return (
    <Svg width={130} height={130} viewBox="0 0 130 130">
      <Defs>
        <Gradient id="verified" a="#d754db" b="#5449ee" />
      </Defs>
      <Path d={contour} fill="url(#verified)" />
    </Svg>
  );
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
        <Svg width={382} height={57}>
          <Defs>
            <Gradient id="action" a="#665bea" b="#4147d3" horizontal />
          </Defs>
          <Rect rx={16} width={382} height={57} fill="url(#action)" />
        </Svg>
      </View>
      <Text style={[ui.medium, { color: 'white' }]}>{label}</Text>
    </Pressable>
  );
}
