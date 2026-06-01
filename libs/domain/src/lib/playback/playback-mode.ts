export const PlaybackMode = {
  Live: 'live',
  Playing: 'playing',
  Paused: 'paused',
} as const;

export type PlaybackMode = (typeof PlaybackMode)[keyof typeof PlaybackMode];
