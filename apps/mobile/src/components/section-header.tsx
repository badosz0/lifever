import { Pressable, Text, View } from 'react-native';

import { AppSymbol } from '@/components/symbol';

type SectionHeaderProps = {
  title: string;
  detail?: string;
  onPress?: () => void;
};

export function SectionHeader({ title, detail, onPress }: SectionHeaderProps) {
  return (
    <View className="mb-2 flex-row items-center justify-between px-1">
      <Text className="text-[13px] font-semibold uppercase tracking-[0.8px] text-muted dark:text-muted-dark">
        {title}
      </Text>
      {detail ? (
        <Pressable
          accessibilityRole={onPress ? 'button' : undefined}
          hitSlop={12}
          onPress={onPress}
          className="flex-row items-center gap-1">
          <Text className="text-[13px] font-medium text-lifever dark:text-lifever-dark">{detail}</Text>
          {onPress ? <AppSymbol name="chevron.right" size={11} color="#007AFF" /> : null}
        </Pressable>
      ) : null}
    </View>
  );
}
