export type ApprovalDto = {
  id: number;
  title: string;
  agent: string;
  action_type?: 'sql' | 'shell';
  decision?: 'ALLOW' | 'REVIEW' | 'BLOCK';
  risk_level: 'Low' | 'Medium' | 'High';
  risk_score?: number;
  top_signals?: string[];
  reversible?: boolean;
  plain_summary: string;
  dry_run_summary: string;
  raw_command: string;
};
