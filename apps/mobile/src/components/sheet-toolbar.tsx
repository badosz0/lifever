import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppSymbol } from '@/components/symbol';

type SheetToolbarAction = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
};

type SheetToolbarProps = {
  title: string;
  onClose: () => void;
  closeLabel?: string;
  action?: SheetToolbarAction;
};

export function SheetToolbar({ title, onClose, closeLabel, action }: SheetToolbarProps) {
  return (
    <SafeAreaView edges={['top']}>
      <View className="h-14 flex-row items-center px-4">
        <View className="w-20 items-start">
          <Pressable
            accessibilityLabel={closeLabel ?? 'Close'}
            accessibilityRole="button"
            hitSlop={8}
            onPress={onClose}
            className="h-11 min-w-11 justify-center active:opacity-40">
            {closeLabel ? (
              <Text className="text-[16px] font-normal text-lifever dark:text-lifever-dark">
                {closeLabel}
              </Text>
            ) : (
              <AppSymbol name="xmark" size={15} color="#8E8E93" weight="bold" />
            )}
          </Pressable>
        </View>
        <Text
          accessibilityRole="header"
          numberOfLines={1}
          className="min-w-0 flex-1 text-center text-[17px] font-semibold text-ink dark:text-ink-dark">
          {title}
        </Text>
        <View className="w-20 items-end">
          {action ? (
            <Pressable
              accessibilityRole="button"
              disabled={action.disabled}
              hitSlop={8}
              onPress={action.onPress}
              className="h-11 justify-center active:opacity-40 disabled:opacity-35">
              <Text className="text-[16px] font-semibold text-lifever dark:text-lifever-dark">
                {action.label}
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    </SafeAreaView>
  );
}
