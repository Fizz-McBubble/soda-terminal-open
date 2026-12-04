import { readDevelopmentPanelForDisplay } from "./developmentPanelTargetPresentation";
import {
  getPlayerBuildKnowledgeProfile,
  getPlayerBuildAuthorityProfile,
} from "../gameDataPacks/currentPlayerDevelopmentGuidance33";
import type { AccountRoster, RosterAgent } from "../assault/types";
import type { DriveDisc } from "../domain/schemas";
import type { TeamExecutionMember } from "../decision/teamExecutionProjection";
import {
  resolveWEngine,
  type ResolvedWEngine,
} from "../decision/wEngineResolver";
import { getAgentProfile } from "../gameDataPacks/agentProfile";
import { currentPanelData } from "../gameDataPacks/panel/currentPanelData";
import { defaultAscensionForLevel } from "../gameDataPacks/panel/wEngineGrowth";
import { type CurrentBuildTargetPanelContext } from "../gameDataPacks/currentBuildAuthority";
import { getCandidateWarehouseConstraintForTeam } from "../gameDataPacks/candidateWarehouseConstraints";
import { resolveReviewedTeamDiscDirections } from "../gameDataPacks/reviewedTeamDiscConditions";
import { createAgentDevelopmentPanelProjection } from "./agentDevelopmentPanelProjection";
import {
  evaluateSourceBoundAttackSupport,
  type SourceBoundAttackSupport,
} from "../calculation/sourceBoundAgentSupport";
import { getCharacterPanelFields } from "../application/characterPanelFields";
import { developmentBuildContext } from "../application/developmentBuildContext";
import {
  characterPanelLabels,
  createAgentDevelopmentWorkbenchViewModel,
  targetPanelLowerBound,
} from "./agentDevelopmentWorkbenchViewModel";

export type TeamExecutionAttributeCurrentStatus =
  | "exact"
  | "baseline"
  | "missing";
export type TeamExecutionAttributeTargetStatus =
  | "formal"
  | "candidate"
  | "missing";

export type TeamExecutionAttributeRow = {
  label: string;
  key?: string;
  detail?: boolean;
  group?: "primary" | "supplementary" | "resource";
  outOfCombatValue?: number;
  currentValue?: number;
  /** The account's currently equipped out-of-combat panel, when exactly reproducible. */
  outOfCombat: string;
  /** The final out-of-combat value after applying the suggested six discs and W-Engine. */
  current: string;
  /** The sourced contribution of the suggested six physical discs; never a final panel value. */
  contribution: string;
  /** A quantitative target when the current profile actually contains one. */
  target: string;
  outOfCombatStatus: TeamExecutionAttributeCurrentStatus;
  currentStatus: TeamExecutionAttributeCurrentStatus;
  targetStatus: TeamExecutionAttributeTargetStatus;
  /** A sourced build-direction emphasis, not a graduation judgement. */
  isPriority: boolean;
  /** True only for an exact current projection and a same-version quantitative target. */
  isBelowTarget: boolean;
};

export type TeamExecutionAttributePanel = {
  attackSupport?: {
    current: SourceBoundAttackSupport;
    suggested: SourceBoundAttackSupport;
    delta: number | null;
  };
  availability: "available" | "partial" | "unavailable";
  rows: readonly TeamExecutionAttributeRow[];
  source: {
    outOfCombat: {
      status: TeamExecutionAttributeCurrentStatus;
      panelVersion: string;
      gameVersion: string | null;
      discIds: readonly string[];
      wEngineId: string | null;
      reason: string | null;
    };
    current: {
      status: TeamExecutionAttributeCurrentStatus;
      panelVersion: string;
      gameVersion: string | null;
      discIds: readonly string[];
      wEngineId: string | null;
      reason: string | null;
    };
    target: {
      fieldPath: "build.target_panel";
      conditions?: readonly string[];
      status: TeamExecutionAttributeTargetStatus;
      gameVersion: string | null;
      sourceIds: readonly string[];
    };
    recommendation: {
      available: boolean;
      sourceIds: readonly string[];
    };
  };
  copy: {
    heading: string;
    current: string;
    target: string;
  };
};

const priorityTerms = {
  生命值: ["生命", "hp"],
  攻击力: ["攻击", "attack", "atk"],
  防御力: ["防御", "def"],
  冲击力: ["冲击", "impact"],
  暴击率: ["暴击率", "crit rate", "crit_rate"],
  暴击伤害: ["暴击伤害", "crit damage", "crit_dmg"],
  异常掌控: ["异常掌控", "anomaly mastery", "anomaly_mastery"],
  异常精通: ["异常精通", "anomaly proficiency", "anomaly_proficiency"],
  穿透率: ["穿透", "pen"],
  能量自动回复: ["能量", "energy regen", "energy_regen"],
} as const;

function sourceStatus(
  status: string | undefined,
): TeamExecutionAttributeTargetStatus {
  return status === "formal"
    ? "formal"
    : status === "missing" || !status
      ? "missing"
      : "candidate";
}

function currentGameVersion() {
  return currentPanelData.version.match(/^(\d+\.\d+)/)?.[1] ?? null;
}

type WEngineFact = Pick<
  ResolvedWEngine,
  "engineId" | "level" | "ascension" | "refinement"
>;

/**
 * Team Execution records the confirmed refinement as part of its suggested
 * equipment parameter. Explicit growth parameters take precedence; legacy
 * recommendations retain the level-60 baseline. Neither inherits growth from
 * the currently equipped account copy.
 */
export function resolveSuggestedWEngineParameters(
  suggested: TeamExecutionMember["suggested"]["wEngine"],
  recommendedPrimary: WEngineFact | null,
): WEngineFact | null {
  if (!suggested) return recommendedPrimary;
  return {
    engineId: suggested.engineId,
    level: suggested.level ?? 60,
    ascension:
      suggested.ascension ?? defaultAscensionForLevel(suggested.level ?? 60),
    refinement: suggested.refinement,
  };
}

function displayTargetConditions(conditions: readonly string[]) {
  return conditions
    .map((condition) => {
      const trimmed = condition.trim();
      return trimmed.replace(/[。；;]+$/u, "") || trimmed;
    })
    .join("；");
}

function agentWithWEngine(
  agent: RosterAgent,
  engine: WEngineFact | null,
): RosterAgent {
  if (!engine) return agent;
  return {
    ...agent,
    wEngineDetails: {
      ...agent.wEngineDetails,
      id: engine.engineId,
      level: engine.level,
      ascension: engine.ascension,
      refinement: engine.refinement,
    },
  };
}

function isBaselineProjection(agent: RosterAgent, engine: WEngineFact | null) {
  const progressionIsBaseline =
    agent.source === "manual" &&
    agent.progressionManuallySet !== true &&
    agent.manualSource !== "manual_override";
  const engineIsBaseline =
    Boolean(engine) && agent.manualSource === "manual_initial_default";
  return progressionIsBaseline || engineIsBaseline;
}

function hasPriority(direction: readonly string[], label: string) {
  const terms = priorityTerms[label as keyof typeof priorityTerms] ?? [];
  return direction.some((item) => {
    const normalized = item.toLocaleLowerCase();
    return terms.some((term) => normalized.includes(term.toLocaleLowerCase()));
  });
}

/**
 * Projects the member's *suggested* Team Execution combination. It intentionally
 * does not consume the page presentation model or estimate a target panel.
 */
export function createTeamExecutionAttributePanel(input: {
  agent: RosterAgent;
  member: TeamExecutionMember;
  equippedDiscIds?: readonly string[];
  discs: readonly DriveDisc[];
  wEngines?: AccountRoster["wEngines"];
  memberIds?: readonly string[];
  buildDirectionConditions?: Pick<
    CurrentBuildTargetPanelContext,
    "agentStateById" | "selectedDirectionIdByAgentId"
  >;
}): TeamExecutionAttributePanel {
  const profile = getPlayerBuildKnowledgeProfile(input.agent.agentId);
  const agentProfile = getAgentProfile(input.agent.agentId);
  const suggested = input.member.suggested;
  const wEngineResolution = resolveWEngine({
    agent: input.agent,
    legacyWEngines: input.wEngines,
    recommendedWEngineIds: suggested.wEngine
      ? [suggested.wEngine.engineId]
      : undefined,
  });
  const buildContext = input.memberIds
    ? {
        memberIds: input.memberIds,
        ...input.buildDirectionConditions,
        agentStateById: input.buildDirectionConditions?.agentStateById ?? {
          [input.agent.agentId]: {
            mindscape: input.agent.mindscape,
            potentialImage: input.agent.potentialImage,
          },
        },
      }
    : undefined;
  const mainStatGuidance = getPlayerBuildAuthorityProfile(
    input.agent.agentId,
    buildContext,
  )?.guidance.fields.find((field) => field.fieldId === "build.main_sub_stats");
  const branchGuidance =
    mainStatGuidance?.contextualApplicability && mainStatGuidance.value !== null
      ? mainStatGuidance
      : null;
  const selectedDirection =
    buildContext && !branchGuidance
      ? getCandidateWarehouseConstraintForTeam(
          input.agent.agentId,
          buildContext,
        )?.reviewedTeamDirectionId
      : undefined;
  const reviewedDirection =
    selectedDirection && buildContext
      ? resolveReviewedTeamDiscDirections(
          input.agent.agentId,
          buildContext,
        ).find(
          (direction) =>
            direction.id === selectedDirection &&
            (Object.keys(direction.mainStats ?? {}).length > 0 ||
              direction.subStatCandidates?.length),
        )
      : undefined;
  const equippedDiscIds = input.equippedDiscIds ?? input.member.current.discIds;
  const currentEngine = wEngineResolution.current;
  const currentProjectionAgent = agentWithWEngine(input.agent, currentEngine);
  const outOfCombatPanel = createAgentDevelopmentPanelProjection({
    agent: currentProjectionAgent,
    discs: [...input.discs],
    planDiscIds: [...equippedDiscIds],
  }).result;
  const outOfCombatWorkbench = createAgentDevelopmentWorkbenchViewModel({
    agent: input.agent,
    profile,
    activePlan: {
      name: "Team Execution current out-of-combat",
      warehouseRefs: [...equippedDiscIds],
    },
    discs: [...input.discs],
    targetPanel: null,
    panel: outOfCombatPanel,
  });
  const engine = resolveSuggestedWEngineParameters(
    suggested.wEngine,
    wEngineResolution.recommendedPrimary,
  );
  const hasSupportedEngine = Boolean(
    engine && currentPanelData.wEngines[engine.engineId],
  );
  const projectedAgent: RosterAgent = {
    ...agentWithWEngine(
      input.agent,
      hasSupportedEngine && engine ? engine : null,
    ),
    wEngineCopyId: null,
    wEngineDetails:
      hasSupportedEngine && engine
        ? {
            ...input.agent.wEngineDetails,
            id: engine.engineId,
            level: engine.level,
            ascension: engine.ascension,
            refinement: engine.refinement,
          }
        : { id: null, name: null, level: null, refinement: null },
  };
  const targetContext = {
    ...developmentBuildContext(projectedAgent),
    agentId: input.agent.agentId,
  };
  const targetField = readDevelopmentPanelForDisplay(input.agent.agentId, {
    ...buildContext,
    ...targetContext,
  });
  const targetStatus = sourceStatus(targetField?.status);
  const panel = createAgentDevelopmentPanelProjection({
    agent: projectedAgent,
    discs: [...input.discs],
    planDiscIds: suggested.discIds,
    planWEngine:
      hasSupportedEngine && engine ? projectedAgent.wEngineDetails : undefined,
  }).result;
  const workbench = createAgentDevelopmentWorkbenchViewModel({
    agent: projectedAgent,
    profile,
    activePlan: {
      name: "Team Execution suggested",
      warehouseRefs: [...suggested.discIds],
    },
    discs: [...input.discs],
    targetPanel: targetField
      ? { value: targetField.value, status: targetField.status }
      : null,
    targetContext,
    panel,
  });
  const currentStatus: TeamExecutionAttributeCurrentStatus =
    panel.status === "ok" ? "exact" : "missing";
  const outOfCombatStatus: TeamExecutionAttributeCurrentStatus =
    outOfCombatPanel.status === "ok"
      ? isBaselineProjection(input.agent, currentEngine)
        ? "baseline"
        : "exact"
      : "missing";
  const exactGameVersion = currentGameVersion();
  // Free-text conditions are visible evidence, not proof this account satisfies them.
  const comparable =
    currentStatus === "exact" &&
    targetField !== null &&
    !targetField.conditions.length;
  const branchStats = branchGuidance?.value as
    | { sub?: unknown; subStats?: unknown }
    | undefined;
  const branchSubStats = branchStats?.sub ?? branchStats?.subStats;
  const priority =
    Array.isArray(branchSubStats) &&
    branchSubStats.every((stat) => typeof stat === "string")
      ? branchSubStats
      : (reviewedDirection?.subStatCandidates ??
        profile.recommendation?.subStats ??
        []);
  const knownValue = (values: object, key: string): number | undefined => {
    const value = (values as Record<string, unknown>)[key];
    return typeof value === "number" && Number.isFinite(value)
      ? value
      : undefined;
  };
  const rows = getCharacterPanelFields(input.agent.agentId).map((field) => {
    const { key, label, detail } = field;
    const fact = workbench.facts.find(
      (item) => item.key === key || (!item.key && item.label === label),
    );
    const outOfCombatFact = outOfCombatWorkbench.facts.find(
      (item) => item.key === key || (!item.key && item.label === label),
    );
    const legacyLabel = characterPanelLabels.find((item) => item === label);
    const target = legacyLabel
      ? targetPanelLowerBound(
          targetField
            ? { value: targetField.value, status: targetField.status }
            : null,
          legacyLabel,
        )
      : null;
    const currentValue =
      panel.status === "ok" ? knownValue(panel.values, key) : undefined;
    const outOfCombatValue =
      outOfCombatPanel.status === "ok"
        ? knownValue(outOfCombatPanel.values, key)
        : undefined;
    return {
      key,
      label,
      detail,
      group: field.group,
      currentValue,
      outOfCombatValue,
      outOfCombat:
        outOfCombatValue === undefined
          ? "—"
          : (outOfCombatFact?.current ?? "—"),
      current: currentValue === undefined ? "—" : (fact?.current ?? "—"),
      contribution: fact?.contribution ?? "无可证副词条",
      target: fact?.target ?? "—",
      outOfCombatStatus:
        outOfCombatValue === undefined ? "missing" : outOfCombatStatus,
      currentStatus: currentValue === undefined ? "missing" : currentStatus,
      targetStatus:
        !fact || fact.targetEvidence === "missing" ? "missing" : targetStatus,
      isPriority:
        hasPriority(priority, label) || Boolean(field.presentationPriority),
      isBelowTarget:
        comparable &&
        currentValue !== undefined &&
        target !== null &&
        currentValue < target,
    } satisfies TeamExecutionAttributeRow;
  });
  const baseRecommendationSourceIds = agentProfile.fields
    .filter((field) => field.path === "build.main_sub_stats")
    .flatMap((field) => field.sourceRefs.map((source) => source.id));
  const recommendationSourceIds = [
    ...new Set(
      branchGuidance
        ? branchGuidance.sourceRefs.map((source) => source.id)
        : reviewedDirection
          ? [
              ...(!reviewedDirection.subStatCandidates?.length
                ? baseRecommendationSourceIds
                : []),
              `reviewed-team-disc-${reviewedDirection.id}`,
              ...(reviewedDirection.additionalSources ?? []).map(
                (source) => source.id,
              ),
            ]
          : baseRecommendationSourceIds,
    ),
  ];
  const availability =
    currentStatus === "exact" &&
    rows.some((row) => row.targetStatus !== "missing")
      ? "available"
      : outOfCombatStatus === "exact" ||
          currentStatus === "exact" ||
          priority.length ||
          rows.some((row) => row.contribution !== "无可证副词条")
        ? "partial"
        : "unavailable";
  const currentCopy =
    currentStatus === "exact"
      ? "当前求解方案的角色、建议音擎与六张实体盘已复算为局外面板。"
      : `当前求解方案暂不能复算最终面板：${panel.status === "unsupported" ? panel.reason : "缺少可用输入。"}`;
  const targetCopy = rows.some((row) => row.targetStatus !== "missing")
    ? comparable
      ? "毕业推荐与当前局外面板属于同一版本；仅量化字段会标出低于推荐值。"
      : targetField?.conditions.length
        ? `毕业推荐适用条件：${displayTargetConditions(targetField.conditions)}。条件尚未逐项核对，不标记差距。`
        : "已有毕业目标参考，但当前局外面板版本无法证明可比；不标记差距。"
    : priority.length
      ? "暂无同版本量化毕业推荐；保留已录入的重点属性方向，不对毕业状态作判断。"
      : "暂无同版本量化毕业推荐或重点属性方向。";
  return {
    availability,
    rows,
    ...(input.agent.agentId === "agent-remielle" && input.memberIds
      ? (() => {
          const current = evaluateSourceBoundAttackSupport({
            memberIds: input.memberIds,
            initialAttack:
              outOfCombatStatus === "exact"
                ? outOfCombatPanel.values.atk
                : null,
          });
          const suggested = evaluateSourceBoundAttackSupport({
            memberIds: input.memberIds,
            initialAttack: currentStatus === "exact" ? panel.values.atk : null,
          });
          return {
            attackSupport: {
              current,
              suggested,
              delta:
                current.status === "supported" &&
                suggested.status === "supported"
                  ? suggested.value! - current.value!
                  : null,
            },
          };
        })()
      : {}),
    source: {
      outOfCombat: {
        status: outOfCombatStatus,
        panelVersion: currentPanelData.version,
        gameVersion: exactGameVersion,
        discIds: [...equippedDiscIds],
        wEngineId: currentEngine?.engineId ?? null,
        reason:
          outOfCombatPanel.status === "unsupported"
            ? (outOfCombatPanel.reason ?? null)
            : null,
      },
      current: {
        status: currentStatus,
        panelVersion: currentPanelData.version,
        gameVersion: exactGameVersion,
        discIds: [...suggested.discIds],
        wEngineId: engine?.engineId ?? null,
        reason: panel.status === "unsupported" ? (panel.reason ?? null) : null,
      },
      target: {
        fieldPath: "build.target_panel",
        conditions: targetField?.conditions ?? [],
        status: targetStatus,
        gameVersion: targetField?.gameVersion ?? null,
        sourceIds: targetField?.sourceRefs.map((source) => source.id) ?? [],
      },
      recommendation: {
        available: Boolean(priority.length),
        sourceIds: recommendationSourceIds,
      },
    },
    copy: { heading: "角色详细属性", current: currentCopy, target: targetCopy },
  };
}
