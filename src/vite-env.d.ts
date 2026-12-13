/// <reference types="vite/client" />

import type { Sim } from './core/sim';

declare global {
  interface Window {
    /** Dev-only handle used by the automated browser checks. */
    __HOLO__?: {
      sim: Sim;
      scene: unknown;
      ready: boolean;
      frames: number;
    };
    /** Dev-only handle on the title screen, before a level exists. */
    __HOLO_TITLE__?: {
      scene: unknown;
    };
  }
}
