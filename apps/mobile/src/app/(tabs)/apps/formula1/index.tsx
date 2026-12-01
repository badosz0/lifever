import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';

import { AppSymbol } from '@/components/symbol';
import { NavigationToolbar } from '@/components/navigation-toolbar';
import {
  fetchFormula1Snapshot,
  type Formula1Race,
  type Formula1Snapshot,
} from '@/platform/formula1-api';

function raceDate(race: Formula1Race) {
  return new Date(race.startsAt ?? `${race.date}T12:00:00`);
}

function countdown(to: Date, from: number) {
  const milliseconds = to.getTime() - from;
  if (milliseconds <= 0) return 'Race weekend';
  const days = Math.floor(milliseconds / 86_400_000);
  if (days >= 1) return `${days} ${days === 1 ? 'day' : 'days'}`;
  const hours = Math.max(1, Math.floor(milliseconds / 3_600_000));
  return `${hours} ${hours === 1 ? 'hour' : 'hours'}`;
}

export default function Formula1Screen() {
  const [snapshot, setSnapshot] = useState<Formula1Snapshot | null>(null);
  const [referenceTime, setReferenceTime] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    setError(null);
    try {
      setSnapshot(await fetchFormula1Snapshot());
      setReferenceTime(Date.now());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Formula 1 data is unavailable.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void fetchFormula1Snapshot()
      .then((next) => {
        if (!active) return;
        setSnapshot(next);
        setReferenceTime(Date.now());
      })
      .catch((reason) => {
        if (active) setError(reason instanceof Error ? reason.message : 'Formula 1 data is unavailable.');
      });
    return () => {
      active = false;
    };
  }, []);

  const nextRace = useMemo(() => {
    if (!snapshot) return null;
    const recentCutoff = referenceTime - 2 * 86_400_000;
    return snapshot.races.find((race) => raceDate(race).getTime() >= recentCutoff) ?? snapshot.races.at(-1) ?? null;
  }, [referenceTime, snapshot]);
  const upcoming = useMemo(
    () =>
      snapshot?.races
        .filter((race) => !nextRace || race.round >= nextRace.round)
        .slice(0, 6) ?? [],
    [nextRace, snapshot?.races],
  );

  return (
    <View collapsable={false} className="flex-1 bg-canvas dark:bg-canvas-dark">
      <NavigationToolbar backLabel="Apps" onBack={() => router.back()} title="Formula 1" />
      <ScrollView
        className="flex-1 bg-canvas dark:bg-canvas-dark"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerClassName="px-4 pb-44 pt-2"
        refreshControl={<RefreshControl refreshing={loading} onRefresh={() => void load()} />}
        showsVerticalScrollIndicator={false}>
        {error ? (
          <View className="mb-4 flex-row items-center gap-2 rounded-[18px] bg-red-500/10 px-4 py-3">
            <AppSymbol name="exclamationmark.triangle.fill" size={17} color="#FF453A" />
            <Text className="min-w-0 flex-1 text-[13px] font-medium text-red-500">{error}</Text>
          </View>
        ) : null}

        {nextRace ? (
          <View className="overflow-hidden rounded-[26px] bg-[#161616] p-5">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-2">
                <AppSymbol name="flag.checkered" size={17} color="#FF3B30" />
                <Text className="text-[12px] font-bold uppercase tracking-[0.9px] text-white/65">Next race</Text>
              </View>
              <Text className="text-[12px] font-semibold text-white/55">Round {nextRace.round}</Text>
            </View>
            <Text className="mt-5 text-[29px] font-bold leading-8 tracking-[-0.7px] text-white">{nextRace.name}</Text>
            <Text className="mt-1 text-[14px] text-white/60">{nextRace.location}</Text>
            <View className="mt-6 flex-row items-end justify-between border-t border-white/10 pt-4">
              <View>
                <Text className="text-[12px] font-semibold uppercase tracking-[0.7px] text-white/50">Lights out in</Text>
                <Text className="mt-0.5 text-[23px] font-bold text-white">{countdown(raceDate(nextRace), referenceTime)}</Text>
              </View>
              <Text className="mb-1 text-right text-[13px] font-semibold text-white/75">
                {new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' }).format(raceDate(nextRace))}
                {'\n'}
                {nextRace.startsAt
                  ? new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(raceDate(nextRace))
                  : 'Time TBA'}
              </Text>
            </View>
          </View>
        ) : null}

        {snapshot ? (
          <>
            <View className="mb-2 mt-7 flex-row items-center justify-between px-1">
              <Text className="text-[13px] font-semibold uppercase tracking-[0.8px] text-muted dark:text-muted-dark">Driver standings</Text>
              <Text className="text-[12px] font-semibold text-muted dark:text-muted-dark">{snapshot.season}</Text>
            </View>
            <View className="overflow-hidden rounded-[22px] bg-white/75 px-4 dark:bg-white/[0.06]">
              {snapshot.drivers.slice(0, 10).map((driver, index) => (
                <View
                  key={driver.id}
                  className={`flex-row items-center gap-3 py-3 ${index ? 'border-t border-divider dark:border-divider-dark' : ''}`}>
                  <Text className="w-5 text-center text-[15px] font-bold text-muted dark:text-muted-dark">{driver.position}</Text>
                  <View className="h-9 w-11 items-center justify-center rounded-[11px] bg-black/[0.05] dark:bg-white/10">
                    <Text className="text-[11px] font-bold tracking-[0.3px] text-ink dark:text-ink-dark">{driver.code}</Text>
                  </View>
                  <View className="min-w-0 flex-1">
                    <Text numberOfLines={1} className="text-[14px] font-semibold text-ink dark:text-ink-dark">{driver.name}</Text>
                    <Text numberOfLines={1} className="mt-0.5 text-[11px] text-muted dark:text-muted-dark">{driver.team}</Text>
                  </View>
                  <View className="items-end">
                    <Text className="text-[14px] font-bold text-ink dark:text-ink-dark">{driver.points}</Text>
                    <Text className="text-[10px] font-medium text-muted dark:text-muted-dark">PTS</Text>
                  </View>
                </View>
              ))}
            </View>

            <Text className="mb-2 mt-7 px-1 text-[13px] font-semibold uppercase tracking-[0.8px] text-muted dark:text-muted-dark">Calendar</Text>
            <View className="overflow-hidden rounded-[22px] bg-white/75 px-4 dark:bg-white/[0.06]">
              {upcoming.map((race, index) => (
                <View
                  key={race.id}
                  className={`flex-row items-center gap-3 py-3.5 ${index ? 'border-t border-divider dark:border-divider-dark' : ''}`}>
                  <View className="w-10 items-center">
                    <Text className="text-[10px] font-bold uppercase tracking-[0.5px] text-red-500">
                      {new Intl.DateTimeFormat(undefined, { month: 'short' }).format(raceDate(race))}
                    </Text>
                    <Text className="text-[20px] font-bold leading-5 text-ink dark:text-ink-dark">
                      {new Intl.DateTimeFormat(undefined, { day: 'numeric' }).format(raceDate(race))}
                    </Text>
                  </View>
                  <View className="min-w-0 flex-1">
                    <Text numberOfLines={1} className="text-[15px] font-semibold text-ink dark:text-ink-dark">{race.name}</Text>
                    <Text numberOfLines={1} className="mt-0.5 text-[12px] text-muted dark:text-muted-dark">{race.circuit}</Text>
                  </View>
                  <Text className="text-[11px] font-semibold text-muted dark:text-muted-dark">R{race.round}</Text>
                </View>
              ))}
            </View>
          </>
        ) : loading ? (
          <Text className="py-20 text-center text-[14px] text-muted dark:text-muted-dark">Loading the grid…</Text>
        ) : null}
      </ScrollView>
    </View>
  );
}
