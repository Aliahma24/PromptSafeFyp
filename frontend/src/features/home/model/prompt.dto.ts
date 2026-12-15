export type PromptDto={text:string;agent:string;runtime_mode:string};
export type PromptApprovalDto={id:number;title:string;agent:string;risk_level:'Low'|'Medium'|'High';plain_summary:string;dry_run_summary:string;raw_command:string};
