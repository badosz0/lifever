import { Redirect } from 'expo-router';

import { useLifeverStore } from '@/state/lifever-store';

export default function IndexRoute() {
  const { onboardingCompleted } = useLifeverStore();

  return <Redirect href={onboardingCompleted ? '/(tabs)/today' : '/onboarding'} />;
}
