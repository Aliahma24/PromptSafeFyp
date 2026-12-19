import { useEffect, useState } from 'react';
import { db } from '@/mocks/mockDatabase';
import { env } from '@/core/config/env';
import { useDbRefresh } from '@/shared/components/useDbRefresh';
import { formatTimestamp } from '@/core/utils';
import { auditRepository } from '../model/audit.repository';
import { useToast } from '@/shared/hooks/useToast';
import type { Activity } from '@/shared/models/domain';

export function useActivityLogViewModel() {
  const refresh = useDbRefresh();
  const [items, setItems] = useState<Activity[]>(() =>
    env.useMocks ? [...db.activities] : [],
  );
  const { show } = useToast();

  useEffect(() => {
    void auditRepository
      .list()
      .then(setItems)
      .catch((error) =>
        show(error instanceof Error ? error.message : 'Unable to load activity.'),
      );
  }, [refresh, show]);

  return {
    items: items.map((a) => ({ ...a, time: formatTimestamp(a.occurredAt) })),
  };
}
