import { liveEventBus } from './liveEventBus';

export const pollingFallback = {
  start: (intervalMs = 3000) => {
    const timer = window.setInterval(() => {
      liveEventBus.publish('approval.created');
    }, intervalMs);
    return () => window.clearInterval(timer);
  },
};
