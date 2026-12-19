import { addActivity, db } from '@/mocks/mockDatabase';
import { liveEventBus } from '@/core/realtime/liveEventBus';
import { env } from '@/core/config/env';
import { apiEndpoints } from '@/core/http/apiEndpoints';
import { request } from '@/core/http/httpClient';
import type { Snapshot } from '@/shared/models/domain';
import type { SnapshotDto } from './snapshot.dto';
import { mapSnapshotDto } from './snapshot.mapper';

export const snapshotRepository = {
  list: async (): Promise<Snapshot[]> =>
    env.useMocks
      ? [...db.snapshots]
      : (await request<SnapshotDto[]>(apiEndpoints.snapshots)).map(mapSnapshotDto),

  restore: async (id: number): Promise<void> => {
    if (!env.useMocks) {
      await request(apiEndpoints.restoreSnapshot(id), { method: 'POST' });
      liveEventBus.publish('snapshot.restored');
      liveEventBus.publish('audit.appended');
      return;
    }

    const item = db.snapshots.find((x) => x.id === id);
    if (!item || item.restored) return;
    item.restored = true;
    addActivity('PromptSafe', `1-Click Rollback completed for "${item.title}"`, 'Allowed');
    liveEventBus.publish('snapshot.restored');
  },
};
