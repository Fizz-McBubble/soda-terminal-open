import type { TeamLoadoutOverviewItem } from './teamLoadoutOverviewTypes'
import { getReviewedTeamOperationDirection } from './reviewedTeamOperationDirections'
import { getSunbringerReplacementComparison } from './reviewedTeamReplacementComparison'
import { playerFacingAgentLabel } from '../application/playerFacingLabels'
import { currentVersionProjection } from '../gameDataPacks/currentVersionProjection'
import { playerConditionLines } from '../application/playerDecisionPresentation'
import { presentTeamDecision } from './teamLoadoutVisibleDecisionText'
import type { TeamDecisionPresentation } from './teamLoadoutVisibleDecisionText'
import { DecisionConditions } from '../components/DecisionConditions'
import {
  presentTeamRotationSummary,
  selectedTeamPlayId,
  type TeamRotationSummarySource,
} from './teamRotationSummaryPresentation'

function isGenericPotentialCycleClause(clause: string) {
  const compact = clause.replace(/\s+/gu, '')
  return /^(?:已注明的?)?潜能(?:影像)?(?:与|和)循环条件(?:均)?需满足[。；;]?$/u.test(compact)
}

function isSourceRatingClause(clause: string) {
  const compact = clause.replace(/\s+/gu, '')
  return (
    (/对应本工具/u.test(compact) && /档/u.test(compact)) ||
    (/^(?:参考评级|来源评级)/u.test(compact) && /(?:更多|独立).*对照/u.test(compact))
  )
}

function isSourceMetadataOnlyClause(clause: string) {
  const compact = clause.replace(/\s+/gu, '')
  return (
    /^(?:较早|旧|历史|当前)?版本[（(]\d+(?:\.\d+)*[）)](?:[｜|](?:队|队伍|版本|来源)?)?[。；;]?$/u.test(
      compact,
    ) || /^(?:来源|出处|版本)[：:｜|][^。；;，,]{0,24}[。；;]?$/u.test(compact)
  )
}

function contentKey(text: string) {
  return text.replace(/[\s。；;，、,.：:！!?？]+/gu, '')
}

function visibleConditions(conditions: readonly string[], actionKeys: readonly string[]) {
  return [
    ...new Set(
      conditions
        .filter((condition) => !/^\s*(?:较早版本[（(]|历史攻略参考)/u.test(condition))
        .map((condition) =>
          condition
            .split(/(?<=[；;。])/u)
            .filter((clause) => {
              const key = contentKey(clause)
              return (
                key &&
                !isGenericPotentialCycleClause(clause) &&
                !isSourceRatingClause(clause) &&
                !isSourceMetadataOnlyClause(clause) &&
                !actionKeys.some((action) => action.includes(key))
              )
            })
            .join('')
            .replace(/^[；;，,\s]+/u, '')
            .trim(),
        )
        .filter(Boolean),
    ),
  ]
}

/** Read the selected presentation only; this surface does not assign eligibility or rank. */
export function TeamLoadoutDecisionSummary({
  item,
  presentation,
  rotationSummaries,
}: {
  item: TeamLoadoutOverviewItem
  presentation?: TeamDecisionPresentation
  rotationSummaries?: TeamRotationSummarySource
}) {
  const { reason, roles, conditions } = presentation ?? presentTeamDecision(item)
  const rotation = presentTeamRotationSummary(item, rotationSummaries)
  const direction = rotation
    ? null
    : getReviewedTeamOperationDirection(
        item.agentIds,
        selectedTeamPlayId(item),
        currentVersionProjection.gameVersion,
      )
  const steps = rotation
    ? [
        { label: '开场', text: rotation.opening },
        { label: '交接', text: rotation.handoff },
        { label: '循环', text: rotation.loop },
        { label: '爆发', text: rotation.burst },
      ].filter((step) => step.text?.trim())
    : []
  const sourceLinks = rotation?.reference?.sources ?? direction?.sources ?? []
  const hasOperation = Boolean(rotation || direction)
  const actionKeys = (
    rotation ? steps.map(({ text }) => text ?? '') : (direction?.descriptions ?? [])
  ).map(contentKey)
  const conditionLines = visibleConditions(
    [...(rotation?.condition ? [rotation.condition] : []), ...conditions],
    actionKeys,
  )
  const operationConditions = hasOperation ? playerConditionLines(conditionLines) : []
  const operationLabel = sourceLinks.length && !rotation?.evidence ? '攻略参考' : '输出手法'
  const sectionLabel = operationConditions.length ? `使用条件与${operationLabel}` : operationLabel
  const replacement = getSunbringerReplacementComparison(
    item.agentIds,
    currentVersionProjection.gameVersion,
  )
  const distinctReason = roles
    .reduce((text, role) => text.replace(role.purpose, ''), reason)
    .replace(/[。；;，、\s]/gu, '')
  return (
    <section className="f5v-box-team-decision-summary" aria-label="所选搭配建议与条件">
      {distinctReason && reason !== '先查看这队的配装与使用条件。' ? (
        <p className="f5v-box-team-decision-summary__reason">{reason}</p>
      ) : null}
      {hasOperation ? (
        <section className="f5v-box-team-rotation-summary" aria-label={sectionLabel}>
          <h3>{sectionLabel}</h3>
          {operationConditions.length ? (
            <ul>
              {operationConditions.map(({ source, text }) => (
                <li key={source}>{text}</li>
              ))}
            </ul>
          ) : null}
          {steps.map(({ label, text }) => (
            <p key={label}>
              <strong>{label}：</strong>
              {text}
            </p>
          ))}
          {direction?.descriptions.map((text) => (
            <p key={text}>{text}</p>
          ))}
          {sourceLinks.length ? (
            <p>
              {sourceLinks.map(({ label, url }, index) => (
                <span key={url}>
                  {index > 0 ? ' · ' : ''}
                  <a href={url} target="_blank" rel="noreferrer">
                    {label}
                  </a>
                </span>
              ))}
            </p>
          ) : null}
        </section>
      ) : (
        <DecisionConditions conditions={conditionLines} />
      )}
      {replacement && (
        <div className="f5v-box-team-rotation-summary">
          <h3>挽昼 · 击破位实战对照</h3>
          <p>
            {replacement.community.scenario}，{replacement.community.characterBuild}配知更鸟。以
            {playerFacingAgentLabel(replacement.community.baselineAgentId)}队的通关分为 100%，
            {replacement.community.clearScoreRatios
              .filter(({ agentId }) => agentId !== replacement.community.baselineAgentId)
              .map(({ agentId, percent }) => `${playerFacingAgentLabel(agentId)} ${percent}%`)
              .join('、')}
            。
          </p>
          <p>{replacement.community.advice}</p>
          <p>
            Soda 同投入的 {replacement.fixedAxis.durationSeconds} 秒固定模拟中，防御
            {replacement.fixedAxis.fields.map(({ defense }) => defense).join('／')}，抗性
            {replacement.fixedAxis.resistPercent}%。扳机队 {replacement.fixedAxis.triggerStuns}{' '}
            次失衡，洛克茜队 {replacement.fixedAxis.roxyStuns} 次。空邦布位时扳机队整队伤害高
            {replacement.fixedAxis.fields
              .map(({ noBangbooPercent }) => `${noBangbooPercent}%`)
              .join('／')}
            。都带 1 星梦游布时分别高
            {replacement.fixedAxis.fields
              .map(({ sleepwalkerRankOnePercent }) => `${sleepwalkerRankOnePercent}%`)
              .join('／')}
            。
          </p>
          <p>
            <a href={replacement.community.source.url} target="_blank" rel="noreferrer">
              {replacement.community.source.label}
            </a>
            {' · '}
            <a href={replacement.community.encounterSource.url} target="_blank" rel="noreferrer">
              {replacement.community.encounterSource.label}
            </a>
          </p>
        </div>
      )}
    </section>
  )
}
