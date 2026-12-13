import { VisualEntityImage } from '../components/VisualEntityImage'
import { playerFacingBangbooLabel } from '../application/playerFacingLabels'
import { ExplanationPopover } from '../components/ExplanationPopover'
import type { TeamLoadoutOverviewItem } from './teamLoadoutOverviewTypes'
import {
  formatBangbooCardDisplay,
  localizedBangbooDetails,
  reviewedBangbooTeamEvidenceDisplay,
} from './teamBangbooPresentation'
import { describeBangbooConditions } from '../decision/bangbooConditionPresentation'
import { playerFacingAgentLabel } from '../application/playerFacingLabels'
import {
  bangbooBaseSkillLevelForStars,
  bangbooReferenceLevel,
} from '../gameDataPacks/bangbooPlanningBaseline'
import { EffectDescription } from '../components/EffectDescription'
import { useI18n } from '../i18n'

type BangbooOption = NonNullable<TeamLoadoutOverviewItem['bangbooSuggestions']>[number]

export function TeamBangbooSuggestions({
  options,
  memberIds,
  selectedBangbooId,
  selectedBangbooLabel,
  selectedBangbooStars,
  selectedBangbooStarLabel = '当前',
  selectedOption,
  conditionsById,
  onSelect,
  accountStarsById,
}: {
  options: NonNullable<TeamLoadoutOverviewItem['bangbooSuggestions']>
  memberIds?: readonly string[]
  selectedBangbooId?: string | null
  selectedBangbooLabel?: string
  selectedBangbooStars?: 1 | 2 | 3 | 4 | 5
  selectedBangbooStarLabel?: '当前' | '方案'
  selectedOption?: BangbooOption | null
  onSelect?: (bangbooId: string) => void
  conditionsById?: ReadonlyMap<string, ReturnType<typeof describeBangbooConditions>>
  accountStarsById?: Readonly<Record<string, 1 | 2 | 3 | 4 | 5>>
}) {
  const { locale, t } = useI18n()
  const selectedFallback =
    selectedBangbooId && !options.some((option) => option.bangbooId === selectedBangbooId)
      ? (selectedOption ?? {
          bangbooId: selectedBangbooId,
          defaultStars: 0,
          recommendationReason: '',
        })
      : null
  const selectedDisplay =
    selectedOption ??
    options.find((option) => option.bangbooId === selectedBangbooId) ??
    selectedFallback
  const ordered =
    selectedDisplay && !options.some((option) => option.bangbooId === selectedDisplay.bangbooId)
      ? [selectedDisplay, ...options]
      : options.map((option) =>
          option.bangbooId === selectedDisplay?.bangbooId ? selectedDisplay : option,
        )
  const seen = new Set<string>()
  const visibleOptions: BangbooOption[] = []
  for (const option of ordered) {
    if (seen.has(option.bangbooId)) continue
    seen.add(option.bangbooId)
    visibleOptions.push(option)
    if (visibleOptions.length === 3) break
  }
  if (!visibleOptions.length) return null
  return (
    <section className="f5v-box-team-bangboo-options" aria-label={t('teams.bangboo.sectionAria')}>
      <div className="f5v-box-team-bangboo-header">
        <h3>{t('teams.bangboo.heading')}</h3>
      </div>
      <ul className="f5v-box-team-bangboo-list" aria-label={t('teams.bangboo.heading')}>
        {visibleOptions.map((option) => {
          const { bangbooId, defaultStars } = option
          const name =
            locale === 'en'
              ? playerFacingBangbooLabel(bangbooId)
              : bangbooId === selectedBangbooId && selectedBangbooLabel
                ? selectedBangbooLabel
                : playerFacingBangbooLabel(bangbooId)
          const isSelected = bangbooId === selectedBangbooId
          const actualStars =
            isSelected && selectedBangbooStarLabel === '方案'
              ? selectedBangbooStars
              : (accountStarsById?.[bangbooId] ?? (isSelected ? selectedBangbooStars : undefined))
          const explanationStars = actualStars || defaultStars
          const baseSkillLevel = bangbooBaseSkillLevelForStars(explanationStars)
          const rawDetails =
            memberIds && baseSkillLevel !== null
              ? (conditionsById?.get(bangbooId) ??
                describeBangbooConditions({ memberIds, bangbooId, stars: explanationStars }))
              : null
          const details = rawDetails && localizedBangbooDetails(rawDetails, locale)
          const effectiveActivationStatus = rawDetails?.activationStatus ?? option.activationStatus
          const display = formatBangbooCardDisplay(
            {
              ...option,
              activationStatus: effectiveActivationStatus,
              recommendationReason: rawDetails?.purposeSummary ?? option.recommendationReason,
            },
            locale,
            memberIds,
          )
          const basis = option.recommendationReason?.split('；', 1)[0] ?? ''
          const fallbackBasis = /^(资料推荐(?:、同队实战)?|同队实战|同队记录)$/.test(basis)
            ? basis
            : undefined
          const { evidenceBadge: evidence, lines: comparison } = reviewedBangbooTeamEvidenceDisplay(
            {
              memberIds,
              bangbooId,
              stars: explanationStars,
              activationStatus: effectiveActivationStatus,
              primaryPurpose: option.primaryPurpose,
              fallbackBasis,
            },
            locale,
          )
          const matchingMembers = [
            ...new Set(
              details?.requirements.flatMap((requirement) => requirement.matchingMemberIds) ?? [],
            ),
          ]
          const starText = actualStars
            ? isSelected && selectedBangbooStarLabel === '方案'
              ? t('teams.bangboo.starPlan', { stars: actualStars })
              : t('teams.bangboo.starCurrent', { stars: actualStars })
            : defaultStars
              ? t('teams.bangboo.starRecommended', { stars: defaultStars })
              : null
          return (
            <li
              key={bangbooId}
              data-team-bangboo-id={bangbooId}
              className={isSelected ? 'is-selected' : undefined}
              aria-label={isSelected ? t('teams.bangboo.selectedAria', { name }) : undefined}
              title={display.fullReason || undefined}
              data-current-selection={isSelected ? 'true' : undefined}
            >
              {onSelect ? (
                <button
                  className="f5v-box-team-bangboo-select"
                  type="button"
                  aria-label={t('teams.bangboo.selectAria', { name })}
                  aria-pressed={isSelected}
                  data-bangboo-id={bangbooId}
                  onClick={() => onSelect(bangbooId)}
                />
              ) : null}
              <div className="f5v-box-team-bangboo-portrait">
                <VisualEntityImage
                  entityType="bangboo"
                  entityId={bangbooId}
                  name={name}
                  slotId="bangboo.team-icon"
                  consumer="box.team-overview"
                />
                {starText ? (
                  <span
                    className={`f5v-box-team-mindscape-badge ${
                      actualStars ? 'is-recorded' : 'is-reference_only'
                    }`}
                    aria-label={starText}
                    title={starText}
                  >
                    {actualStars ?? defaultStars}
                  </span>
                ) : null}
              </div>
              <div className="f5v-box-team-bangboo-title">
                <span className="f5v-box-team-bangboo-identity">
                  <span>{name}</span>
                </span>
                {display.statusBadge ? (
                  <span
                    className={`f5v-box-team-bangboo-status f5v-box-team-bangboo-status--${
                      display.statusBadge === '未激活' ? 'inactive' : 'unknown'
                    }`}
                  >
                    {locale === 'en' && display.statusBadge === '未激活'
                      ? 'Inactive'
                      : locale === 'en'
                        ? 'Unverified'
                        : display.statusBadge}
                  </span>
                ) : null}
              </div>
              {option.primaryPurpose ? (
                <small className="f5v-box-team-bangboo-purpose">{display.shortPurpose}</small>
              ) : null}
              {display.fullReason || details?.sourceUrl ? (
                <ExplanationPopover
                  label={t('teams.bangboo.fitInfoLabel')}
                  title={t('teams.bangboo.fitInfoTitle', { name })}
                  className="f5v-box-team-bangboo-explanation"
                  variant="button"
                >
                  <p>{t('teams.bangboo.basisLine', { evidence })}</p>
                  {comparison.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                  {baseSkillLevel !== null ? (
                    <p>
                      {t('teams.bangboo.benchmarkLine', {
                        level: bangbooReferenceLevel,
                        stars: explanationStars,
                        skillLevel: baseSkillLevel,
                      })}
                    </p>
                  ) : null}
                  {display.fullReason ? (
                    <p>
                      <EffectDescription text={display.fullReason} />
                    </p>
                  ) : null}
                  {details?.sourceUrl ? (
                    <>
                      {locale === 'en' ? (
                        <p>
                          {actualStars
                            ? isSelected && selectedBangbooStarLabel === '方案'
                              ? 'Plan'
                              : 'Owned'
                            : 'Recommended'}{' '}
                          {explanationStars}★. {details.requirementSummary}{' '}
                          {details.progressSummary}
                        </p>
                      ) : (
                        <p>
                          额外能力条件（按
                          {actualStars ? (isSelected ? selectedBangbooStarLabel : '当前') : '推荐'}
                          {explanationStars}星核对）：{details.requirementSummary}。
                          {details.activationStatus === 'unknown' ? '' : details.progressSummary}
                        </p>
                      )}
                      {matchingMembers.length ? (
                        <p>
                          {t('teams.bangboo.matchingMembers', {
                            members: matchingMembers
                              .map(playerFacingAgentLabel)
                              .join(locale === 'en' ? ', ' : '、'),
                          })}
                        </p>
                      ) : null}
                      {details.additionalAbility ? (
                        <p>
                          {locale === 'en' ? 'Additional Ability' : '额外能力'} ·{' '}
                          {details.additionalAbility.name}
                          {locale === 'en' ? '. ' : '：'}
                          <EffectDescription text={details.additionalAbility.description} />
                          {details.additionalAbility.description !==
                            details.additionalAbility.effectDescription &&
                          details.sourceVersion === '3.4'
                            ? ` ${details.additionalAbility.effectDescription}${locale === 'en' ? '' : '。'}`
                            : null}
                        </p>
                      ) : null}
                      {details.baseSkills.map((skill) => (
                        <p key={skill.kind}>
                          {skill.label} · {skill.name}
                          {locale === 'en' ? '. ' : '：'}
                          <EffectDescription text={skill.description} />
                        </p>
                      ))}
                    </>
                  ) : null}
                </ExplanationPopover>
              ) : null}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
