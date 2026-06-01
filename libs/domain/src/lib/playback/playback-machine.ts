import { type Timestamp, asTimestamp } from '../model/timestamp';
import {
  createWindowEndingAt,
  clampTimeToWindow,
  type TimeWindow,
} from './time-window';
import { PlaybackMode } from './playback-mode';

export interface PlaybackState {
  readonly mode: PlaybackMode;
  readonly playhead: Timestamp;
}

export const PlaybackEventType = {
  Play: 'play',
  Pause: 'pause',
  GoLive: 'go-live',
  Scrub: 'scrub',
  Tick: 'tick',
} as const;

export type PlaybackEventType =
  (typeof PlaybackEventType)[keyof typeof PlaybackEventType];

export type PlaybackEvent =
  | { readonly type: typeof PlaybackEventType.Play }
  | { readonly type: typeof PlaybackEventType.Pause }
  | { readonly type: typeof PlaybackEventType.GoLive; readonly currentTime: Timestamp }
  | {
      readonly type: typeof PlaybackEventType.Scrub;
      readonly targetTime: Timestamp;
      readonly currentTime: Timestamp;
    }
  | {
      readonly type: typeof PlaybackEventType.Tick;
      readonly currentTime: Timestamp;
      readonly elapsedMs: number;
    };

export const createPlaybackMachine = (windowDurationMs: number) => {
  const windowEndingAt = (currentTime: Timestamp): TimeWindow =>
    createWindowEndingAt(currentTime, windowDurationMs);

  const startPlaying = (state: PlaybackState): PlaybackState => {
    if (state.mode !== PlaybackMode.Paused) {
      return state;
    }

    return { ...state, mode: PlaybackMode.Playing };
  };

  const pause = (state: PlaybackState): PlaybackState => {
    if (state.mode === PlaybackMode.Paused) {
      return state;
    }

    return { ...state, mode: PlaybackMode.Paused };
  };

  const goToLiveEdge = (currentTime: Timestamp): PlaybackState => ({
    mode: PlaybackMode.Live,
    playhead: currentTime,
  });

  const scrubTo = (
    targetTime: Timestamp,
    currentTime: Timestamp,
  ): PlaybackState => ({
    mode: PlaybackMode.Paused,
    playhead: clampTimeToWindow(targetTime, windowEndingAt(currentTime)),
  });

  const advanceOnTick = (
    state: PlaybackState,
    currentTime: Timestamp,
    elapsedMs: number,
  ): PlaybackState => {
    const window = windowEndingAt(currentTime);
    const liveEdge = window.endTime;

    if (state.mode === PlaybackMode.Live) {
      return { ...state, playhead: liveEdge };
    }

    if (state.mode === PlaybackMode.Playing) {
      const advancedPlayhead = asTimestamp(state.playhead + elapsedMs);
      const hasCaughtUpToLive = advancedPlayhead >= liveEdge;

      if (hasCaughtUpToLive) {
        return goToLiveEdge(liveEdge);
      }

      return { ...state, playhead: clampTimeToWindow(advancedPlayhead, window) };
    }

    return { ...state, playhead: clampTimeToWindow(state.playhead, window) };
  };

  const reduce = (
    state: PlaybackState,
    event: PlaybackEvent,
  ): PlaybackState => {
    switch (event.type) {
      case PlaybackEventType.Play:
        return startPlaying(state);
      case PlaybackEventType.Pause:
        return pause(state);
      case PlaybackEventType.GoLive:
        return goToLiveEdge(event.currentTime);
      case PlaybackEventType.Scrub:
        return scrubTo(event.targetTime, event.currentTime);
      case PlaybackEventType.Tick:
        return advanceOnTick(state, event.currentTime, event.elapsedMs);
    }
  };

  return { reduce };
};
