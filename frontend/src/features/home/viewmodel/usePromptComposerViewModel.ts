import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { promptRepository } from '../model/prompt.repository';
import { useAppSession } from '@/app/session/AppSessionProvider';
import { useToast } from '@/shared/hooks/useToast';
import { PIPELINE_HIDE_MS } from '@/core/config/appConstants';
import type { ActionType, EvaluationOutcome } from '@/shared/models/domain';
import { usePipelineProgressViewModel } from './usePipelineProgressViewModel';

export function usePromptComposerViewModel() {
  const [command, setCommand] = useState('');
  const [actionType, setActionType] = useState<ActionType>('sql');
  const [lastOutcome, setLastOutcome] = useState<EvaluationOutcome | null>(null);
  const { stage, setStage, reset } = usePipelineProgressViewModel();
  const ref = useRef<HTMLTextAreaElement>(null);
  const { agent, setAgent, runtime } = useAppSession();
  const { show } = useToast();
  const navigate = useNavigate();

  const simulate = async () => {
    if (!command.trim()) {
      show('Enter a SQL query or shell command to test.');
      ref.current?.focus();
      return;
    }
    const submitted = command.trim();
    setStage('intercepted');
    setLastOutcome(null);
    try {
      const outcome = await promptRepository.evaluate(
        submitted,
        actionType,
        agent,
        runtime,
        setStage,
      );
      setLastOutcome(outcome);
      setTimeout(() => {
        reset();
        if (outcome.decision === 'REVIEW' && outcome.approval) {
          show(
            `Queued "${outcome.approval.title}" for approval.`,
            'Open Approvals',
            () => navigate('/approvals'),
          );
        } else if (outcome.decision === 'BLOCK') {
          show('Blocked by Policy Rules. Logged in Activity Log.', 'View Log', () =>
            navigate('/activity'),
          );
        } else {
          show('Allowed as safe read-only action. Logged in Activity Log.');
        }
      }, PIPELINE_HIDE_MS);
    } catch (error) {
      reset();
      show(error instanceof Error ? error.message : 'Unable to evaluate command.');
    }
  };

  return {
    command,
    setCommand,
    actionType,
    setActionType,
    lastOutcome,
    ref,
    agent,
    selectAgent: setAgent,
    stage,
    simulate,
    runtime,
    openApprovals: () => navigate('/approvals'),
    openActivity: () => navigate('/activity'),
    copyMcpConfig: () => {
      const envBase = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim();
      const base = (envBase || 'https://promptsafe-api.freeads.pk').replace(/\/+$/, '');
      const snippet = JSON.stringify(
        {
          mcpServers: {
            promptsafe: {
              serverUrl: `${base}/mcp`,
            },
          },
        },
        null,
        2,
      );
      if (navigator.clipboard?.writeText) {
        void navigator.clipboard.writeText(snippet);
      }
      show('Copied live Remote MCP configuration.');
    },
  };
}
