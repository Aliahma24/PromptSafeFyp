import type { Approval } from '@/shared/models/domain';
import type { ApprovalDto } from './approval.dto';

export const mapApprovalDto = (dto: ApprovalDto): Approval => ({
  id: dto.id,
  title: dto.title,
  agent: dto.agent as Approval['agent'],
  actionType: dto.action_type ?? 'sql',
  decision: dto.decision ?? 'REVIEW',
  riskLevel: dto.risk_level,
  riskScore: dto.risk_score,
  topSignals: dto.top_signals ?? [],
  reversible: dto.reversible ?? true,
  plainSummary: dto.plain_summary,
  dryRunSummary: dto.dry_run_summary,
  rawCommand: dto.raw_command,
});
