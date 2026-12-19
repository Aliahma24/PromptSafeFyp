import type { ApprovalDto } from '@/features/approvals/model/approval.dto';

export type EvaluateActionRequestDto = {
  command: string;
  action_type: 'sql' | 'shell';
  agent: string;
  runtime_mode: string;
};

export type EvaluateActionResponseDto = {
  decision: 'ALLOW' | 'REVIEW' | 'BLOCK';
  risk_level: 'Low' | 'Medium' | 'High';
  risk_score: number;
  top_signals: string[];
  reversible: boolean;
  reason: string;
  approval?: ApprovalDto;
};
