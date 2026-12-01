import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { StyleProp, ViewStyle } from 'react-native';

export type AppSymbolName = Extract<SymbolViewProps['name'], string>;

type SymbolProps = {
  name: AppSymbolName;
  color?: string;
  size?: number;
  weight?: SymbolViewProps['weight'];
  style?: StyleProp<ViewStyle>;
};

export function AppSymbol({
  name,
  color = '#007AFF',
  size = 20,
  weight = 'semibold',
  style,
}: SymbolProps) {
  return (
    <SymbolView
      name={name}
      size={size}
      weight={weight}
      tintColor={color}
      style={[{ width: size, height: size }, style]}
    />
  );
}
