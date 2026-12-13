import { ShareButton } from '../components/share/ShareButton'
import { ratingExplanation } from "./teamLoadoutRatingExplanation";
import { TeamLoadoutPreviewMembers } from "./TeamLoadoutPreviewSummary";
import { ChevronRight, LoaderCircle } from "lucide-react";
import { decisionFreshnessPresentation } from "../application/playerDecisionPresentation";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import type {
  TeamLoadoutOverviewFamily,
  TeamLoadoutOverviewItem,
} from "./teamLoadoutOverviewModel";
import { TeamBangbooSuggestions } from "./TeamBangbooSuggestions";
import { teamPresentationOrder } from "./teamPresentationOrder";
import { GraduationCompletionLabel } from "./savedTeamGraduationPresentation";
import { TeamLoadoutEntityPortraits } from "./TeamLoadoutEntityPortraits";
import { TeamLoadoutRowContent } from "./TeamLoadoutRowContent";
import { preloadTeamLoadoutFamilyVisuals } from "./teamLoadoutVisualPreload";
import {
  familyRatingLabel,
  ratingLabel,
  ratingTitle,
} from "./teamRatingPresentation";
import { teamOutputSystemLabel } from "./teamOutputSystemFilter";
import { TeamGuidePreference } from "@soda/team-guide-preference";
import { TeamLoadoutDecisionSummary } from "./TeamLoadoutDecisionSummary";
import { TeamLoadoutPreviewEquipment } from "./TeamLoadoutPreviewEquipment";
import { useTeamSelectionMotion } from "../motion/useTeamSelectionMotion";
import {
  normalizeVisibleDecisionLines,
  presentTeamDecision,
  presentTeamPreparationError,
} from "./teamLoadoutVisibleDecisionText";
import { teamBangbooPreview } from "./teamBangbooPreview";
import { useI18n } from "../i18n";
import {
  localizedSavedTeamReason,
  localizedTeamFamilyTitle,
  localizedTeamItemTitle,
  localizedTeamPrimaryLabel,
  localizedTeamStateLabel,
} from "./teamLoadoutI18n";

export {
  TeamSavedPlanList,
  TeamCompletionCandidates,
  TeamConstraintResetPanel,
} from "./TeamLoadoutPreparation";

function teamStateTone(item: TeamLoadoutOverviewItem) {
  return item.stateLabel === "同阵容有方案" ? "saved" : item.kind;
}

function presentationReason(family: TeamLoadoutOverviewFamily) {
  return family.variants.length > 1 ||
    /还需补齐装备|成员已齐，?可开始配装/.test(family.reason)
    ? null
    : (normalizeVisibleDecisionLines([family.reason], "reason")[0] ?? null);
}

export function TeamRow({
  family,
  selected,
  activeVariantId,
  onSelect,
  recommendationOrdinal,
  showRecommendationOrdinal = false,
}: {
  family: TeamLoadoutOverviewFamily;
  selected: boolean;
  activeVariantId?: string;
  onSelect: () => void;
  recommendationOrdinal?: number;
  showRecommendationOrdinal?: boolean;
}) {
  const { locale, t } = useI18n();
  const primary =
    family.variants.find((variant) => variant.id === activeVariantId) ??
    family.variants[0]!;
  const title = localizedTeamFamilyTitle(family, primary);
  const stateLabel =
    primary === family.variants[0]
      ? localizedTeamStateLabel(family.stateLabel)
      : family.variants.length > 1
        ? t("teams.row.variantsCount", {
            state: localizedTeamStateLabel(primary.stateLabel),
            count: family.variants.length,
          })
        : localizedTeamStateLabel(primary.stateLabel);
  const reason = localizedSavedTeamReason(primary, presentationReason(family));
  const systemLabel = [
    teamOutputSystemLabel(primary),
    showRecommendationOrdinal && recommendationOrdinal
      ? t("teams.row.ordinal", { ordinal: recommendationOrdinal })
      : null,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <button
      className={`f5v-box-team-row${selected ? " is-selected" : ""}`}
      type="button"
      aria-pressed={selected}
      aria-label={[title, stateLabel, reason]
        .filter(Boolean)
        .join(locale === "en" ? ", " : "，")}
      onPointerEnter={() => preloadTeamLoadoutFamilyVisuals(family)}
      onFocus={() => preloadTeamLoadoutFamilyVisuals(family)}
      onClick={() => {
        preloadTeamLoadoutFamilyVisuals(family);
        onSelect();
      }}
    >
      <TeamLoadoutRowContent
        item={primary}
        title={title}
        rating={
          <small
            className="f5v-box-team-reference"
            title={ratingTitle(primary)}
          >
            {familyRatingLabel(family, primary)}
          </small>
        }
        meta={
          <>
            <small
              className={`f5v-box-team-state is-${teamStateTone(primary)}`}
            >
              {stateLabel}
            </small>
            <small className="f5v-box-team-system-label">{systemLabel}</small>
            {primary.kind === "saved" &&
            primary.graduationCompletion?.score != null ? (
              <GraduationCompletionLabel
                completion={primary.graduationCompletion}
              />
            ) : null}
          </>
        }
      />
      {reason ? (
        <span className="f5v-box-team-row__reason">{reason}</span>
      ) : null}
    </button>
  );
}

export function TeamDecisionCard({
  family,
  selected,
  activeVariantId,
  onSelect,
  recommendationOrdinal,
  showRecommendationOrdinal = false,
}: {
  family: TeamLoadoutOverviewFamily;
  selected: boolean;
  activeVariantId?: string;
  onSelect: () => void;
  recommendationOrdinal?: number;
  showRecommendationOrdinal?: boolean;
}) {
  const { locale, t } = useI18n();
  const primary =
    family.variants.find((variant) => variant.id === activeVariantId) ??
    family.variants[0]!;
  const title = localizedTeamFamilyTitle(family, primary);
  const reason = localizedSavedTeamReason(primary, presentationReason(family));
  const stateLabel = localizedTeamStateLabel(
    primary === family.variants[0] ? family.stateLabel : primary.stateLabel,
  );
  const systemLabel = [
    teamOutputSystemLabel(primary),
    showRecommendationOrdinal && recommendationOrdinal
      ? t("teams.row.ordinal", { ordinal: recommendationOrdinal })
      : null,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <button
      className={`f5v-box-team-decision-card${selected ? " is-selected" : ""}`}
      type="button"
      aria-pressed={selected}
      aria-label={[title, stateLabel, reason]
        .filter(Boolean)
        .join(locale === "en" ? ", " : "，")}
      onPointerEnter={() => preloadTeamLoadoutFamilyVisuals(family)}
      onFocus={() => preloadTeamLoadoutFamilyVisuals(family)}
      onClick={() => {
        preloadTeamLoadoutFamilyVisuals(family);
        onSelect();
      }}
    >
      <TeamLoadoutEntityPortraits item={primary} />
      <span className="f5v-box-team-decision-card__copy">
        <span className="f5v-box-team-card__title-line">
          <strong>{title}</strong>
          <small
            className="f5v-box-team-reference"
            title={ratingTitle(primary)}
          >
            {familyRatingLabel(family, primary)}
          </small>
        </span>
        <span className="f5v-box-team-card__meta-line">
          <small className={`f5v-box-team-state is-${teamStateTone(primary)}`}>
            {stateLabel}
          </small>
          <small className="f5v-box-team-system-label">{systemLabel}</small>
        </span>
        {reason ? (
          <span className="f5v-box-team-decision-card__reason">{reason}</span>
        ) : null}
      </span>
      <ChevronRight aria-hidden="true" size={20} />
    </button>
  );
}

export const TeamPreview = memo(function TeamPreview({
  family,
  activeVariantId,
  selectedBangboos,
  onSelectBangboo,
  onPrimaryAction,
  preparingItemId,
  preparationError,
  onReturnToList,
  recommendationOrdinal,
  analysisStale = false,
  bangbooStarsById,
}: {
  family: TeamLoadoutOverviewFamily;
  activeVariantId?: string;
  selectedBangboos?: Readonly<Record<string, string>>;
  onSelectBangboo?: (variantId: string, bangbooId: string) => void;
  onPrimaryAction: (
    item: TeamLoadoutOverviewItem,
    bangboo?: { bangbooId: string; stars: 1 | 2 | 3 | 4 | 5 },
  ) => void;
  preparingItemId?: string | null;
  preparationError?: { itemId: string; message: string } | null;
  onReturnToList?: () => void;
  recommendationOrdinal?: number | null;
  analysisStale?: boolean;
  bangbooStarsById?: Readonly<Record<string, 1 | 2 | 3 | 4 | 5>>;
}) {
  const { t } = useI18n();
  const variants = family.variants;
  const item =
    variants.find((variant) => variant.id === activeVariantId) ?? variants[0]!;
  const orderedAgentIds = teamPresentationOrder(item);
  const itemDisplayTitle = localizedTeamItemTitle(item, orderedAgentIds);
  const familyDisplayTitle = localizedTeamFamilyTitle(
    family,
    item,
    itemDisplayTitle,
  );
  const [localBangboos, setLocalBangboos] = useState<Record<string, string>>(
    {},
  );
  const {
    options,
    conditions,
    starsFor,
    hasScheme: hasSchemeParameters,
    defaultId,
  } = useMemo(
    () => teamBangbooPreview(item, bangbooStarsById),
    [item, bangbooStarsById],
  );
  const manualId = (selectedBangboos ?? localBangboos)[item.id];
  const selectedBangbooId =
    item.kind !== "saved" &&
    manualId &&
    options.some((option) => option.bangbooId === manualId)
      ? manualId
      : defaultId;
  const selectedStars = selectedBangbooId
    ? starsFor(selectedBangbooId)
    : undefined;
  const chosenStars =
    selectedStars ??
    (item.kind === "saved"
      ? undefined
      : options.find((o) => o.bangbooId === selectedBangbooId)?.defaultStars);
  const decisionPresentation = presentTeamDecision(item);
  const ratingNote = ratingExplanation(item);

  const variantMotionRef = useRef<HTMLDivElement>(null);
  useTeamSelectionMotion({
    scope: variantMotionRef,
    selectionKey: item.id,
    memberIds: orderedAgentIds,
  });

  useEffect(() => {
    preloadTeamLoadoutFamilyVisuals(family);
  }, [family]);

  return (
    <aside
      className="f5v-box-team-preview"
      data-motion-team-preview
      aria-labelledby="f5v-box-team-preview-title"
      data-result-state={
        analysisStale ? "stale" : item.kind === "saved" ? "saved" : "current"
      }
    >
      <div className="f5v-box-team-preview__scroll" ref={variantMotionRef}>
        {onReturnToList ? (
          <button
            className="button button--quiet f5v-box-team-mobile-navigation"
            type="button"
            onClick={onReturnToList}
          >
            {t("teams.preview.returnList")}
          </button>
        ) : null}
        <header>
          <div className="f5v-box-team-preview__title-line">
            <span
              className="f5v-box-team-preview__reference"
              title={ratingTitle(item)}
            >
              {ratingLabel(item)}
            </span>
            <h2 id="f5v-box-team-preview-title" tabIndex={-1}>
              {item.kind === "saved" ? familyDisplayTitle : itemDisplayTitle}
            </h2>
            <span className={`f5v-box-team-state is-${teamStateTone(item)}`}>
              {localizedTeamStateLabel(item.stateLabel)}
            </span>
            <span className="f5v-box-team-preview__system">
              {t("teams.preview.systemPrefix", {
                system: teamOutputSystemLabel(item),
              })}
              {recommendationOrdinal
                ? ` · ${t("teams.row.ordinal", { ordinal: recommendationOrdinal })}`
                : null}
            </span>
          </div>
          {ratingNote ? (
            <p className="f5v-box-team-preview__rating-note">{ratingNote}</p>
          ) : null}
          {(item.kind !== "saved" && familyDisplayTitle !== itemDisplayTitle) ||
          item.favoriteLabel ? (
            <div className="f5v-box-team-preview__context">
              {item.kind !== "saved" &&
              familyDisplayTitle !== itemDisplayTitle ? (
                <span className="f5v-box-team-family-context">
                  {t("teams.preview.familyContext", {
                    title: familyDisplayTitle,
                    count: variants.length,
                  })}
                </span>
              ) : null}
              {item.favoriteLabel ? (
                <span className="f5v-box-team-favorite-match">
                  {item.favoriteLabel}
                </span>
              ) : null}
            </div>
          ) : null}
          {analysisStale ? (
            <p className="f5v-box-team-freshness" role="status">
              {decisionFreshnessPresentation("stale").detail}
            </p>
          ) : null}
          {item.kind === "saved" && item.graduationCompletion?.score != null ? (
            <GraduationCompletionLabel completion={item.graduationCompletion} />
          ) : null}
        </header>
        <nav
          className="f5v-box-team-preview__actions"
          aria-label={t("teams.preview.actionsAria")}
        >
          {preparationError?.itemId === item.id ? (
            <p className="f5v-box-team-preview__prepare-error" role="alert">
              {presentTeamPreparationError(
                preparationError.message,
                item.kind === "saved",
              )}
            </p>
          ) : null}
          <button
            className="button button--primary f5v-box-team-primary"
            type="button"
            disabled={preparingItemId === item.id || analysisStale}
            aria-busy={preparingItemId === item.id}
            data-player-route={item.destination}
            onClick={() => {
              if (
                selectedBangbooId &&
                chosenStars &&
                chosenStars >= 1 &&
                chosenStars <= 5
              )
                onPrimaryAction(item, {
                  bangbooId: selectedBangbooId,
                  stars: chosenStars as 1 | 2 | 3 | 4 | 5,
                });
              else onPrimaryAction(item);
            }}
          >
            {preparingItemId === item.id ? (
              <LoaderCircle
                className="f5v-box-team-busy-icon"
                size={17}
                aria-hidden="true"
              />
            ) : null}
            {preparingItemId === item.id
              ? item.kind === "saved"
                ? t("teams.preview.openingSaved")
                : t("teams.preview.buildingGear")
              : preparationError?.itemId === item.id
                ? item.kind === "saved"
                  ? t("teams.preview.retrySaved")
                  : t("teams.preview.retryGear")
                : localizedTeamPrimaryLabel(item.primaryLabel)}
          </button>
          {item.kind!=='saved'&&<ShareButton source={{kind:"team",team:item}} disabled={analysisStale} />}
        </nav>

        <TeamLoadoutPreviewMembers
          item={item}
          agentIds={orderedAgentIds}
          presentation={decisionPresentation}
        />

        <div data-motion-variant-content>
          <TeamBangbooSuggestions
            options={options}
            memberIds={item.agentIds}
            selectedBangbooId={selectedBangbooId}
            selectedBangbooLabel={
              selectedBangbooId === item.bangbooId
                ? item.bangbooLabel
                : undefined
            }
            selectedBangbooStars={selectedStars}
            selectedBangbooStarLabel={
              hasSchemeParameters && selectedBangbooId === item.bangbooId
                ? "方案"
                : "当前"
            }
            conditionsById={conditions}
            accountStarsById={bangbooStarsById}
            onSelect={
              item.kind === "saved"
                ? undefined
                : (bangbooId) => {
                    if (onSelectBangboo) onSelectBangboo(item.id, bangbooId);
                    else
                      setLocalBangboos((current) => ({
                        ...current,
                        [item.id]: bangbooId,
                      }));
                  }
            }
          />
          <TeamLoadoutDecisionSummary
            item={item}
            presentation={decisionPresentation}
            mainstayReplacement={
              variants.length > 1 &&
              variants.some(
                ({ teamRatingBand }) =>
                  teamRatingBand === "S+" || teamRatingBand === "S",
              )
            }
          />
          <TeamLoadoutPreviewEquipment item={item} agentIds={orderedAgentIds} />
          <TeamGuidePreference
            key={item.id}
            memberIds={item.agentIds}
            presentation={item.guidePreference}
          />
        </div>
      </div>
    </aside>
  );
});
