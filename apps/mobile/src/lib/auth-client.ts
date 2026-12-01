import { expoClient } from '@better-auth/expo/client';
import { createAuthClient } from 'better-auth/react';
import * as SecureStore from 'expo-secure-store';

import { apiUrl } from '@/lib/config';

type ExpoAuthClient = ReturnType<typeof createAuthClient> & {
  getCookie: () => string | Promise<string>;
};

// Better Auth 1.6's Expo plugin and client publish structurally compatible
// runtime APIs but disagree in their deeply nested fetch generics under TS 6.
// Keep the compatibility cast isolated here until the coordinated 1.7 upgrade.
export const authClient = createAuthClient({
  baseURL: apiUrl,
  plugins: [
    expoClient({
      scheme: 'lifever',
      storagePrefix: 'lifever',
      storage: SecureStore,
    }) as never,
  ],
}) as ExpoAuthClient;
