import { HStack, Image, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  containerBackground,
  frame,
  font,
  foregroundStyle,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

export type DayGlanceProps = {
  dateLabel: string;
  nextEvent: string;
  nextEventTime: string;
  openCount: number;
  topReminder: string;
};

function DayGlance(props: DayGlanceProps, environment: WidgetEnvironment) {
  'widget';

  const accent =
    environment.widgetRenderingMode && environment.widgetRenderingMode !== 'fullColor'
      ? 'primary'
      : environment.colorScheme === 'dark'
        ? '#0A84FF'
        : '#007AFF';
  const surface = environment.colorScheme === 'dark' ? '#1C2430' : '#F3F7FF';

  if (environment.widgetFamily === 'accessoryInline') {
    return <Text>{`${props.openCount} reminders · ${props.nextEventTime} ${props.nextEvent}`}</Text>;
  }

  if (environment.widgetFamily === 'accessoryCircular') {
    return (
      <VStack
        alignment="center"
        spacing={0}
        modifiers={[widgetURL('lifever://reminders')]}>
        <Text modifiers={[font({ textStyle: 'title2', weight: 'bold', design: 'rounded' })]}>
          {props.openCount}
        </Text>
        <Text modifiers={[font({ textStyle: 'caption2', weight: 'semibold' })]}>left</Text>
      </VStack>
    );
  }

  if (environment.widgetFamily === 'accessoryRectangular') {
    return (
      <VStack alignment="leading" spacing={2} modifiers={[widgetURL('lifever://today')]}>
        <Text modifiers={[font({ textStyle: 'headline', weight: 'semibold' })]}>
          {props.nextEventTime} · {props.nextEvent}
        </Text>
        <Text modifiers={[font({ textStyle: 'caption' }), foregroundStyle('secondary')]}> 
          {props.openCount} reminders · {props.topReminder}
        </Text>
      </VStack>
    );
  }

  if (environment.widgetFamily === 'systemMedium') {
    return (
      <HStack
        alignment="center"
        spacing={14}
        modifiers={[
          containerBackground(surface, 'widget'),
          widgetURL('lifever://today'),
        ]}>
        <VStack alignment="leading" spacing={4} modifiers={[frame({ maxWidth: 220, alignment: 'leading' })]}>
          <Text modifiers={[font({ textStyle: 'caption', weight: 'semibold' }), foregroundStyle(accent)]}>
            {props.dateLabel.toUpperCase()}
          </Text>
          <Text modifiers={[font({ textStyle: 'title3', weight: 'bold', design: 'rounded' })]}>
            {props.nextEventTime}
          </Text>
          <Text modifiers={[font({ textStyle: 'headline', weight: 'semibold' })]}>
            {props.nextEvent}
          </Text>
        </VStack>
        <Spacer />
        <VStack alignment="leading" spacing={5} modifiers={[frame({ maxWidth: 132, alignment: 'leading' })]}>
          <HStack alignment="center" spacing={5}>
            <Image systemName="checklist" size={13} color={accent} />
            <Text modifiers={[font({ textStyle: 'caption', weight: 'semibold' })]}>
              {props.openCount} left
            </Text>
          </HStack>
          <Text modifiers={[font({ textStyle: 'caption' }), foregroundStyle('secondary')]}>
            {props.topReminder}
          </Text>
        </VStack>
      </HStack>
    );
  }

  return (
    <VStack
      alignment="leading"
      spacing={5}
      modifiers={[
        containerBackground(surface, 'widget'),
        widgetURL('lifever://today'),
      ]}>
      <Text
        modifiers={[
          font({ textStyle: 'caption', weight: 'semibold' }),
          foregroundStyle(accent),
        ]}>
        {props.dateLabel.toUpperCase()}
      </Text>
      <Text modifiers={[font({ textStyle: 'title2', weight: 'bold', design: 'rounded' })]}>
        {props.nextEventTime}
      </Text>
      <Text modifiers={[font({ textStyle: 'headline', weight: 'semibold' })]}>
        {props.nextEvent}
      </Text>
      <Spacer />
      <Text modifiers={[font({ textStyle: 'caption' }), foregroundStyle('secondary')]}> 
        {props.openCount} left · {props.topReminder}
      </Text>
    </VStack>
  );
}

export const DayGlanceWidget = createWidget('DayGlance', DayGlance);
export default DayGlanceWidget;
