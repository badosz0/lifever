import { Stack } from 'expo-router';

export default function AppsLayout() {
  return (
    <Stack
      screenOptions={{
        headerLargeTitleEnabled: true,
        headerLargeTitleShadowVisible: false,
        headerShadowVisible: false,
        headerTransparent: true,
        headerBackButtonDisplayMode: 'minimal',
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="formula1/index" options={{ headerShown: false }} />
      <Stack.Screen name="kanban/index" options={{ headerShown: false }} />
      <Stack.Screen name="kanban/[id]" options={{ headerShown: false }} />
      <Stack.Screen name="notes/index" options={{ headerShown: false }} />
      <Stack.Screen name="notes/[id]" options={{ headerShown: false }} />
    </Stack>
  );
}
