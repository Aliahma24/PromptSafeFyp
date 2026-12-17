import { addActivity, db } from '@/mocks/mockDatabase';
import { liveEventBus } from '@/core/realtime/liveEventBus';
import type { Approval } from '@/shared/models/domain';
import { env } from '@/core/config/env';
import { apiEndpoints } from '@/core/http/apiEndpoints';
import { request } from '@/core/http/httpClient';
import type { ApprovalDto } from './approval.dto';
import { mapApprovalDto } from './approval.mapper';

export const approvalRepository = {
  list: async (): Promise<Approval[]> =>
    env.useMocks
      ? [...db.approvals]
      : (await request<ApprovalDto[]>(apiEndpoints.approvals)).map(mapApprovalDto),

  resolve: async (
    id: number,
    approve: boolean,
    dbName: string,
  ): Promise<Approval | null> => {
    if (!env.useMocks) {
      const dto = await request<ApprovalDto | { approval?: ApprovalDto }>(
        apiEndpoints[approve ? 'approve' : 'reject'](id),
        { method: 'POST' },
      );
      if (approve) {
        liveEventBus.publish('snapshot.created');
      }
      liveEventBus.publish('approval.resolved');
      liveEventBus.publish('audit.appended');
      const resolvedDto = 'approval' in dto && dto.approval ? dto.approval : (dto as ApprovalDto);
      return resolvedDto && typeof resolvedDto.id === 'number'
        ? mapApprovalDto(resolvedDto)
        : null;
    }

    const i = db.approvals.findIndex((x) => x.id === id);
    if (i < 0) return null;
    const [item] = db.approvals.splice(i, 1);
    if (approve) {
      db.snapshots.unshift({
        id: Date.now(),
        title: item.title,
        target: `${dbName} | ${item.agent}`,
        createdAt: new Date().toISOString(),
        detail: `Pre-execution snapshot saved for: ${item.plainSummary}`,
        restored: false,
      });
      liveEventBus.publish('snapshot.created');
      addActivity(item.agent, `Approved & executed: ${item.title}`, 'Approved');
    } else {
      addActivity(item.agent, `Rejected action: ${item.title}`, 'Blocked');
    }
    liveEventBus.publish('approval.resolved');
    return item;
  },
};
