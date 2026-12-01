import { HStack, Image, ProgressView, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  activityBackgroundTint,
  font,
  foregroundStyle,
  frame,
  monospacedDigit,
  padding,
  tint,
} from '@expo/ui/swift-ui/modifiers';
import { createLiveActivity, type LiveActivityEnvironment } from 'expo-widgets';

export type EventLiveActivityProps = {
  eventId: string;
  title: string;
  detail: string;
  startAt: number;
  endAt: number;
};

function EventLiveActivity(
  props: EventLiveActivityProps,
  environment: LiveActivityEnvironment,
) {
  'widget';

  const start = new Date(props.startAt);
  const end = new Date(props.endAt);
  const accent = environment.isStale
    ? 'secondary'
    : environment.colorScheme === 'dark'
      ? '#0A84FF'
      : '#007AFF';
  const timer = { lower: start, upper: end };

  return {
    banner: (
      <VStack
        alignment="leading"
        spacing={10}
        modifiers={[activityBackgroundTint(null), padding({ all: 16 })]}>
        <HStack alignment="center" spacing={10}>
          <Image systemName="calendar.badge.clock" size={22} color={accent} />
          <VStack alignment="leading" spacing={2}>
            <Text modifiers={[font({ textStyle: 'caption', weight: 'semibold' }), foregroundStyle(accent)]}>
              {environment.isStale ? 'EVENT ENDED' : 'HAPPENING NOW'}
            </Text>
            <Text modifiers={[font({ textStyle: 'headline', weight: 'semibold' })]}>
              {props.title}
            </Text>
            {props.detail ? (
              <Text modifiers={[font({ textStyle: 'caption' }), foregroundStyle('secondary')]}>
                {props.detail}
              </Text>
            ) : null}
          </VStack>
          <Spacer />
          <Text
            timerInterval={timer}
            countsDown
            modifiers={[
              font({ textStyle: 'title3', weight: 'bold', design: 'rounded' }),
              monospacedDigit(),
              foregroundStyle(accent),
            ]}
          />
        </HStack>
        <ProgressView timerInterval={timer} countsDown modifiers={[tint(accent)]} />
      </VStack>
    ),
    bannerSmall: (
      <HStack alignment="center" spacing={8} modifiers={[padding({ all: 12 })]}>
        <Image systemName="calendar.badge.clock" size={18} color={accent} />
        <Text modifiers={[font({ textStyle: 'headline', weight: 'semibold' })]}>{props.title}</Text>
        <Spacer />
        <Text
          timerInterval={timer}
          countsDown
          modifiers={[font({ textStyle: 'headline', weight: 'bold', design: 'rounded' }), monospacedDigit()]}
        />
      </HStack>
    ),
    compactLeading: <Image systemName="calendar.badge.clock" size={15} color={accent} />,
    compactTrailing: (
      <Text
        timerInterval={timer}
        countsDown
        modifiers={[font({ textStyle: 'caption', weight: 'bold', design: 'rounded' }), monospacedDigit()]}
      />
    ),
    minimal: <Image systemName="calendar.badge.clock" size={15} color={accent} />,
    expandedLeading: (
      <Image
        systemName="calendar.badge.clock"
        size={20}
        color={accent}
        modifiers={[padding({ leading: 4 })]}
      />
    ),
    expandedTrailing: (
      <Text
        timerInterval={timer}
        countsDown
        modifiers={[
          font({ textStyle: 'headline', weight: 'bold', design: 'rounded' }),
          monospacedDigit(),
          padding({ trailing: 4 }),
        ]}
      />
    ),
    expandedCenter: (
      <VStack alignment="leading" spacing={2} modifiers={[frame({ maxWidth: 230, alignment: 'leading' })]}>
        <Text modifiers={[font({ textStyle: 'headline', weight: 'semibold' })]}>{props.title}</Text>
        {props.detail ? (
          <Text modifiers={[font({ textStyle: 'caption' }), foregroundStyle('secondary')]}>
            {props.detail}
          </Text>
        ) : null}
      </VStack>
    ),
    expandedBottom: (
      <ProgressView
        timerInterval={timer}
        countsDown
        modifiers={[tint(accent), padding({ top: 6, horizontal: 4 })]}
      />
    ),
  };
}

export const EventLiveActivityFactory = createLiveActivity(
  'EventLiveActivity',
  EventLiveActivity,
);

export default EventLiveActivityFactory;
