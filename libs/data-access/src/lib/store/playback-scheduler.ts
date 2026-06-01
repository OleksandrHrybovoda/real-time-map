import { Injectable } from '@angular/core';

@Injectable()
export class PlaybackScheduler {
  private rafId: number | null = null;
  private lastFrame = 0;

  public start(onTick: (dtMs: number) => void): void {
    if (this.rafId !== null) return;
    this.lastFrame = performance.now();

    const loop = (frameTime: number): void => {
      const dtMs = frameTime - this.lastFrame;
      this.lastFrame = frameTime;
      onTick(dtMs);
      this.rafId = requestAnimationFrame(loop);
    };

    this.rafId = requestAnimationFrame(loop);
  }

  public stop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}
