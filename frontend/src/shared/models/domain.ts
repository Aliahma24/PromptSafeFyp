export type AgentName = 'Cursor' | 'Antigravity' | 'Claude Code';
export type ActionType = 'sql' | 'shell';
export type RuntimeMode = 'docker_postgres' | 'local_sqlite';
export type RiskLevel = 'Low' | 'Medium' | 'High';
export type Decision = 'ALLOW' | 'REVIEW' | 'BLOCK';
export type AuditStatus = 'Pending' | 'Blocked' | 'Approved' | 'Allowed';

export type Approval = {
  id: number;
  title: string;
  agent: AgentName;
  actionType?: ActionType;
  decision?: Decision;
  riskLevel: RiskLevel;
  riskScore?: number;
  topSignals?: string[];
  reversible?: boolean;
  plainSummary: string;
  dryRunSummary: string;
  rawCommand: string;
};

export type EvaluationOutcome = {
  decision: Decision;
  riskLevel: RiskLevel;
  riskScore: number;
  topSignals: string[];
  reversible: boolean;
  reason: string;
  approval?: Approval;
};

export type Snapshot = {
  id: number;
  title: string;
  target: string;
  createdAt: string;
  detail: string;
  restored: boolean;
};

export type Activity = {
  id: number;
  occurredAt: string;
  agent: AgentName | 'PromptSafe';
  description: string;
  hashShort: string;
  status: AuditStatus;
};
