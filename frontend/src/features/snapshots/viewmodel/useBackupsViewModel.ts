import { useEffect, useState } from 'react';
import { db } from '@/mocks/mockDatabase';
import { env } from '@/core/config/env';
import { snapshotRepository } from '../model/snapshot.repository';
import { useDbRefresh } from '@/shared/components/useDbRefresh';
import { useToast } from '@/shared/hooks/useToast';
import { RESTORE_MS } from '@/core/config/appConstants';
import { formatTimestamp } from '@/core/utils';
import type { Snapshot } from '@/shared/models/domain';

export function useBackupsViewModel() {
  const refresh = useDbRefresh();
  const [items, setItems] = useState<Snapshot[]>(() =>
    env.useMocks ? [...db.snapshots] : [],
  );
  const [busy, setBusy] = useState<number[]>([]);
  const { show } = useToast();

  useEffect(() => {
    void snapshotRepository
      .list()
      .then(setItems)
      .catch((error) =>
        show(error instanceof Error ? error.message : 'Unable to load snapshots.'),
      );
  }, [refresh, show]);

  const restore = (id: number) => {
    if (busy.includes(id)) return;
    const currentItem = items.find((s) => s.id === id);
    setBusy((v) => [...v, id]);
    setTimeout(async () => {
      try {
        await snapshotRepository.restore(id);
        if (currentItem) {
          show(`Restored "${currentItem.title}" cleanly.`);
        }
      } catch (error) {
        show(error instanceof Error ? error.message : 'Unable to restore snapshot.');
      } finally {
        setBusy((v) => v.filter((x) => x !== id));
      }
    }, RESTORE_MS);
  };

  return {
    items: items.map((s) => ({ ...s, timestamp: formatTimestamp(s.createdAt) })),
    busy,
    restore,
  };
}
