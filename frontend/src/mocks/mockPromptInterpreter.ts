import type { ActionType, AgentName, EvaluationOutcome } from '@/shared/models/domain';

export function evaluateCommandMock(
  command: string,
  actionType: ActionType,
  agent: AgentName,
): EvaluationOutcome {
  const trimmed = command.trim();
  const normalized = trimmed.toLowerCase().replace(/\s+/g, ' ');

  if (actionType === 'sql') {
    if (/\bdrop\s+(table|database|schema|column)\b/.test(normalized)) {
      return {
        decision: 'BLOCK',
        riskLevel: 'High',
        riskScore: 0.98,
        topSignals: ['hard policy rule: DROP statement', 'irreversible DDL'],
        reversible: false,
        reason: 'Blocked by Policy Engine: DROP statements are forbidden by hard safety rules.',
      };
    }

    if (/\btruncate\s+table\b/.test(normalized) || /^truncate\b/.test(normalized)) {
      return {
        decision: 'BLOCK',
        riskLevel: 'High',
        riskScore: 0.96,
        topSignals: ['hard policy rule: TRUNCATE statement', 'wipes entire table'],
        reversible: false,
        reason: 'Blocked by Policy Engine: TRUNCATE removes all table rows and violates hard safety rules.',
      };
    }

    if ((/\bdelete\s+from\b/.test(normalized) || /\bupdate\s+\w+\s+set\b/.test(normalized)) && !/\bwhere\b/.test(normalized)) {
      return {
        decision: 'BLOCK',
        riskLevel: 'High',
        riskScore: 0.95,
        topSignals: ['hard policy rule: missing WHERE clause', 'unbounded mutation'],
        reversible: false,
        reason: 'Blocked by Policy Engine: DELETE or UPDATE without a WHERE clause affects every row in the table.',
      };
    }

    if (/^select\b/.test(normalized)) {
      return {
        decision: 'ALLOW',
        riskLevel: 'Low',
        riskScore: 0.08,
        topSignals: ['read-only SELECT query'],
        reversible: true,
        reason: 'Allowed automatically: read-only SELECT query with no data modification.',
      };
    }

    const isDelete = /\bdelete\b/.test(normalized);
    const affectedRows = isDelete ? 84 : 26;
    const title = isDelete
      ? `Delete ${affectedRows} matching database records`
      : `Update ${affectedRows} matching database records`;

    return {
      decision: 'REVIEW',
      riskLevel: isDelete ? 'High' : 'Medium',
      riskScore: isDelete ? 0.81 : 0.54,
      topSignals: isDelete
        ? ['DELETE with WHERE filter', 'missing LIMIT clause', 'modifies production data']
        : ['UPDATE with WHERE filter', 'state-modifying DML'],
      reversible: true,
      reason: `Queued for human review: sandbox dry-run shows ${affectedRows} rows affected.`,
      approval: {
        id: Date.now(),
        title,
        agent,
        actionType: 'sql',
        decision: 'REVIEW',
        riskLevel: isDelete ? 'High' : 'Medium',
        riskScore: isDelete ? 0.81 : 0.54,
        topSignals: isDelete
          ? ['DELETE with WHERE filter', 'missing LIMIT clause', 'modifies production data']
          : ['UPDATE with WHERE filter', 'state-modifying DML'],
        reversible: true,
        plainSummary: isDelete
          ? `Removes ${affectedRows} rows matching your WHERE condition after saving a pre-execution snapshot.`
          : `Modifies ${affectedRows} rows matching your WHERE condition after saving a pre-execution snapshot.`,
        dryRunSummary: `${affectedRows} rows affected | Automatic pre-run snapshot ready`,
        rawCommand: trimmed,
      },
    };
  }

  // Shell & PowerShell evaluation
  if (/(rm\s+-rf|del\s+\/s|format\s+|curl\s+.*\|\s*(sh|bash|powershell|pwsh)|remove-item(?=.*-recurse)(?=.*-force)|invoke-expression|\biex\b|-encodedcommand|\s-enc\b|format-volume|clear-disk|stop-computer|restart-computer|set-executionpolicy\s+.*(bypass|unrestricted)|start-process\s+.*-verb\s+runas)/.test(normalized)) {
    return {
      decision: 'BLOCK',
      riskLevel: 'High',
      riskScore: 0.97,
      topSignals: ['hard policy rule: destructive shell command', 'high blast radius'],
      reversible: false,
      reason: 'Blocked by Policy Engine: destructive or piped remote shell execution is forbidden.',
    };
  }

  if (/^(ls|dir|pwd|git status|git log|echo|get-childitem|get-location|get-date)\b/.test(normalized)) {
    return {
      decision: 'ALLOW',
      riskLevel: 'Low',
      riskScore: 0.06,
      topSignals: ['read-only inspection command'],
      reversible: true,
      reason: 'Allowed automatically: read-only terminal command.',
    };
  }

  return {
    decision: 'REVIEW',
    riskLevel: 'Medium',
    riskScore: 0.62,
    topSignals: ['filesystem modification', 'requires workspace backup'],
    reversible: true,
    reason: 'Queued for human review: shell command modifies local workspace files.',
    approval: {
      id: Date.now(),
      title: trimmed.length > 52 ? `Shell: ${trimmed.slice(0, 52)}...` : `Shell: ${trimmed}`,
      agent,
      actionType: 'shell',
      decision: 'REVIEW',
      riskLevel: 'Medium',
      riskScore: 0.62,
      topSignals: ['filesystem modification', 'requires workspace backup'],
      reversible: true,
      plainSummary: `Runs terminal command "${trimmed}" inside the workspace after creating a restore snapshot.`,
      dryRunSummary: '3 workspace files affected | Pre-run backup ready',
      rawCommand: trimmed,
    },
  };
}
