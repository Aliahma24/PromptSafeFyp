import { mapApprovalDto } from '@/features/approvals/model/approval.mapper';
import type { EvaluationOutcome } from '@/shared/models/domain';
import type { EvaluateActionResponseDto } from './prompt.dto';

export const mapEvaluationResponseDto = (
  dto: EvaluateActionResponseDto,
): EvaluationOutcome => ({
  decision: dto.decision,
  riskLevel: dto.risk_level,
  riskScore: dto.risk_score,
  topSignals: dto.top_signals ?? [],
  reversible: dto.reversible,
  reason: dto.reason,
  approval: dto.approval ? mapApprovalDto(dto.approval) : undefined,
});
