export type AgentName='Cursor'|'Antigravity'|'Claude Code';
export type RuntimeMode='docker_postgres'|'local_sqlite';
export type RiskLevel='Low'|'Medium'|'High';
export type AuditStatus='Pending'|'Blocked'|'Approved'|'Allowed';
export type Approval={id:number;title:string;agent:AgentName;riskLevel:RiskLevel;plainSummary:string;dryRunSummary:string;rawCommand:string};
export type Snapshot={id:number;title:string;target:string;createdAt:string;detail:string;restored:boolean};
export type Activity={id:number;occurredAt:string;agent:AgentName|'PromptSafe';description:string;hashShort:string;status:AuditStatus};
