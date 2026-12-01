import { GlassView, isLiquidGlassAvailable, type GlassViewProps } from 'expo-glass-effect';
import type { PropsWithChildren } from 'react';
import { Platform, StyleSheet } from 'react-native';

type GlassCardProps = PropsWithChildren<
  Pick<GlassViewProps, 'isInteractive' | 'tintColor' | 'style'> & {
    clear?: boolean;
  }
>;

const liquidGlassAvailable = Platform.OS === 'ios' && isLiquidGlassAvailable();

export function GlassCard({
  children,
  clear = false,
  isInteractive = false,
  tintColor,
  style,
}: GlassCardProps) {
  return (
    <GlassView
      glassEffectStyle={clear ? 'clear' : 'regular'}
      isInteractive={isInteractive}
      tintColor={tintColor}
      style={[styles.card, !liquidGlassAvailable && styles.fallback, style]}>
      {children}
    </GlassView>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 28,
    overflow: 'hidden',
  },
  fallback: {
    backgroundColor: 'rgba(255,255,255,0.88)',
    borderColor: 'rgba(255,255,255,0.62)',
    borderWidth: StyleSheet.hairlineWidth,
  },
});
