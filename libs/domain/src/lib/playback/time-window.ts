import { type Timestamp, asTimestamp } from '../model/timestamp';

export interface TimeWindow {
  readonly startTime: Timestamp;
  readonly endTime: Timestamp;
}

const clampNumber = (value: number, minimum: number, maximum: number): number =>
  Math.min(Math.max(value, minimum), maximum);

export const createWindowEndingAt = (
  endTime: Timestamp,
  durationMs: number,
): TimeWindow => ({
  startTime: asTimestamp(endTime - durationMs),
  endTime,
});

export function clampTimeToWindow(
  time: Timestamp,
  window: TimeWindow,
): Timestamp {
  return asTimestamp(clampNumber(time, window.startTime, window.endTime));
}

export const positionOfTimeInWindow = (
  time: Timestamp,
  window: TimeWindow,
): number => {
  const windowDuration = window.endTime - window.startTime;

  if (windowDuration <= 0) {
    return 1;
  }

  const offsetFromStart = time - window.startTime;
  return clampNumber(offsetFromStart / windowDuration, 0, 1);
};

export const timeAtPositionInWindow = (
  position: number,
  window: TimeWindow,
): Timestamp => {
  const clampedPosition = clampNumber(position, 0, 1);
  const windowDuration = window.endTime - window.startTime;

  return asTimestamp(
    Math.round(window.startTime + clampedPosition * windowDuration),
  );
};
