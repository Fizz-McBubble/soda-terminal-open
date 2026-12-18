import { useI18n } from "../../i18n";
import {
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
} from "react";
import { useNavigate } from "react-router-dom";
import { useWarehouseTeamOrigin } from "./useWarehouseTeamOrigin";
import { beginUsageOperation } from "../../usageStatistics/client";
import { playerErrorMessage } from "../../application/playerErrorMessage";
import {
  CalculationQueryClientContext,
  type useAccountDecisionWorld,
  type useTargetTeamWarehouseFitCalculation,
} from "../../application/accountDecisionWorldHooks";
import {
  calculationQueryContractVersion,
  type TargetTeamWarehouseFitQueryResult,
} from "../../application/calculationQueryContract";
import type { useF5AccountSummary } from "../../components/f5AccountSummaryContext";
import { SavedOverviewDeleteDialog } from "../SavedOverviewDeleteDialog";
import { TeamConstraintResetPanel } from "../TeamLoadoutOverviewParts";
import { TeamLoadoutOverview } from "../TeamLoadoutOverview";
import { useBoxOverviewSelection } from "./useBoxOverviewSelection";
import type { TeamLoadoutOverviewItem } from "../teamLoadoutOverviewTypes";
import type { useTeamPickerQueries } from "./useTeamPickerQueries";
import {
  currentTeamAnalysisSession,
  setCurrentTeamAnalysisSession,
  type LastCompleteAnalysis,
  type TeamAnalysisResult,
  type TeamAnalysisState,
} from "../teamAnalysisSession";
import {
  loadCurrentTeamOverviewFromQuery,
  restoreCurrentTeamAnalysisSession,
  retainTeamAnalysisAfterSavedPlanDeletion,
} from "../teamAnalysisRecovery";

export function TeamAnalysisOverviewView({
  analysis,
  decisionWorld,
  accountSummary,
  hardConstraintPanel,
  remainingBoxSelector,
  requestedSelectedId,
  setRequestedSelectedId,
  overviewFeedback,
  setOverviewFeedback,
  savingOverviewState,
  preparingItemId,
  setPreparingItemId,
  preparationError,
  setPreparationError,
  prepareRequest: prepareRequestRef,
  analysisRequest: analysisRequestRef,
  queryTeamRoute,
  calculateTargetTeamWarehouseFit,
  queueFitOverview,
  startAnalysis,
  startRemainingBoxAnalysis,
  setAnalysis,
  setLastCompleteAnalysis,
}: {
  analysis: LastCompleteAnalysis;
  decisionWorld: ReturnType<typeof useAccountDecisionWorld>;
  accountSummary: ReturnType<typeof useF5AccountSummary>;
  hardConstraintPanel: React.ReactNode;
  remainingBoxSelector: React.ReactNode;
  requestedSelectedId: string | null;
  setRequestedSelectedId: (id: string | null) => void;
  overviewFeedback: string | null;
  setOverviewFeedback: (feedback: string | null) => void;
  savingOverviewState?: "refreshing" | "saved" | null;
  preparingItemId: string | null;
  setPreparingItemId: (id: string | null) => void;
  preparationError: { runId: string; itemId: string; message: string } | null;
  setPreparationError: (
    err: { runId: string; itemId: string; message: string } | null,
  ) => void;
  prepareRequest: MutableRefObject<number>;
  analysisRequest: MutableRefObject<number>;
  queryTeamRoute: ReturnType<typeof useTeamPickerQueries>["queryTeamRoute"];
  calculateTargetTeamWarehouseFit: ReturnType<
    typeof useTargetTeamWarehouseFitCalculation
  >;
  queueFitOverview: (
    result: TeamAnalysisResult,
    fits: Record<string, TargetTeamWarehouseFitQueryResult>,
  ) => void;
  startAnalysis: (options?: { forceRefresh?: boolean }) => void;
  startRemainingBoxAnalysis: () => void;
  setAnalysis: React.Dispatch<React.SetStateAction<TeamAnalysisState>>;
  setLastCompleteAnalysis: React.Dispatch<
    React.SetStateAction<LastCompleteAnalysis | null>
  >;
}) {
  const navigate = useNavigate();
  const { locale, t } = useI18n();
  const isEn = locale === "en";
  const calculationClient = useContext(CalculationQueryClientContext);
  useEffect(() => {
    if (!overviewFeedback) return;
    const isDeleteSuccess =
      overviewFeedback.includes("账户资产未改动") ||
      overviewFeedback.includes("Account assets were not changed");
    if (!isDeleteSuccess) return;
    const timer = window.setTimeout(() => setOverviewFeedback(null), 3200);
    return () => window.clearTimeout(timer);
  }, [overviewFeedback, setOverviewFeedback]);
  const [pendingDelete, setPendingDelete] =
    useState<TeamLoadoutOverviewItem | null>(null);
  const preparingRef = useRef<number | null>(null);
  const { result } = analysis;
  const bangbooStarsById = useMemo(
    () =>
      Object.fromEntries(
        result.warehouse.roster.bangboos.flatMap((bangboo) =>
          bangboo.owned &&
          bangboo.stars &&
          bangboo.stars >= 1 &&
          bangboo.stars <= 5
            ? [[bangboo.bangbooId, bangboo.stars as 1 | 2 | 3 | 4 | 5]]
            : [],
        ),
      ),
    [result.warehouse.roster.bangboos],
  );
  const { discId, fromDisc, originNote, initialUiState } =
    useWarehouseTeamOrigin(result);
  const recommendationBlock =
    result.decisionSnapshot.decisionAuthority.status === "blocked"
      ? { reasons: result.decisionSnapshot.decisionAuthority.blockers }
      : undefined;
  const reanalyze = result.reservations
    ? startRemainingBoxAnalysis
    : () => startAnalysis({ forceRefresh: true });
  const runLost = decisionWorld.analysisIssue?.kind === "run_lost";
  const savedPlanDeletionNotice =
    analysis.kind === "stale" && analysis.reason === "saved_plan_deleted"
      ? result.overviewModel.contextNote
      : null;
  const runLostRef = useRef(runLost);
  const accountRef = useRef(accountSummary);
  const liveAccountIdRef = useRef(decisionWorld.liveInput?.warehouse.accountId);
  useLayoutEffect(() => {
    runLostRef.current = runLost;
    if (accountSummary && !accountSummary.hydrating)
      accountRef.current = accountSummary;
    liveAccountIdRef.current = decisionWorld.liveInput?.warehouse.accountId;
  }, [runLost, accountSummary, decisionWorld.liveInput]);

  const fitsAreCurrent =
    analysis.kind === "complete" &&
    !runLost &&
    decisionWorld.status === "current" &&
    decisionWorld.run.input.warehouse.accountId ===
      result.warehouse.accountId &&
    decisionWorld.liveFingerprint === result.inputFingerprint &&
    (result.sourceRunId
      ? decisionWorld.run.runId === result.sourceRunId
      : decisionWorld.run.runId === result.analysisRunId &&
        result.decisionSnapshot.fingerprint.inputHash ===
          result.inputFingerprint);

  const { selectedModel, setOverviewSelection } = useBoxOverviewSelection(
    calculationClient,
    result,
    fitsAreCurrent,
  );
  const visibleOverviewModel = fitsAreCurrent
    ? (selectedModel ?? result.fitOverviewModel ?? result.overviewModel)
    : result.overviewModel;
  const visibleGroups = visibleOverviewModel.groups;
  const availableIds = new Set(
    visibleGroups.flatMap((group) => group.items.map((item) => item.id)),
  );
  const selectedId =
    requestedSelectedId && availableIds.has(requestedSelectedId)
      ? requestedSelectedId
      : result.overviewModel.initialSelectedId;
  const hasExecutableRecommendation = result.overviewModel.groups.some(
    (group) => group.kind === "recommended",
  );
  const restrictedByHardConstraints =
    result.decisionSnapshot.hardConstraints.active.length > 0 &&
    !hasExecutableRecommendation;
  const resultConstraintPanel = restrictedByHardConstraints ? (
    <TeamConstraintResetPanel
      accountId={accountSummary?.accountId}
      activeCount={result.decisionSnapshot.hardConstraints.active.length}
      teamCount={result.decisionSnapshot.portfolioInput.preference.teamCount}
      blocked
    />
  ) : (
    hardConstraintPanel
  );

  return (
    <>
      {resultConstraintPanel}
      <TeamLoadoutOverview
        scopeActions={
          <div className="f5v-remaining-box-toolbar">
            {discId && (
              <button
                type="button"
                className="button button--quiet"
                onClick={() =>
                  navigate("/warehouse/discs", {
                    state: {
                      warehouseReturn: {
                        accountId: result.warehouse.accountId,
                        discId,
                      },
                    },
                  })
                }
              >
                {t("warehouse.review.back")}
              </button>
            )}
            {remainingBoxSelector}
            {runLost && !recommendationBlock && analysis.kind !== "stale" ? (
              <button
                className="button button--secondary f5v-box-analysis-entry__secondary-action"
                type="button"
                onClick={reanalyze}
              >
                {t("warehouse.header.reanalyze")}
              </button>
            ) : null}
            {result.reservations ? (
              <div className="f5v-remaining-box__status" role="status">
                <span>
                  {t("warehouse.review.reserved", {
                    count: result.reservations.length,
                  })}
                </span>
                <button
                  className="button button--secondary f5v-box-analysis-entry__secondary-action"
                  type="button"
                  onClick={() => startAnalysis()}
                >
                  {t("warehouse.review.allAgents")}
                </button>
              </div>
            ) : null}
          </div>
        }
        key={`${result.appSessionId}:${result.warehouse.accountId}:${result.analysisRunId}:${result.capturedAt.getTime()}:${fromDisc ?? ""}`}
        initialUiState={initialUiState}
        onUiStateChange={(overviewUiState) => {
          setOverviewSelection(overviewUiState.recommendedQuery);
          const session = currentTeamAnalysisSession;
          if (
            session?.result.appSessionId !== result.appSessionId ||
            session.result.warehouse.accountId !== result.warehouse.accountId ||
            session.result.analysisRunId !== result.analysisRunId ||
            session.result.capturedAt.getTime() !== result.capturedAt.getTime()
          )
            return;
          setCurrentTeamAnalysisSession({
            ...session,
            result: { ...session.result, overviewUiState },
          });
        }}
        answer={result.overviewModel.answer}
        recommendationBlock={recommendationBlock}
        coverage={result.overviewModel.coverage}
        groups={visibleGroups}
        favoriteAgentIds={
          decisionWorld.liveInput?.warehouse.accountId ===
          result.warehouse.accountId
            ? decisionWorld.liveInput.developmentPriorityAgentIds
            : undefined
        }
        bangbooStarsById={bangbooStarsById}
        selectedId={selectedId}
        preparingItemId={preparingItemId}
        preparationError={
          preparationError?.runId === result.analysisRunId
            ? preparationError
            : null
        }
        contextNote={
          (savingOverviewState === "refreshing"
            ? isEn
              ? "Team plan saved — refreshing recommendations in the background…"
              : "队伍方案已保存，正在后台更新队伍建议…"
            : savingOverviewState === "saved"
              ? isEn
                ? "Team plan saved."
                : "队伍方案已保存。"
              : null) ??
          savedPlanDeletionNotice ??
          decisionWorld.analysisIssue?.message ??
          overviewFeedback ??
          originNote
        }
        onSelect={(id) => {
          prepareRequestRef.current += 1;
          preparingRef.current = null;
          setPreparingItemId(null);
          setPreparationError(null);
          setRequestedSelectedId(id);
        }}
        onPreviewSelectionChange={() => {
          prepareRequestRef.current += 1;
          preparingRef.current = null;
          setPreparingItemId(null);
          setPreparationError(null);
        }}
        onPrimaryAction={(item, bangboo) => {
          if (
            preparingRef.current !== null ||
            accountRef.current?.accountId !== result.warehouse.accountId ||
            accountRef.current?.appSessionId !== result.appSessionId ||
            (liveAccountIdRef.current &&
              liveAccountIdRef.current !== result.warehouse.accountId)
          )
            return;
          setPreparationError(null);
          if (!item.detailCandidateId && item.kind !== "saved") {
            setOverviewFeedback(
              isEn
                ? "No team details are available for this entry."
                : "该记录没有可打开的队伍详情。",
            );
            return;
          }
          if (runLost && item.kind !== "saved") {
            setOverviewFeedback(
              decisionWorld.analysisIssue?.message ??
                (isEn
                  ? "Current analysis is unavailable. Please reanalyze."
                  : "当前分析暂不可用，请重新分析。"),
            );
            return;
          }
          if (item.kind === "saved" || !fitsAreCurrent) {
            navigate(item.destination);
            return;
          }
          const request = ++prepareRequestRef.current;
          const isCurrentPreparation = () =>
            request === prepareRequestRef.current &&
            !accountRef.current?.hydrating &&
            accountRef.current?.accountId === result.warehouse.accountId &&
            accountRef.current?.appSessionId === result.appSessionId &&
            (!liveAccountIdRef.current ||
              liveAccountIdRef.current === result.warehouse.accountId);
          preparingRef.current = request;
          const finishUsage = beginUsageOperation("team_loadout");
          setPreparingItemId(item.id);
          setPreparationError(null);
          setOverviewFeedback(null);
          void queryTeamRoute(result, item.detailCandidateId!)
            .then(async (entry) => {
              if (!isCurrentPreparation()) {
                finishUsage("cancelled");
                return;
              }
              if (runLostRef.current) {
                finishUsage("cancelled");
                setOverviewFeedback(
                  isEn
                    ? "Current analysis is unavailable. Please reanalyze."
                    : "当前分析暂不可用，请重新分析。",
                );
                return;
              }
              if (!entry.team || !entry.targetCandidateId) {
                navigate(item.destination);
                return;
              }
              const team = entry.team;
              if (
                !entry.discOnlyCandidate &&
                !team.bangbooId &&
                !entry.automaticBangboo &&
                !bangboo
              ) {
                navigate(item.destination);
                return;
              }
              const cached = result.targetTeamFits[team.id];
              if (
                cached?.candidateId === entry.targetCandidateId &&
                (!bangboo ||
                  (cached.effectiveEquipmentParameters?.bangbooId ===
                    bangboo.bangbooId &&
                    cached.effectiveEquipmentParameters?.bangbooStars ===
                      bangboo.stars))
              ) {
                navigate(item.destination);
                return;
              }
              let fit: TargetTeamWarehouseFitQueryResult;
              if (
                bangboo &&
                !entry.discOnlyCandidate &&
                cached?.candidateId !== entry.targetCandidateId
              ) {
                if (!calculationClient)
                  throw new Error(
                    isEn
                      ? "Analysis service is currently unavailable. Please retry."
                      : "当前分析服务不可用，请重试。",
                  );
                fit = await calculationClient.calculateTargetTeamWarehouseFit({
                  contractVersion: calculationQueryContractVersion,
                  kind: "target_team_warehouse_fit",
                  runId: result.analysisRunId,
                  candidateId: entry.targetCandidateId,
                  playerBangbooSelection: {
                    teamKey: team.id,
                    bangbooId: bangboo.bangbooId,
                    bangbooStars: bangboo.stars,
                  },
                });
              } else {
                // A player-edited fit owns the engine choices. Only replace its Bangboo.
                const previous =
                  cached?.candidateId === entry.targetCandidateId
                    ? cached.effectiveEquipmentParameters
                    : undefined;
                if (bangboo && !previous)
                  throw new Error(
                    isEn
                      ? "Verified Bangboo parameters are missing. Please select one on the loadout page."
                      : "当前配装缺少可确认的邦布参数，请在配装页选择。",
                  );
                fit =
                  bangboo && previous
                    ? await calculateTargetTeamWarehouseFit(
                        result.analysisRunId,
                        entry.targetCandidateId,
                        {
                          ...previous,
                          bangbooId: bangboo.bangbooId,
                          bangbooStars: bangboo.stars,
                        },
                      )
                    : await calculateTargetTeamWarehouseFit(
                        result.analysisRunId,
                        entry.targetCandidateId,
                      );
              }
              if (!isCurrentPreparation()) {
                finishUsage("cancelled");
                return;
              }
              if (runLostRef.current) {
                finishUsage("cancelled");
                setOverviewFeedback(
                  isEn
                    ? "Current analysis is unavailable. Please reanalyze."
                    : "当前分析暂不可用，请重新分析。",
                );
                return;
              }
              const session = currentTeamAnalysisSession;
              if (
                session?.kind !== "complete" ||
                session.result.appSessionId !== result.appSessionId ||
                session.result.warehouse.accountId !==
                  result.warehouse.accountId ||
                session.result.analysisRunId !== result.analysisRunId ||
                session.result.inputFingerprint !== result.inputFingerprint
              ) {
                finishUsage("cancelled");
                setOverviewFeedback(
                  isEn
                    ? "Team recommendations changed. Please reselect this team."
                    : "队伍建议已变化，请重新选择这支队伍。",
                );
                return;
              }
              finishUsage(fit.status === "ready" ? "success" : "incomplete");
              const nextFits = {
                ...session.result.targetTeamFits,
                [team.id]: fit,
              };
              setCurrentTeamAnalysisSession({
                ...session,
                result: {
                  ...session.result,
                  targetTeamFits: nextFits,
                  fitOverviewModel: undefined,
                },
              });
              navigate(item.destination);
              queueFitOverview(session.result, nextFits);
            })
            .catch((error: unknown) => {
              const cancelled =
                error instanceof Error && error.name === "AbortError";
              finishUsage(
                isCurrentPreparation() && !cancelled ? "failure" : "cancelled",
              );
              if (isCurrentPreparation())
                setPreparationError({
                  runId: result.analysisRunId,
                  itemId: item.id,
                  message: cancelled
                    ? isEn
                      ? "Loadout generation was canceled."
                      : "本次配装已取消。"
                    : playerErrorMessage(
                        error,
                        isEn
                          ? "Failed to generate loadout. Please try again."
                          : "本次配装生成失败，请重试。",
                      ),
                });
            })
            .finally(() => {
              if (preparingRef.current === request) preparingRef.current = null;
              if (request === prepareRequestRef.current)
                setPreparingItemId(null);
            });
        }}
        onDeleteSaved={setPendingDelete}
        onEmptyAction={
          result.warehouse.roster.agents.filter((agent) => agent.owned).length <
          3
            ? () => navigate("/assets/agents")
            : undefined
        }
        analysisStale={analysis.kind === "stale"}
        onReanalyze={reanalyze}
        restrictedByHardConstraints={restrictedByHardConstraints}
      />
      {pendingDelete ? (
        <SavedOverviewDeleteDialog
          accountId={accountSummary?.accountId}
          item={pendingDelete}
          onCancel={() => setPendingDelete(null)}
          onDeleted={async (title) => {
            const refreshRequest = ++analysisRequestRef.current;
            setOverviewFeedback(
              isEn
                ? `Deleted “${title}”. Account assets were not changed.`
                : `已删除“${title}”；账户资产未改动。`,
            );
            setPendingDelete(null);
            const previous = currentTeamAnalysisSession ?? analysis;
            const retained = retainTeamAnalysisAfterSavedPlanDeletion(
              previous,
              pendingDelete.id,
            );
            setCurrentTeamAnalysisSession(retained);
            setAnalysis(retained);
            setLastCompleteAnalysis(retained);
            try {
              const refreshed = await decisionWorld.refresh();
              if (!refreshed || !accountSummary)
                throw new Error("refresh unavailable");
              if (previous.result.reservations) return;
              const overviewModel = await loadCurrentTeamOverviewFromQuery(
                refreshed,
                calculationClient,
              );
              const next = restoreCurrentTeamAnalysisSession(
                accountSummary,
                {
                  status: "current",
                  run: refreshed,
                  liveFingerprint: refreshed.snapshot.fingerprint.inputHash,
                },
                null,
                overviewModel,
              );
              if (!next || refreshRequest !== analysisRequestRef.current)
                return;
              next.result.overviewUiState =
                currentTeamAnalysisSession?.result.overviewUiState ??
                previous.result.overviewUiState;
              setCurrentTeamAnalysisSession(next);
              setAnalysis(next);
              setLastCompleteAnalysis(next);
            } catch {
              const active = currentTeamAnalysisSession;
              if (
                refreshRequest !== analysisRequestRef.current ||
                active?.kind !== "stale" ||
                active.result.appSessionId !== retained.result.appSessionId ||
                active.result.decisionSnapshot !==
                  retained.result.decisionSnapshot
              )
                return;
              const unavailable = retainTeamAnalysisAfterSavedPlanDeletion(
                active,
                pendingDelete.id,
                isEn
                  ? `Deleted “${title}”. Team recommendations have not refreshed yet.`
                  : `已删除“${title}”；队伍建议暂未更新。`,
              );
              setCurrentTeamAnalysisSession(unavailable);
              setAnalysis(unavailable);
              setLastCompleteAnalysis(unavailable);
            }
          }}
        />
      ) : null}
    </>
  );
}
