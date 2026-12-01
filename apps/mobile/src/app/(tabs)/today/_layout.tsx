import { Stack } from 'expo-router';

export default function TodayLayout() {
  return (
    <Stack
      screenOptions={{
        headerLargeTitleEnabled: true,
        headerLargeTitleShadowVisible: false,
        headerShadowVisible: false,
        headerTransparent: true,
      }}
    />
  );
}
