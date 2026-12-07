import { PlayerSelect } from "../components/PlayerSelect";
import { ExplanationPopover } from "../components/ExplanationPopover";
import type { teamPlanBuildDirections } from "./teamPlanBuildDirections";
import type { RefObject } from "react";
import type { TeamExecutionPresentation } from "./teamExecutionPresentation";
import type { DecisionTeamViewModel } from "./teamLoadoutDecisionViewModel";
import { TeamPlanHeaderIdentity } from "./TeamPlanHeaderIdentity";

type TeamPlanHeaderProps = {
  buildSelectionControl?: import("react").ReactNode;
  deleteAction?: import("react").ReactNode;
  comparisonScenarioControl?: import("react").ReactNode;
  standardReferenceControl?: import("react").ReactNode;
  team: DecisionTeamViewModel;
  executionPresentation: TeamExecutionPresentation | null;
  headingRef: RefObject<HTMLHeadingElement | null>;
  backButtonRef: RefObject<HTMLButtonElement | null>;
  readOnly: boolean;
  savedPlanState?: "saved" | "stale" | "refreshing";
  usingRemainingBox?: boolean;
  teamRatingLabel?: string;
  onBack: () => void;
  onReanalyze: () => void;
  onSave: () => void;
};

/**
 * The routed team workspace owns this header so the accepted Golden surface
 * stays independent of the legacy agent-plan editor below it.
 */
export function TeamPlanHeader({
  buildSelectionControl,
  deleteAction,
  comparisonScenarioControl,
  standardReferenceControl,
  team,
  executionPresentation,
  headingRef,
  backButtonRef,
  readOnly,
  savedPlanState,
  usingRemainingBox = false,
  teamRatingLabel,
  onBack,
  onReanalyze,
  onSave,
}: TeamPlanHeaderProps) {
  return (
    <header className="optimizer-plan__team-heading">
      <TeamPlanHeaderIdentity
        title={team.title}
        headingRef={headingRef}
        backButtonRef={backButtonRef}
        teamRatingLabel={teamRatingLabel}
        onBack={onBack}
      />
      <div className="optimizer-plan__team-actions">
        {buildSelectionControl}
        {comparisonScenarioControl}
        {standardReferenceControl}
        {usingRemainingBox ? (
          <span className="f5v-remaining-box-badge">另一支队伍</span>
        ) : null}
        {savedPlanState && savedPlanState !== "stale" ? (
          <span className="optimizer-plan__stale-state">
            {savedPlanState === "saved" ? "已保存配装" : "正在更新配装"}
          </span>
        ) : null}
        {executionPresentation &&
        !savedPlanState &&
        executionPresentation.status !== "adjust" ? (
          <span
            className={`optimizer-plan__execution-state is-${executionPresentation.status}`}
          >
            {executionPresentation.statusLabel}
          </span>
        ) : null}
        <button
          className="button button--secondary"
          type="button"
          onClick={onReanalyze}
        >
          重新搭配
        </button>
        <button
          className="primary-action"
          type="button"
          aria-label="保存当前队伍方案"
          disabled={readOnly}
          onClick={onSave}
        >
          保存当前方案
        </button>
        {deleteAction}
      </div>
    </header>
  );
}

type TeamPlanBuildDirection = ReturnType<
  typeof teamPlanBuildDirections
>[number];

export function TeamPlanBuildSelector({
  buildDirections,
  selection,
  disabled,
  onSelect,
}: {
  buildDirections: TeamPlanBuildDirection[];
  selection?: Pick<TeamPlanBuildDirection, "agentId" | "directionId">;
  disabled: boolean;
  onSelect: (direction: TeamPlanBuildDirection | undefined) => void;
}) {
  const activeDirection = buildDirections.find(
    ({ agentId, directionId }) =>
      selection?.agentId === agentId && selection.directionId === directionId,
  );
  return buildDirections.length > 0 || selection ? (
    <>
      <PlayerSelect
        aria-label="队伍配装方案"
        value={
          activeDirection
            ? String(buildDirections.indexOf(activeDirection))
            : selection
              ? "previous"
              : ""
        }
        onChange={(value) => {
          onSelect(value === "" ? undefined : buildDirections[Number(value)]);
        }}
        disabled={disabled}
      >
        <option value="">推荐配装</option>
        {!activeDirection && selection ? (
          <option value="previous" disabled>
            当前配装
          </option>
        ) : null}
        {buildDirections.map(({ agentId, directionId, label }, index) => (
          <option key={agentId + ":" + directionId} value={index}>
            {label}
          </option>
        ))}
      </PlayerSelect>
      {activeDirection?.note ? (
        <ExplanationPopover label="配装说明" title="配装说明">
          <p>{activeDirection.note}</p>
        </ExplanationPopover>
      ) : null}
    </>
  ) : null;
}
