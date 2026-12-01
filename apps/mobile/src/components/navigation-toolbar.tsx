import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppSymbol, type AppSymbolName } from '@/components/symbol';

type NavigationToolbarAction = {
  accessibilityLabel?: string;
  label?: string;
  symbol?: AppSymbolName;
  color?: string;
  onPress: () => void;
  disabled?: boolean;
};

type NavigationToolbarProps = {
  title: string;
  backLabel: string;
  onBack: () => void;
  action?: NavigationToolbarAction;
};

export function NavigationToolbar({
  title,
  backLabel,
  onBack,
  action,
}: NavigationToolbarProps) {
  return (
    <SafeAreaView edges={['top']}>
      <View className="h-12 flex-row items-center px-3">
        <View className="w-24 items-start">
          <Pressable
            accessibilityLabel={`Back to ${backLabel}`}
            accessibilityRole="button"
            hitSlop={8}
            onPress={onBack}
            className="h-11 flex-row items-center active:opacity-40">
            <AppSymbol name="chevron.left" size={16} color="#007AFF" weight="semibold" />
            <Text numberOfLines={1} className="ml-0.5 max-w-20 text-[16px] text-lifever dark:text-lifever-dark">
              {backLabel}
            </Text>
          </Pressable>
        </View>
        <Text
          accessibilityRole="header"
          numberOfLines={1}
          className="min-w-0 flex-1 text-center text-[17px] font-semibold text-ink dark:text-ink-dark">
          {title}
        </Text>
        <View className="w-24 items-end">
          {action ? (
            <Pressable
              accessibilityLabel={action.accessibilityLabel ?? action.label}
              accessibilityRole="button"
              disabled={action.disabled}
              hitSlop={8}
              onPress={action.onPress}
              className="h-11 min-w-11 items-end justify-center active:opacity-40 disabled:opacity-35">
              {action.symbol ? (
                <AppSymbol name={action.symbol} size={19} color={action.color ?? '#007AFF'} />
              ) : (
                <Text className="text-[16px] font-semibold text-lifever dark:text-lifever-dark">
                  {action.label}
                </Text>
              )}
            </Pressable>
          ) : null}
        </View>
      </View>
    </SafeAreaView>
  );
}
