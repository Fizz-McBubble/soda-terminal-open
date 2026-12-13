import { selectPlayerConfirmableTargetBangbooSelection } from "../decision/targetTeamEquipmentParameters";
import { projectTeamEquipmentRecommendations } from "../decision/teamEquipmentRecommendations";
import { isAdmittedBoxTeam } from "../decision/admittedTeamBangbooOptions";
import { resolveTargetTeamFitEntry } from "../pages/teamTargetFitEntry";
import type {
  AccountDecisionRun,
  CalculationQueryClient,
} from "./calculationQueryContract";
import { equipmentParameterSelection } from "./equipmentParameterSelection";
import { targetTeamBuildDirectionConditions } from "./targetTeamEffectivePotentialConditions";

type FitQuery = Parameters<
  CalculationQueryClient["calculateTargetTeamWarehouseFit"]
>[0];

// Resolve the selected Bangboo against the rated W-Engine defaults before solving discs.
export function sourceBangbooQuery(
  query: FitQuery,
  defaults: FitQuery["equipmentParameters"] | null,
) {
  const choice = query.playerBangbooSelection;
  if (!choice) return null;
  if (!defaults)
    throw new Error("当前配装缺少可确认的邦布参数，请在配装页选择。");
  const { bangbooId, bangbooStars } = choice;
  if (
    defaults.bangbooId === bangbooId &&
    defaults.bangbooStars === bangbooStars
  )
    return null;
  return {
    ...query,
    playerBangbooSelection: undefined,
    equipmentParameters: { ...defaults, bangbooId, bangbooStars },
  };
}

export function resolvePlayerConfirmedTargetTeamQuery(
  query: FitQuery,
  run: AccountDecisionRun,
) {
  const choice = query.playerBangbooSelection;
  if (!choice) return null;
  if (query.equipmentParameters) throw new Error("队伍装备参数不能重复指定。");
  const entry = resolveTargetTeamFitEntry(
    run.snapshot,
    choice.teamKey,
    run.input.warehouse,
  );
  const input = entry.playerConfirmableBangbooInput;
  if (entry.targetCandidateId !== query.candidateId)
    throw new Error("当前队伍的邦布确认已失效，请重新选择。");
  // For source-bound teams the rated play chooses the W-Engines in
  // prepareLocalTargetTeamSolve. Let that path resolve the exact defaults.
  if (!input && entry.team?.bangbooId) return null;
  if (!input) throw new Error("当前队伍的邦布确认已失效，请重新选择。");
  const bangbooSelection = selectPlayerConfirmableTargetBangbooSelection({
    ...input,
    bangbooId: choice.bangbooId,
    bangbooStarsById: { [choice.bangbooId]: choice.bangbooStars },
  });
  const recommendations = projectTeamEquipmentRecommendations({
    includeReviewedSourceOptions: isAdmittedBoxTeam(input.memberIds),
    memberIds: input.memberIds,
    bangbooSelection,
    roster: run.input.warehouse.roster,
    ...targetTeamBuildDirectionConditions({
      memberIds: input.memberIds,
      roster: run.input.warehouse.roster,
      developmentTeamDirection: query.developmentTeamDirection,
    }),
  });
  const equipmentParameters = equipmentParameterSelection({
    memberIds: input.memberIds,
    recommendations,
    effectiveParameters: {
      wEngines: [],
      bangbooId: choice.bangbooId,
      bangbooStars: choice.bangbooStars,
    },
  });
  if (equipmentParameters.wEngines.some((engine) => !engine.engineId))
    throw new Error("这支队伍缺少完整音擎参数，暂不能生成配装。");
  return {
    contractVersion: query.contractVersion,
    kind: query.kind,
    runId: query.runId,
    candidateId: query.candidateId,
    equipmentParameters,
    developmentTeamDirection: query.developmentTeamDirection,
    scenarioSelection: query.scenarioSelection,
    eventConditionDeclarationsByAgentId:
      query.eventConditionDeclarationsByAgentId,
    declaredEventComparison32: query.declaredEventComparison32,
    standardReference32: query.standardReference32,
  };
}
