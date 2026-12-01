const dayFormatter = new Intl.DateTimeFormat(undefined, {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
});

const timeFormatter = new Intl.DateTimeFormat(undefined, {
  hour: 'numeric',
  minute: '2-digit',
});

const shortDayFormatter = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
});

export function startOfDay(date: Date) {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

export function addDays(date: Date, amount: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + amount);
  return next;
}

export function atTime(date: Date, hours: number, minutes = 0) {
  const next = startOfDay(date);
  next.setHours(hours, minutes, 0, 0);
  return next;
}

export function isSameDay(left: Date | string, right: Date | string) {
  const first = new Date(left);
  const second = new Date(right);
  return (
    first.getFullYear() === second.getFullYear() &&
    first.getMonth() === second.getMonth() &&
    first.getDate() === second.getDate()
  );
}

export function formatLongDay(date: Date) {
  return dayFormatter.format(date);
}

export function formatTime(date: Date | string) {
  return timeFormatter.format(new Date(date));
}

export function formatShortWeekday(date: Date) {
  return shortDayFormatter.format(date).replace('.', '');
}

export function formatRelativeDay(date: Date | string, today = new Date()) {
  const value = new Date(date);
  if (isSameDay(value, today)) return 'Today';
  if (isSameDay(value, addDays(today, 1))) return 'Tomorrow';
  return new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' }).format(
    value,
  );
}

export function createId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
