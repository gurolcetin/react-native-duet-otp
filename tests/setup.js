// JS renderer: keep React Native host elements, stub only native animation and font loading.
jest.mock('react-native-reanimated', () => {
  const { View, Easing } = require('react-native');
  const React = require('react');
  const effect = { duration: () => undefined };
  return {
    __esModule: true,
    default: { View },
    Easing,
    FadeIn: effect,
    FadeInDown: effect,
    useReducedMotion: () => false,
    useSharedValue: (value) => React.useRef({ value }).current,
    useAnimatedStyle: (fn) => fn(),
    withTiming: (x) => x,
    withDelay: (_, x) => x,
    withSequence: (...xs) => xs.at(-1),
    withRepeat: (x) => x,
    cancelAnimation: () => {},
    interpolateColor: (_value, _stops, colors) => colors[0],
  };
});
jest.mock('expo-font', () => ({ useFonts: () => [true, null] }));
