import { Stack } from 'expo-router';

export default function SearchLayout() {
  return (
    <Stack
      screenOptions={{
        headerLargeTitleEnabled: false,
        headerShadowVisible: false,
        headerTransparent: true,
      }}
    />
  );
}
