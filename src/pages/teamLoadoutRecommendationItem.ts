import type { AccountDecisionSnapshot } from '../application/calculationQueryContract'
import type { TeamLoadoutCapturedFit } from './teamLoadoutOverviewTypes'
import { getAgentName } from '../application/publicRosterNames'
import { playerFacingBangbooLabel } from '../application/playerFacingLabels'
import { defaultSchemeBangbooId, teamRecommendationFamilyKey } from './teamLoadoutDecisionViewModel'
import { visibleDecisionText } from './teamLoadoutVisibleDecisionText'
import { resolveCurrent31TeamFamily } from '../decision/current31TeamCoreAggregation'
import { resolveTeamPresentationFamily } from './teamSourceFamilyProjection'
import type { TeamEngineCandidate } from '../teamEngine/contracts'
import type { TeamLoadoutOverviewItem } from './teamLoadoutOverviewTypes'
import { reviewedTeamCombatEvidence } from '../decision/reviewedTeamCombatEvidence'
import { teamOverviewBangbooSuggestions } from './teamOverviewBangbooSuggestions'
import { isReviewedFallbackTeam } from '../decision/reviewedTeamRecommendationDisposition'
import { boxGuidePreferenceFacts } from '../decision/boxGuidePreferenceFacts'
import { resolveReviewedTeamOutputModule } from '../gameDataPacks/reviewedTeamOutputModuleEvidence'
import { lookupCurrentGenericTeamRankingForPlay } from '../decision/teamGenericRanking'
import { resolveTeamMechanismDirection } from '../decision/boxDirectEvaluation'

/** Returning from a fit shows the actual scheme choice without changing its source rating. */
export function targetFitBangbooPresentation(
  fit: TeamLoadoutCapturedFit,
  variant: TeamLoadoutOverviewItem,
): Partial<TeamLoadoutOverviewItem> {
  const bangbooId = fit.effectiveEquipmentParameters?.bangbooId
  if (!bangbooId) return { deploymentOrder: fit.targetExecution.deploymentOrder }
  const selectedStars = fit.effectiveEquipmentParameters?.bangbooStars
  const bangbooStars =
    typeof selectedStars === 'number' &&
    Number.isInteger(selectedStars) &&
    selectedStars >= 1 &&
    selectedStars <= 5
      ? (selectedStars as 1 | 2 | 3 | 4 | 5)
      : undefined
  const bangbooSuggestions = teamOverviewBangbooSuggestions(
    variant.agentIds,
    bangbooId,
    bangbooStars,
  )
  return {
    bangbooId,
    bangbooStars,
    deploymentOrder: fit.targetExecution.deploymentOrder,
    bangbooLabel: playerFacingBangbooLabel(bangbooId),
    bangbooReason: null,
    bangbooSuggestions,
    bangbooAlternativeIds: bangbooSuggestions
      .filter((option) => option.bangbooId !== bangbooId)
      .map((option) => option.bangbooId),
    bangbooAuthority: bangbooId === variant.bangbooId ? variant.bangbooAuthority : 'unknown',
    combatEvidence: reviewedTeamCombatEvidence(variant.agentIds, bangbooId),
  }
}

type AuthorityRecommendation = Extract<
  AccountDecisionSnapshot['decisionAuthority'],
  { status: 'ready' }
>['recommendations'][number]

/** Attach current offline ranking to a saved or projected exact trio. */
export function withCurrentTeamSystemRanking<
  T extends Pick<TeamLoadoutOverviewItem, 'agentIds' | 'playDirection'>,
>(item: T) {
  const ranking = lookupCurrentGenericTeamRankingForPlay(item.agentIds, item.playDirection)
  return {
    ...item,
    teamSystemRanking: ranking,
    teamRatingBand: ranking?.genericOrder?.band ?? null,
    confidence: ranking?.genericOrder?.confidence ?? null,
  }
}

export function unselectedBangbooReason(
  selection: TeamEngineCandidate['bangbooSelection'] | undefined,
) {
  if (!selection) return '本队还没选邦布，进入配装后查看可选搭配。'
  switch (selection.status) {
    case 'no_activation_match':
      return '暂时没找到满足本队加成条件的邦布，可以调整队员后再试。'
    case 'activation_unknown':
      return '邦布加成条件的资料不全，暂时无法判断哪些适合本队。'
    case 'not_evaluated':
      return visibleDecisionText(selection.reason)
    case 'no_authoritative_recommendation':
      return selection.bangbooIds.length
        ? '有能触发额外加成的邦布，进入配装后选择要使用的那只。'
        : '暂时无法确定合适的邦布，还需要核对成员与装备。'
    case 'compatible_fallback':
      return `可用邦布：${playerFacingBangbooLabel(selection.bangbooId)}；进入配装后查看额外能力条件。`
    case 'selected':
      return '本队还没选邦布，进入配装后选择。'
  }
}

export function authorityOnlyPresentationMetadata(
  authority: AuthorityRecommendation,
): TeamEngineCandidate {
  // The Authority owns this exact identity. This deliberately contains only
  // display/execution metadata; it never redefines or filters the Authority set.
  return {
    candidateId: authority.candidateId,
    kernelId: null,
    familyId: resolveCurrent31TeamFamily(authority.memberIds).familyId,
    label: authority.memberIds.map(getAgentName).join(' · '),
    memberIds: [authority.memberIds[0], authority.memberIds[1], authority.memberIds[2]],
    bangbooId: authority.bangbooId,
    bangbooSelection: authority.bangbooId
      ? { status: 'selected', bangbooId: authority.bangbooId }
      : authority.bangbooAlternativeIds?.length
        ? { status: 'no_authoritative_recommendation', bangbooIds: authority.bangbooAlternativeIds }
        : { status: 'not_evaluated', reason: '这套队伍还没有确定邦布。' },
    scenarioTags: [],
    classification: 'transitional',
    strengthTier: null,
    metaBand: null,
    score: 0,
    preferredAgentCount: 0,
    claim: authority.bangbooId ? '为这支队伍搭配装备。' : '选择邦布，再搭配装备。',
    failures: [],
    trace: [],
    sourceIds: [],
  }
}

export function recommendationItem(
  decision: AccountDecisionSnapshot,
  recommendation: AccountDecisionSnapshot['teamEngine']['recommendations'][number],
  authority:
    | Extract<
        AccountDecisionSnapshot['decisionAuthority'],
        { status: 'ready' }
      >['recommendations'][number]
    | null,
  index: number,
  authorityCount: number,
): TeamLoadoutOverviewItem {
  const favoriteAgentIds = recommendation.memberIds.filter((agentId) =>
    decision.portfolioInput.preferredAgentIds.includes(agentId),
  )
  const sourceSchemeBangbooId = authority
    ? authority.bangbooId
    : defaultSchemeBangbooId(recommendation)
  const selection = recommendation.bangbooSelection
  const sourceSchemeBangbooStars =
    sourceSchemeBangbooId &&
    selection &&
    (selection.status === 'selected' || selection.status === 'compatible_fallback') &&
    selection.bangbooId === sourceSchemeBangbooId
      ? selection.bangbooStar
      : undefined
  // The fit route uses the same exact-trio shortlist when no source default was
  // bound. Fill the initial card from it without changing the candidate identity.
  const bangbooOptions =
    authority?.authorComparisonMembership &&
    !authority.authorComparisonMembership.independentDefaultAdmission
      ? []
      : teamOverviewBangbooSuggestions(
          recommendation.memberIds,
          sourceSchemeBangbooId,
          sourceSchemeBangbooStars,
          { pinSelected: false },
        )
  const defaultOptions = sourceSchemeBangbooId ? [] : bangbooOptions
  const automaticBangbooId = defaultOptions[0]?.bangbooId ?? null
  const schemeBangbooId = sourceSchemeBangbooId ?? automaticBangbooId
  const detailCandidateId =
    authority &&
    !authority.bangbooId &&
    (recommendation.bangbooSelection?.status === 'selected' ||
      recommendation.bangbooSelection?.status === 'no_authoritative_recommendation' ||
      recommendation.bangbooSelection?.status === 'compatible_fallback') &&
    decision.teamEngine.recommendations.some(
      (candidate) => candidate.candidateId === recommendation.candidateId,
    )
      ? recommendation.candidateId
      : (authority?.candidateId ?? recommendation.candidateId)
  const hardPreference = decision.portfolioInput.preference
  const memberKey = [...recommendation.memberIds].sort().join('|')
  const preferredOverMemberKeys = boxGuidePreferenceFacts.preferredPairs
    .filter(([preferred]) => preferred === memberKey)
    .map(([, alternative]) => alternative)
  const hardPreferenceSatisfied =
    hardPreference.fixedAgentIds.every((agentId) => recommendation.memberIds.includes(agentId)) &&
    hardPreference.fixedBangbooIds.every((bangbooId) => schemeBangbooId === bangbooId) &&
    (hardPreference.templateIds.length === 0 ||
      hardPreference.templateIds.includes(recommendation.candidateId))
  // Global account allocation is not a warehouse fit for this selected trio.
  // Only projectTargetTeamFitsIntoOverviewModel may add a concrete fit state.
  const gaps = [
    ...recommendation.failures.map((failure) => visibleDecisionText(failure.detail)),
    ...(!hardPreferenceSatisfied ? ['这支队伍不满足你设置的固定条件，请调整固定成员或邦布。'] : []),
  ]
  const playDirection =
    authority?.playDirection ??
    resolveTeamMechanismDirection(recommendation.memberIds).playability ??
    null
  const teamSystemRanking =
    authority &&
    authority.playDirection === playDirection &&
    [...authority.memberIds].sort().join('|') === memberKey &&
    authority.teamSystemRanking
      ? authority.teamSystemRanking
      : lookupCurrentGenericTeamRankingForPlay(recommendation.memberIds, playDirection)
  const generic = teamSystemRanking?.genericOrder
  const hasCurrentReference =
    teamSystemRanking?.status === 'ranked' &&
    generic?.status === 'recommended' &&
    !!generic.band &&
    !!generic.confidence &&
    generic.band === authority?.teamRating.ratingBand &&
    generic.confidence === authority?.teamRating.confidence
  return {
    id: `decision:${authority?.candidateId ?? recommendation.candidateId}`,
    candidateId: authority?.candidateId ?? recommendation.candidateId,
    detailCandidateId,
    kind: 'direction',
    // Family identity is source-backed. Availability remains a variant property,
    // so a build direction cannot become a second visual family merely because it
    // has not closed the same physical-equipment gate yet.
    familyKey: teamRecommendationFamilyKey(recommendation),
    title: recommendation.label,
    agentIds: [...recommendation.memberIds],
    formedTeamReference: authority?.formedTeamReference,
    coreAgentIds: [...resolveTeamPresentationFamily(recommendation.memberIds).coreAgentIds],
    mechanism: visibleDecisionText(
      recommendation.trace.find((step) => step.stage === 'pair_synergy')?.detail ??
        recommendation.claim,
    ),
    outputModule: resolveReviewedTeamOutputModule(recommendation.memberIds) ?? null,
    bangbooId: schemeBangbooId,
    ...(schemeBangbooId === sourceSchemeBangbooId && sourceSchemeBangbooStars
      ? { bangbooStars: sourceSchemeBangbooStars }
      : {}),
    bangbooAlternativeIds: bangbooOptions
      .filter((option) => option.bangbooId !== schemeBangbooId)
      .map((option) => option.bangbooId),
    bangbooSuggestions: bangbooOptions,
    bangbooLabel: schemeBangbooId ? playerFacingBangbooLabel(schemeBangbooId) : '邦布待确认',
    bangbooReason: schemeBangbooId
      ? null
      : unselectedBangbooReason(recommendation.bangbooSelection),
    stateLabel: '待配装',
    reason: '成员已齐，可开始配装。',
    why: visibleDecisionText(recommendation.claim),
    readiness: '待配装',
    gaps: [...new Set(gaps)],
    advice: !hardPreferenceSatisfied
      ? '先调整当前固定条件，再生成本队配装。'
      : !schemeBangbooId
        ? '选择邦布并生成本队配装。'
        : '为本队搭配装备。',
    boundary: visibleDecisionText(decision.claims.teamEngine.forbids.join('；')),
    primaryLabel: '搭配装备',
    destination: `/loadouts/team/${encodeURIComponent(detailCandidateId)}`,
    // Account Decision is the player-facing order. Benchmark output remains supporting evidence
    // and must never become a hidden tie-break in the BOX projection.
    recommendationRank: authority ? authorityCount - index : -index,
    preferredOverMemberKeys,
    executionStatus: null,
    primaryActions: [],
    impacts: [],
    bangbooAuthority: automaticBangbooId
      ? 'compatible'
      : recommendation.bangbooSelection?.status === 'selected'
        ? 'authoritative'
        : recommendation.bangbooSelection?.status === 'compatible_fallback'
          ? 'compatible'
          : 'unknown',
    favoriteMatchCount: favoriteAgentIds.length,
    favoriteLabel: favoriteAgentIds.length
      ? `包含收藏：${favoriteAgentIds.map(getAgentName).join('、')}`
      : null,
    favoriteReason: favoriteAgentIds.length
      ? '收藏不改变队伍评级，也不要求每队都包含收藏角色。'
      : null,
    planningDps: authority?.benchmarkOutput ?? null,
    planningDpsStatus: authority?.benchmarkOutput === null || !authority ? 'unsupported' : 'ready',
    cultivationPriority: authority?.cultivationPriority.tier ?? null,
    teamRatingBand:
      teamSystemRanking?.graduatedScore?.band ??
      (hasCurrentReference ? (authority?.teamRating.ratingBand ?? null) : null),
    confidence: teamSystemRanking?.graduatedScore
      ? (teamSystemRanking.genericOrder?.confidence ?? null)
      : hasCurrentReference
        ? (authority?.teamRating.confidence ?? null)
        : null,
    teamSystemRanking,
    ratingAnalysis: authority?.metaCalibration?.analysis ?? null,
    recommendationScore: authority?.metaCalibration?.recommendationScore ?? null,
    inferredStrength:
      !teamSystemRanking?.graduatedScore &&
      authority?.metaCalibration?.authority === 'model_inference',
    inferredPrimaryOutputAgentId:
      authority?.metaCalibration?.inference?.primaryOutputAgentId ?? null,
    mechanicValidity: authority?.mechanicValidity ?? null,
    combatEvidence: authority?.combatEvidence ?? null,
    versionPosition: authority?.metaCalibration?.versionPosition ?? null,
    referencePerformanceStatus: authority?.referencePerformance?.status ?? null,
    calibrationStatus: authority?.metaCalibration?.status ?? null,
    outputPotentialBand: authority?.outputPotential?.band ?? null,
    teamStrengthOrder: authority?.teamStrengthOrder ?? null,
    cultivationPriorityOrder: authority?.cultivationPriorityOrder ?? null,
    authorityReasons: authority?.cultivationPriority.reasons ?? [],
    authorityTradeoffs: authority?.cultivationPriority.tradeoffs ?? [],
    // Sourced play describes a conditional direction independently of rating readiness.
    playDirection,
    authorityNextAction: authority?.cultivationPriority.nextAction ?? null,
    sourceConfirmed:
      (!authority?.authorComparisonMembership ||
        authority.authorComparisonMembership.independentDefaultAdmission === true) &&
      !authority?.hasPreparedBenchmark32 &&
      authority?.mainstreamRecognition?.status === 'confirmed',
    ...(authority ? { defaultEligible: authority.defaultEligible } : {}),
    ...(authority?.hasPreparedBenchmark32 ? { hasPreparedBenchmark32: true } : {}),
    ...(authority?.authorComparisonMembership
      ? { authorComparisonMembership: authority.authorComparisonMembership }
      : {}),
    fallbackOnly: isReviewedFallbackTeam(recommendation.memberIds),
    sourceConditions:
      (authority?.authorComparisonMembership?.independentDefaultAdmission
        ? undefined
        : authority?.authorComparisonMembership?.conditions) ??
      authority?.mainstreamRecognition?.conditions ??
      [],
    sourceBangbooOptionIds: authority?.mainstreamRecognition?.sourceBangbooOptionIds ?? [],
    // Historical guide membership does not invalidate a separately reviewed current reference.
    historicalReferenceOnly:
      !teamSystemRanking?.graduatedScore &&
      !hasCurrentReference &&
      (authority?.mainstreamRecognition?.historicalReferenceOnly ?? false),
  }
}
