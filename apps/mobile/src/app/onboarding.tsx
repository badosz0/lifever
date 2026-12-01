import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import {
  type ComponentProps,
  type ReactNode,
  useCallback,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  Linking,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GlassCard } from '@/components/glass-card';
import { AppSymbol } from '@/components/symbol';
import { formatLongDay } from '@/core/date';
import { useLifeverStore } from '@/state/lifever-store';

const PAGE_COUNT = 3;

type SymbolName = ComponentProps<typeof AppSymbol>['name'];

type FeatureRowProps = {
  symbol: SymbolName;
  color: string;
  surfaceClassName: string;
  title: string;
  detail: string;
  divider?: boolean;
};

function FeatureRow({
  symbol,
  color,
  surfaceClassName,
  title,
  detail,
  divider = false,
}: FeatureRowProps) {
  return (
    <View className={divider ? 'border-t border-divider dark:border-divider-dark' : ''}>
      <View className="flex-row items-center gap-3.5 py-4">
        <View
          className={`h-11 w-11 items-center justify-center rounded-[14px] ${surfaceClassName}`}>
          <AppSymbol name={symbol} size={20} color={color} />
        </View>
        <View className="min-w-0 flex-1">
          <Text className="text-[16px] font-semibold text-ink dark:text-ink-dark">{title}</Text>
          <Text className="mt-0.5 text-[13px] leading-[18px] text-muted dark:text-muted-dark">
            {detail}
          </Text>
        </View>
      </View>
    </View>
  );
}

function PageShell({
  width,
  height,
  active,
  children,
}: {
  width: number;
  height: number;
  active: boolean;
  children: ReactNode;
}) {
  return (
    <View
      accessibilityElementsHidden={!active}
      importantForAccessibility={active ? 'auto' : 'no-hide-descendants'}
      style={{ flexShrink: 0, height, width }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1 }}
        contentInsetAdjustmentBehavior="never"
        showsVerticalScrollIndicator={false}>
        <View
          className="flex-1 justify-center px-6 py-5"
          style={{ alignSelf: 'center', maxWidth: 568, width: '100%' }}>
          {children}
        </View>
      </ScrollView>
    </View>
  );
}

function IntroPage({ width, height, active }: { width: number; height: number; active: boolean }) {
  return (
    <PageShell width={width} height={height} active={active}>
      <View>
        <View className="h-16 w-16 items-center justify-center rounded-[19px] bg-lifever">
          <AppSymbol name="checkmark" size={31} color="#FFFFFF" weight="bold" />
        </View>
        <Text className="mt-7 text-[13px] font-bold uppercase tracking-[1.1px] text-lifever dark:text-lifever-dark">
          Lifever
        </Text>
        <Text className="mt-2 text-[38px] font-bold leading-[42px] tracking-[-1.25px] text-ink dark:text-ink-dark">
          Your day, together.
        </Text>
        <Text className="mt-3 text-[17px] leading-6 text-muted dark:text-muted-dark">
          Events and reminders meet in one calm view, so what’s next is always obvious.
        </Text>

        <GlassCard tintColor="rgba(0,122,255,0.07)" style={{ marginTop: 30 }}>
          <View className="p-5">
            <View className="flex-row items-center justify-between">
              <View>
                <Text className="text-[19px] font-bold text-ink dark:text-ink-dark">Today</Text>
                <Text className="mt-0.5 text-[12px] text-muted dark:text-muted-dark">
                  {formatLongDay(new Date())}
                </Text>
              </View>
              <View className="h-9 w-9 items-center justify-center rounded-[12px] bg-lifever">
                <AppSymbol name="sun.max.fill" size={17} color="#FFFFFF" />
              </View>
            </View>
            <View className="mt-5 flex-row items-center gap-3.5">
              <View className="h-12 w-1 rounded-full bg-lifever" />
              <View className="flex-1">
                <Text className="text-[15px] font-semibold text-ink dark:text-ink-dark">
                  Design review
                </Text>
                <Text className="mt-0.5 text-[13px] text-muted dark:text-muted-dark">
                  10:30–11:15 · Studio
                </Text>
              </View>
              <AppSymbol name="chevron.right" size={13} color="#8E8E93" />
            </View>
            <View className="my-4 h-px bg-divider dark:bg-divider-dark" />
            <View className="flex-row items-center gap-3.5">
              <View className="h-8 w-8 items-center justify-center rounded-[10px] bg-emerald-500/15">
                <AppSymbol name="checkmark" size={15} color="#28A86B" />
              </View>
              <Text className="flex-1 text-[15px] font-medium text-ink dark:text-ink-dark">
                Send the revised brief
              </Text>
              <Text className="text-[12px] font-medium text-muted dark:text-muted-dark">2:00 PM</Text>
            </View>
          </View>
        </GlassCard>
      </View>
    </PageShell>
  );
}

function IPhonePage({ width, height, active }: { width: number; height: number; active: boolean }) {
  return (
    <PageShell width={width} height={height} active={active}>
      <View>
        <Text className="text-[13px] font-bold uppercase tracking-[1.1px] text-lifever dark:text-lifever-dark">
          Built for iPhone
        </Text>
        <Text className="mt-2 text-[38px] font-bold leading-[42px] tracking-[-1.25px] text-ink dark:text-ink-dark">
          Useful before you open it.
        </Text>
        <Text className="mt-3 text-[17px] leading-6 text-muted dark:text-muted-dark">
          Lifever keeps the right detail close without turning your day into noise.
        </Text>

        <GlassCard tintColor="rgba(116,87,245,0.06)" style={{ marginTop: 30 }}>
          <View className="px-5">
            <FeatureRow
              symbol="square.grid.2x2.fill"
              color="#7457F5"
              surfaceClassName="bg-violet-500/15"
              title="Home & Lock Screen widgets"
              detail="Your next event and top reminder at a glance."
            />
            <FeatureRow
              divider
              symbol="livephoto"
              color="#FF7A31"
              surfaceClassName="bg-orange-500/15"
              title="Live Activities"
              detail="Follow an active event from the Lock Screen and Dynamic Island."
            />
            <FeatureRow
              divider
              symbol="bolt.fill"
              color="#007AFF"
              surfaceClassName="bg-blue-500/15"
              title="App Shortcuts"
              detail="Ask Siri or build shortcuts for Today, reminders, and events."
            />
          </View>
        </GlassCard>
      </View>
    </PageShell>
  );
}

function ApplePage({ width, height, active }: { width: number; height: number; active: boolean }) {
  return (
    <PageShell width={width} height={height} active={active}>
      <View>
        <Text className="text-[13px] font-bold uppercase tracking-[1.1px] text-lifever dark:text-lifever-dark">
          Apple services
        </Text>
        <Text className="mt-2 text-[38px] font-bold leading-[42px] tracking-[-1.25px] text-ink dark:text-ink-dark">
          Bring your real schedule.
        </Text>
        <Text className="mt-3 text-[17px] leading-6 text-muted dark:text-muted-dark">
          Connect when you’re ready. Lifever uses this access to build your daily view on this iPhone.
        </Text>

        <GlassCard tintColor="rgba(0,122,255,0.06)" style={{ marginTop: 30 }}>
          <View className="px-5">
            <FeatureRow
              symbol="calendar"
              color="#007AFF"
              surfaceClassName="bg-blue-500/15"
              title="Apple Calendar"
              detail="See upcoming events alongside everything else that matters."
            />
            <FeatureRow
              divider
              symbol="checklist"
              color="#28A86B"
              surfaceClassName="bg-emerald-500/15"
              title="Apple Reminders"
              detail="View and complete reminders without duplicating your lists."
            />
            <FeatureRow
              divider
              symbol="lock.shield.fill"
              color="#7457F5"
              surfaceClassName="bg-violet-500/15"
              title="You stay in control"
              detail="Change access anytime in Settings. Lifever never requests it before you choose."
            />
          </View>
        </GlassCard>
      </View>
    </PageShell>
  );
}

export default function OnboardingScreen() {
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const reviewMode = mode === 'review';
  const { width } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const pagerRef = useRef<ScrollView>(null);
  const [page, setPage] = useState(0);
  const [pagerHeight, setPagerHeight] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { completeOnboarding, importFromApple, integration } = useLifeverStore();

  const finish = useCallback(
    async (withHaptic = true) => {
      setBusy(true);
      setError(null);
      try {
        await completeOnboarding();
        if (withHaptic) await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        if (reviewMode) router.back();
        else router.replace('/(tabs)/today');
      } catch {
        setError('Lifever could not save your setup. Please try again.');
        setBusy(false);
      }
    },
    [completeOnboarding, reviewMode],
  );

  const goToPage = useCallback(
    (nextPage: number) => {
      const boundedPage = Math.max(0, Math.min(PAGE_COUNT - 1, nextPage));
      setPage(boundedPage);
      setError(null);
      pagerRef.current?.scrollTo({
        x: boundedPage * width,
        animated: !reduceMotion,
      });
      void Haptics.selectionAsync();
    },
    [reduceMotion, width],
  );

  const handlePageChange = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const nextPage = Math.round(event.nativeEvent.contentOffset.x / width);
    if (nextPage !== page) {
      setPage(nextPage);
      setError(null);
    }
  };

  const connectApple = async () => {
    setBusy(true);
    setError(null);
    const accessDenied =
      integration.calendarGranted === false || integration.remindersGranted === false;
    try {
      if (accessDenied) {
        await Linking.openSettings();
        setBusy(false);
        return;
      }
      await importFromApple();
      await finish(false);
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : 'Lifever could not connect to Calendar and Reminders.',
      );
      setBusy(false);
    }
  };

  const appleAlreadyConnected =
    integration.calendarGranted === true && integration.remindersGranted === true;
  const appleAccessDenied =
    integration.calendarGranted === false || integration.remindersGranted === false;

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      className="bg-canvas dark:bg-canvas-dark"
      style={{ flex: 1 }}>
      <View
        className="flex-row items-center gap-3 px-5"
        style={{ alignSelf: 'center', maxWidth: 568, width: '100%' }}>
        <View
          accessibilityLabel={`Onboarding page ${page + 1} of ${PAGE_COUNT}`}
          accessibilityRole="progressbar"
          className="flex-1 flex-row">
          {Array.from({ length: PAGE_COUNT }, (_, index) => (
            <Pressable
              key={index}
              accessibilityLabel={`Go to page ${index + 1}`}
              accessibilityRole="button"
              accessibilityState={{ selected: page === index }}
              disabled={busy}
              hitSlop={4}
              onPress={() => goToPage(index)}
              className="h-11 flex-1 justify-center px-1">
              <View
                className={`h-1 rounded-full ${
                  index <= page ? 'bg-lifever dark:bg-lifever-dark' : 'bg-zinc-200 dark:bg-zinc-700'
                }`}
              />
            </Pressable>
          ))}
        </View>
        <Pressable
          accessibilityRole="button"
          disabled={busy}
          hitSlop={10}
          onPress={() => void finish()}
          className="min-h-11 justify-center px-1 active:opacity-45 disabled:opacity-40">
          <Text className="text-[15px] font-semibold text-lifever dark:text-lifever-dark">
            {reviewMode ? 'Done' : 'Skip'}
          </Text>
        </Pressable>
      </View>

      <ScrollView
        ref={pagerRef}
        horizontal
        pagingEnabled
        bounces={false}
        decelerationRate="fast"
        onLayout={(event) => setPagerHeight(event.nativeEvent.layout.height)}
        onMomentumScrollEnd={handlePageChange}
        scrollEnabled={!busy}
        showsHorizontalScrollIndicator={false}
        style={{ flex: 1 }}>
        <IntroPage width={width} height={pagerHeight} active={page === 0} />
        <IPhonePage width={width} height={pagerHeight} active={page === 1} />
        <ApplePage width={width} height={pagerHeight} active={page === 2} />
      </ScrollView>

      <View
        className="px-6 pb-1 pt-3"
        style={{ alignSelf: 'center', maxWidth: 568, width: '100%' }}>
        {error ? (
          <Text
            accessibilityLiveRegion="polite"
            className="mb-2 text-center text-[13px] font-medium text-red-500">
            {error}
          </Text>
        ) : null}

        {page < PAGE_COUNT - 1 ? (
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={() => goToPage(page + 1)}
            className="h-14 flex-row items-center justify-center gap-2 rounded-[18px] bg-lifever active:scale-[0.98] disabled:opacity-45 dark:bg-lifever-dark">
            <Text className="text-[17px] font-bold text-white">Continue</Text>
            <AppSymbol name="arrow.right" size={16} color="#FFFFFF" />
          </Pressable>
        ) : (
          <>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ busy, disabled: busy }}
              disabled={busy}
              onPress={() => void connectApple()}
              className="h-14 flex-row items-center justify-center gap-2 rounded-[18px] bg-lifever active:scale-[0.98] disabled:opacity-50 dark:bg-lifever-dark">
              {busy ? <ActivityIndicator color="#FFFFFF" /> : null}
              <Text className="text-[16px] font-bold text-white">
                {busy
                  ? 'Connecting…'
                  : appleAccessDenied
                    ? 'Review System Access'
                  : appleAlreadyConnected
                    ? 'Refresh Apple data'
                    : 'Connect Calendar & Reminders'}
              </Text>
            </Pressable>
            {!reviewMode ? (
              <Pressable
                accessibilityRole="button"
                disabled={busy}
                onPress={() => void finish()}
                className="h-11 items-center justify-center active:opacity-45 disabled:opacity-40">
                <Text className="text-[15px] font-semibold text-muted dark:text-muted-dark">
                  Set up later
                </Text>
              </Pressable>
            ) : null}
          </>
        )}
      </View>
    </SafeAreaView>
  );
}
