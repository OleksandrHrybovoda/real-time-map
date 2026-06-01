import dayjs from 'dayjs';

export function formatTimeWithMillis(epochMs: number): string {
  return dayjs(epochMs).format('HH:mm:ss.SSS');
}

export function formatTime(epochMs: number): string {
  return dayjs(epochMs).format('HH:mm:ss');
}
