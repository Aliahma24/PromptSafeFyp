import { env } from '@/core/config/env';
import { liveEventBus } from './liveEventBus';
import { pollingFallback } from './pollingFallback';

export const liveEventsClient = {
  connect: () => {
    if (env.useMocks || typeof window === 'undefined') {
      return () => undefined;
    }

    if (typeof EventSource === 'undefined') {
      return pollingFallback.start();
    }

    let stopPolling: (() => void) | null = null;
    const source = new EventSource(env.liveEventsUrl);

    const onEvent = () => {
      liveEventBus.publish('approval.created');
    };

    source.addEventListener('approval.created', onEvent);
    source.addEventListener('approval.resolved', onEvent);
    source.addEventListener('snapshot.created', onEvent);
    source.addEventListener('snapshot.restored', onEvent);
    source.addEventListener('audit.appended', onEvent);
    source.onmessage = onEvent;

    source.onerror = () => {
      if (!stopPolling) {
        stopPolling = pollingFallback.start();
      }
    };

    return () => {
      source.close();
      if (stopPolling) {
        stopPolling();
      }
    };
  },
};
