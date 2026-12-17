import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from '@/mocks/mockDatabase';
import { env } from '@/core/config/env';
import { approvalRepository } from '../model/approval.repository';
import { useDbRefresh } from '@/shared/components/useDbRefresh';
import { useToast } from '@/shared/hooks/useToast';
import { useAppSession } from '@/app/session/AppSessionProvider';
import { CARD_EXIT_MS } from '@/core/config/appConstants';
import type { Approval } from '@/shared/models/domain';
import { useRawCommandViewModel } from './useRawCommandViewModel';

export function useApprovalsViewModel() {
  const navigate = useNavigate();
  const refresh = useDbRefresh();
  const [items, setItems] = useState<Approval[]>(() =>
    env.useMocks ? [...db.approvals] : [],
  );
  const [busy, setBusy] = useState<number[]>([]);
  const { expanded, toggle: toggleCommand } = useRawCommandViewModel();
  const { show } = useToast();
  const { runtime } = useAppSession();

  useEffect(() => {
    void approvalRepository
      .list()
      .then(setItems)
      .catch((error) =>
        show(error instanceof Error ? error.message : 'Unable to load approvals.'),
      );
  }, [refresh, show]);

  const act = (id: number, approve: boolean) => {
    if (busy.includes(id)) return;
    const currentItem = items.find((x) => x.id === id);
    setBusy((v) => [...v, id]);
    setTimeout(async () => {
      try {
        const resolved = await approvalRepository.resolve(
          id,
          approve,
          runtime === 'docker_postgres' ? 'PostgreSQL' : 'SQLite Fallback',
        );
        const target = resolved ?? currentItem;
        if (target) {
          show(
            approve
              ? `Approved "${target.title}" and saved snapshot.`
              : `Rejected "${target.title}". No changes applied.`,
          );
        }
      } catch (error) {
        show(error instanceof Error ? error.message : 'Unable to update approval.');
      } finally {
        setBusy((v) => v.filter((x) => x !== id));
      }
    }, CARD_EXIT_MS);
  };

  return {
    items,
    busy,
    expanded,
    toggleCommand,
    approve: (id: number) => act(id, true),
    reject: (id: number) => act(id, false),
    goHome: () => navigate('/'),
  };
}
