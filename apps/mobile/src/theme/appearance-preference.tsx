import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  type PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Appearance } from 'react-native';

const STORAGE_KEY = 'lifever.appearance-preference';

export type AppearancePreference = 'system' | 'light' | 'dark';

type AppearancePreferenceContextValue = {
  hydrated: boolean;
  preference: AppearancePreference;
  setPreference: (preference: AppearancePreference) => void;
};

const AppearancePreferenceContext = createContext<AppearancePreferenceContextValue | null>(null);

const isAppearancePreference = (value: string | null): value is AppearancePreference =>
  value === 'system' || value === 'light' || value === 'dark';

const applyAppearancePreference = (preference: AppearancePreference) => {
  Appearance.setColorScheme(preference === 'system' ? 'unspecified' : preference);
};

export function AppearancePreferenceProvider({ children }: PropsWithChildren) {
  const [preference, setPreferenceState] = useState<AppearancePreference>('system');
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(STORAGE_KEY)
      .then((stored) => {
        if (!active) return;
        const nextPreference = isAppearancePreference(stored) ? stored : 'system';
        setPreferenceState(nextPreference);
        applyAppearancePreference(nextPreference);
      })
      .finally(() => {
        if (active) setHydrated(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const setPreference = useCallback((nextPreference: AppearancePreference) => {
    setPreferenceState(nextPreference);
    applyAppearancePreference(nextPreference);
    void AsyncStorage.setItem(STORAGE_KEY, nextPreference);
  }, []);

  const value = useMemo(
    () => ({ hydrated, preference, setPreference }),
    [hydrated, preference, setPreference],
  );

  return (
    <AppearancePreferenceContext.Provider value={value}>
      {children}
    </AppearancePreferenceContext.Provider>
  );
}

export function useAppearancePreference() {
  const value = useContext(AppearancePreferenceContext);
  if (!value) {
    throw new Error('useAppearancePreference must be used within AppearancePreferenceProvider.');
  }
  return value;
}
