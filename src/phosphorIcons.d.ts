/**
 * src/icons.ts imports Phosphor icons one by one from the package's TypeScript sources,
 * which pass `className` to <Svg> (a react-native-svg web-only prop). This keeps them
 * type-checking under our strict settings; it changes nothing at runtime.
 */
import 'react-native-svg';

declare module 'react-native-svg' {
  interface SvgProps {
    className?: string;
  }
}
