export const apiUrl =
  process.env.EXPO_PUBLIC_API_URL ??
  (__DEV__ ? 'http://127.0.0.1:8787' : 'https://api.lifever.app');
