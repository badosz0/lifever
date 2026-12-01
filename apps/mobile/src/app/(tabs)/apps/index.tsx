import { router, Stack } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { AppSymbol, type AppSymbolName } from '@/components/symbol';

type AppRow = {
  id: 'notes' | 'kanban' | 'formula1';
  label: string;
  detail: string;
  symbol: AppSymbolName;
  color: string;
  route: '/(tabs)/apps/notes' | '/(tabs)/apps/kanban' | '/(tabs)/apps/formula1';
};

const apps: AppRow[] = [
  {
    id: 'notes',
    label: 'Notes',
    detail: 'Synced notes and focused writing',
    symbol: 'note.text',
    color: '#FFB000',
    route: '/(tabs)/apps/notes',
  },
  {
    id: 'kanban',
    label: 'Kanban',
    detail: 'Projects, columns, and cards',
    symbol: 'rectangle.3.group',
    color: '#AF52DE',
    route: '/(tabs)/apps/kanban',
  },
  {
    id: 'formula1',
    label: 'Formula 1',
    detail: 'Race calendar and standings',
    symbol: 'flag.checkered',
    color: '#FF3B30',
    route: '/(tabs)/apps/formula1',
  },
];

export default function AppsScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Apps' }} />
      <ScrollView
        className="flex-1 bg-canvas dark:bg-canvas-dark"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerClassName="px-4 pb-44 pt-2"
        showsVerticalScrollIndicator={false}>
        <Text className="mb-3 px-1 text-[13px] font-semibold uppercase tracking-[0.8px] text-muted dark:text-muted-dark">
          Lifever apps
        </Text>
        <View className="overflow-hidden rounded-[24px] bg-white/75 px-4 dark:bg-white/[0.06]">
          {apps.map((app, index) => (
            <Pressable
              accessibilityRole="button"
              key={app.id}
              onPress={() => router.push(app.route)}
              className={`flex-row items-center gap-3.5 py-3.5 active:opacity-45 ${
                index ? 'border-t border-divider dark:border-divider-dark' : ''
              }`}>
              <View
                className="h-11 w-11 items-center justify-center rounded-[14px]"
                style={{ backgroundColor: `${app.color}18` }}>
                <AppSymbol name={app.symbol} size={22} color={app.color} />
              </View>
              <View className="min-w-0 flex-1">
                <Text className="text-[16px] font-semibold text-ink dark:text-ink-dark">
                  {app.label}
                </Text>
                <Text numberOfLines={1} className="mt-0.5 text-[13px] text-muted dark:text-muted-dark">
                  {app.detail}
                </Text>
              </View>
              <AppSymbol name="chevron.right" size={14} color="#8E8E93" />
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </>
  );
}
