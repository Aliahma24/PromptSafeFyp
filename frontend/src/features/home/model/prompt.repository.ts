import { addActivity, db } from '@/mocks/mockDatabase';
import { evaluateCommandMock } from '@/mocks/mockPromptInterpreter';
import { liveEventBus } from '@/core/realtime/liveEventBus';
import type { ActionType, AgentName, EvaluationOutcome, RuntimeMode } from '@/shared/models/domain';
import { env } from '@/core/config/env';
import { apiEndpoints } from '@/core/http/apiEndpoints';
import { request } from '@/core/http/httpClient';
import type { EvaluateActionResponseDto } from './prompt.dto';
import { mapEvaluationResponseDto } from './prompt.mapper';

export const promptRepository = {
  evaluate: (
    command: string,
    actionType: ActionType,
    agent: AgentName,
    runtime: RuntimeMode,
    onStage: (stage: 'intercepted' | 'dry_run' | 'queued') => void,
  ): Promise<EvaluationOutcome> => {
    if (!env.useMocks) {
      onStage('intercepted');
      return request<EvaluateActionResponseDto>(apiEndpoints.evaluateAction, {
        method: 'POST',
        body: JSON.stringify({
          command,
          action_type: actionType,
          agent,
          runtime_mode: runtime,
        }),
      }).then((dto) => {
        const outcome = mapEvaluationResponseDto(dto);
        onStage('queued');
        liveEventBus.publish(
          outcome.decision === 'REVIEW' ? 'approval.created' : 'audit.appended',
        );
        return outcome;
      });
    }

    return new Promise<EvaluationOutcome>((resolve) => {
      onStage('intercepted');
      setTimeout(() => onStage('dry_run'), 450);
      setTimeout(() => {
        const outcome = evaluateCommandMock(command, actionType, agent);
        if (outcome.decision === 'REVIEW' && outcome.approval) {
          db.approvals.unshift(outcome.approval);
          addActivity(agent, `${outcome.approval.title} (Queued for review)`, 'Pending');
          liveEventBus.publish('approval.created');
        } else if (outcome.decision === 'BLOCK') {
          addActivity(agent, `Blocked ${actionType.toUpperCase()} command: ${command.slice(0, 60)}`, 'Blocked');
        } else {
          addActivity(agent, `Allowed safe ${actionType.toUpperCase()} command: ${command.slice(0, 60)}`, 'Allowed');
        }
        onStage('queued');
        resolve(outcome);
      }, 1000);
    });
  },
};
