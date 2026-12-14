import { isSunbringerRobinTeam } from '../application/sunbringerRobinRelay'
import type { TeamLoadoutOverviewItem } from './teamLoadoutOverviewTypes'
import { getReviewedTeamOperationDirection } from './reviewedTeamOperationDirections'
import { currentVersionProjection } from '../gameDataPacks/currentVersionProjection'
import { playerConditionLines } from '../application/playerDecisionPresentation'
import { presentTeamDecision } from './teamLoadoutVisibleDecisionText'
import type { TeamDecisionPresentation } from './teamLoadoutVisibleDecisionText'
import {
  presentTeamRotationSummary,
  presentTeamStructuredRhythm,
  selectedTeamPlayId,
  type TeamRotationSummarySource,
} from './teamRotationSummaryPresentation'
import { useI18n } from '../i18n'
import { reviewedCurrentRotationEnglish } from './reviewedCurrentRotationEnglish'
import { reviewedInheritedRotationEnglish } from './reviewedInheritedRotationEnglish'
import { localizedTeamGuideText } from './reviewedTeamGuideEnglish'
import { localizedTeamDefaultReason } from './teamLoadoutI18n'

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

function operationClauses(text: string) {
  return text
    .split(/(?<=[；;。])/u)
    .map((clause) => clause.trim())
    .filter(Boolean)
}

function visibleConditions(conditions: readonly string[], actionKeys: readonly string[]) {
  const seen = new Set<string>()
  return conditions
    .filter((condition) => !/^\s*(?:较早版本[（(]|历史攻略参考)/u.test(condition))
    .flatMap(operationClauses)
    .filter((clause) => {
      const key = contentKey(clause)
      if (
        !key ||
        seen.has(key) ||
        isGenericPotentialCycleClause(clause) ||
        isSourceRatingClause(clause) ||
        isSourceMetadataOnlyClause(clause) ||
        actionKeys.some((action) => action.includes(key))
      )
        return false
      seen.add(key)
      return true
    })
}

type OperationStep = { label?: string; text: string }

function uniqueOperationSteps(steps: readonly OperationStep[]) {
  const seen = new Set<string>()
  return steps.flatMap(({ label, text }) => {
    const unique = operationClauses(text)
      .filter((clause) => {
        const key = contentKey(clause)
        if (!key || seen.has(key)) return false
        seen.add(key)
        return true
      })
      .join('')
    return unique ? [{ label, text: unique }] : []
  })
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
  mainstayReplacement?: boolean
}) {
  const { locale, t } = useI18n()
  const { reason, roles, conditions } = presentation ?? presentTeamDecision(item)
  const playId = selectedTeamPlayId(item)
  const rotation = presentTeamRotationSummary(item, rotationSummaries)
  const rotationText =
    locale === 'en' && rotation
      ? (reviewedCurrentRotationEnglish(rotation) ??
        reviewedInheritedRotationEnglish(rotation) ??
        rotation)
      : rotation
  const direction = getReviewedTeamOperationDirection(
    item.agentIds,
    playId,
    currentVersionProjection.gameVersion,
    locale,
  )

  // This community comparison used M0 signature builds. The reference axes below can use M1.
  const trialFlex =
    rotation?.primaryAgentId === 'agent-sunbringer' &&
    currentVersionProjection.gameVersion === '3.4' &&
    rotation.memberIds.includes('agent-robin') &&
    rotation.memberIds.some((id) => ['agent-roxy', 'agent-norma', 'agent-trigger'].includes(id))
  const luciaAlternative =
    isSunbringerRobinTeam(item.agentIds) && !item.agentIds.includes('agent-lucia')
  const stepOpening = t('teams.summary.stepOpening')
  const stepHandoff = t('teams.summary.stepHandoff')
  const stepBurst = t('teams.summary.stepBurst')
  const stepLoop = t('teams.summary.stepLoop')
  const suggestion =
    !rotation && !direction?.descriptions.length && playId
      ? presentTeamStructuredRhythm(item, playId)
      : null
  const summary = rotationText ?? suggestion
  const steps = uniqueOperationSteps(
    summary
      ? [
          {
            label: suggestion ? t('teams.summary.inferredOpening') : stepOpening,
            text: summary.opening,
          },
          { label: stepHandoff, text: summary.handoff ?? '' },
          { label: stepBurst, text: summary.burst },
          { label: stepLoop, text: summary.loop },
        ]
      : (direction?.descriptions ?? []).map((text) => ({ text })),
  )
  const sourceLinks = rotation
    ? [
        ...(rotation.reference?.sources ?? []),
        ...(rotation.deployment ? [rotation.deployment.source] : []),
      ]
    : (direction?.sources ?? [])
  const actionKeys = steps.map(({ text }) => contentKey(text))
  const conditionLines = playerConditionLines(
    visibleConditions(
      [...(rotationText?.condition ? [rotationText.condition] : []), ...conditions],
      actionKeys,
    ),
  )
  const isHighTier =
    item.teamRatingBand === 'S+' ||
    item.teamRatingBand === 'S' ||
    item.teamRatingBand === 'A+' ||
    item.teamRatingBand === 'A'
  const quickGuide = rotation && !isHighTier ? direction : null
  const allSteps = quickGuide
    ? uniqueOperationSteps([...steps, ...quickGuide.descriptions.map((text) => ({ text }))])
    : steps
  const allSourceLinks = quickGuide
    ? [
        ...sourceLinks,
        ...quickGuide.sources.filter(
          (source) => !sourceLinks.some((existing) => existing.url === source.url),
        ),
      ]
    : sourceLinks
  const distinctReason = roles
    .reduce((text, role) => text.replace(role.purpose, ''), reason)
    .replace(/[。；;，、\s]/gu, '')
  const stepGap = locale === 'en' ? ' ' : '\u3000'
  return (
    <section className="f5v-box-team-decision-summary" aria-label={t('teams.summary.aria')}>
      {distinctReason && reason !== localizedTeamDefaultReason() ? (
        <p className="f5v-box-team-decision-summary__reason">{reason}</p>
      ) : null}
      {allSteps.length || conditionLines.length || luciaAlternative ? (
        <section
          className="f5v-box-team-rotation-summary"
          aria-label={t('teams.summary.rotationHeading')}
        >
          <h3>{t('teams.summary.rotationHeading')}</h3>
          {conditionLines.length ? (
            <ul>
              {conditionLines.map(({ source, text }) => (
                <li key={source}>{text}</li>
              ))}
            </ul>
          ) : null}
          {allSteps.map(({ label, text }) => (
            <p key={text}>
              {label && (
                <strong>
                  {label}
                  {stepGap}
                </strong>
              )}
              {text}
            </p>
          ))}
          {trialFlex && (
            <p>
              <strong>
                {locale === 'en' ? 'Stage pick' : '关卡选人'}
                {stepGap}
              </strong>
              {locale === 'en'
                ? 'In the M0 signature tests for Shiyu Defense and Deadly Assault, Roxy led Norma and Trigger alongside Sunbringer and Robin. '
                : '挽昼和知更鸟搭档时，三人零影专武的式舆、危局实测中，洛克茜两场都领先诺姆和扳机。'}
              <a
                href="https://www.zzz-build.com/news/sunbringer-zzz-kit"
                target="_blank"
                rel="noreferrer"
              >
                {locale === 'en' ? 'Stage results' : '查看实测'}
              </a>
            </p>
          )}
          {luciaAlternative && (
            <p>
              <strong>
                {locale === 'en' ? 'Alternative' : '换人'}
                {stepGap}
              </strong>
              {locale === 'en'
                ? 'Need your Stun Agent elsewhere? With M2W1 Sunbringer and M0 Robin without her signature, try M1W1 Lucia. Start with Robin’s Ultimate, Quick Assist to Lucia for Ether Veil, then to Sunbringer.'
                : '另一队需要击破位时，2+1 挽昼、0+0 知更鸟可试搭 1+1 卢西娅。知更鸟开大，快支卢西娅铺帷幕，再快支挽昼。'}
            </p>
          )}
          {allSourceLinks.length ? (
            <p>
              {allSourceLinks.map(({ label, url }, index) => (
                <span key={url}>
                  {index > 0 ? ' · ' : ''}
                  <a href={url} target="_blank" rel="noreferrer">
                    {localizedTeamGuideText(label, locale)}
                  </a>
                </span>
              ))}
            </p>
          ) : null}
        </section>
      ) : null}
    </section>
  )
}
