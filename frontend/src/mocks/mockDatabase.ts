import type { Activity, Approval, Snapshot } from '@/shared/models/domain';
import { liveEventBus } from '@/core/realtime/liveEventBus';
import { makeId, shortHash } from '@/core/utils';

export const db: {
  approvals: Approval[];
  snapshots: Snapshot[];
  activities: Activity[];
} = {
  approvals: [
    {
      id: 101,
      title: 'Clean up 142 inactive user accounts',
      agent: 'Cursor',
      actionType: 'sql',
      decision: 'REVIEW',
      riskLevel: 'High',
      riskScore: 0.84,
      topSignals: ['bulk DELETE statement', 'missing LIMIT clause', 'affects >100 rows'],
      reversible: true,
      plainSummary:
        'Deletes 142 user rows that have not logged in for over 365 days.',
      dryRunSummary: '142 rows affected | Automatic pre-run snapshot ready',
      rawCommand:
        "DELETE FROM users\nWHERE active = false\n  AND last_login_at < NOW() - INTERVAL '365 days';",
    },
    {
      id: 102,
      title: 'Update tax rate on 38 draft orders',
      agent: 'Antigravity',
      actionType: 'sql',
      decision: 'REVIEW',
      riskLevel: 'Medium',
      riskScore: 0.56,
      topSignals: ['state-modifying UPDATE', 'filtered with WHERE'],
      reversible: true,
      plainSummary:
        'Updates regional tax rate from 7.5% to 8.0% on 38 draft orders.',
      dryRunSummary: '38 rows affected | Automatic pre-run snapshot ready',
      rawCommand:
        "UPDATE orders\nSET tax_rate = 0.080\nWHERE status = 'draft' AND region = 'WEST';",
    },
  ],
  snapshots: [
    {
      id: 201,
      title: 'Users Table Snapshot',
      target: 'PostgreSQL | public.users',
      createdAt: '2026-12-15T11:10:00.000Z',
      detail: 'Saved automatically before archiving 24 inactive trial accounts',
      restored: false,
    },
    {
      id: 202,
      title: 'Product Pricing Snapshot',
      target: 'PostgreSQL | public.products',
      createdAt: '2026-12-15T09:30:00.000Z',
      detail: 'Saved automatically before updating prices on 19 catalog items',
      restored: false,
    },
  ],
  activities: [
    {
      id: 301,
      occurredAt: '2026-12-15T11:35:00.000Z',
      agent: 'Cursor',
      description: 'Proposed cleaning up 142 inactive user accounts (Awaiting review)',
      hashShort: '9f84c2a1...e71b',
      status: 'Pending',
    },
    {
      id: 302,
      occurredAt: '2026-12-15T11:18:00.000Z',
      agent: 'Claude Code',
      description: 'Blocked DELETE without WHERE on payments table',
      hashShort: '7d31e904...4c8a',
      status: 'Blocked',
    },
    {
      id: 303,
      occurredAt: '2026-12-15T11:10:00.000Z',
      agent: 'Cursor',
      description: 'Archived 24 inactive trial accounts with pre-run snapshot',
      hashShort: '3a90b512...91f0',
      status: 'Approved',
    },
    {
      id: 304,
      occurredAt: '2026-12-15T10:45:00.000Z',
      agent: 'Antigravity',
      description: 'Verified read-only schema query on staging database',
      hashShort: '1c67f823...04d2',
      status: 'Allowed',
    },
  ],
};

export const addActivity = (
  agent: Activity['agent'],
  description: string,
  status: Activity['status'],
) => {
  db.activities.unshift({
    id: makeId(),
    occurredAt: new Date().toISOString(),
    agent,
    description,
    hashShort: shortHash(),
    status,
  });
  liveEventBus.publish('audit.appended');
};
