import { firstTrainingGroup } from '../../application/buildReadiness'
import { suggestedTrainingLevel } from '../../application/developmentTrainingReference'
import { trainingSkillRank } from './trainingOrder'
import { useBuildGoal } from '../../components/useBuildGoal'
import { ShareButton } from '../../components/share/ShareButton'
import { useId } from 'react'
import { ArrowLeftRight, CircleDot, Footprints, Link2, Sword, Zap } from 'lucide-react'
import type { AgentDevelopmentGoldenProps, GoldenWorkbenchData } from './types'
import { selectDevelopmentSkillTargets } from '../../application/developmentSkillTargetSelection'
import { SkillRecommendationTargets } from './SkillRecommendationTargets'
import { WorkbenchEnginePlan } from './WorkbenchEnginePlan'
import { WorkbenchPanelSnapshot } from './WorkbenchPanelSnapshot'
import { workbenchSkillSlots } from './workbenchSkillSlots'
import { VisualEntityImage } from '../../components/VisualEntityImage'
import { getVisualAsset } from '../../assets/visualAssets'
import { useI18n } from '../../i18n'
import './WorkbenchCurrentOverview.css'

const skillFallbackIcons = {
  basic: Sword,
  dodge: Footprints,
  assist: ArrowLeftRight,
  special: Zap,
  chain: Link2,
  core: CircleDot,
}

export function WorkbenchCurrentOverview({
  subject,
  onEditCurrent,
  currentUpdate,
  comparisonConditions,
  conditionalTarget,
}: {
  subject: GoldenWorkbenchData
  onEditCurrent?: () => void
  currentUpdate?: AgentDevelopmentGoldenProps['currentUpdate']
  comparisonConditions?: AgentDevelopmentGoldenProps['workbenchComparisonConditions']
  conditionalTarget?: {
    title: string
    target: string
    note?: string
    ownEngine?: { entityId: string; name: string }
  }
}) {
  const { locale, t } = useI18n()
  const ready = useBuildGoal(subject.agentId)
  const skillInkFilterId = useId()
  const skillLabel = (key: keyof typeof skillFallbackIcons, fallback: string) =>
    locale === 'zh-CN'
      ? fallback
      : {
          basic: t('assets.editor.skillBasic'),
          dodge: t('assets.editor.skillDodge'),
          assist: t('assets.editor.skillAssist'),
          special: t('assets.editor.skillSpecial'),
          chain: t('assets.editor.skillChain'),
          core: t('assets.editor.skillCore'),
        }[key]
  const skillTargetPresentation = selectDevelopmentSkillTargets({
    potential: subject.potential,
    mindscape: subject.mindscape,
    skills: subject.graduation.skills,
    potentialReference: subject.graduation.potentialSkillReference,
    priorityGroups: subject.graduation.skillPriorityGroups,
  })
  const chosen =
    ready && !conditionalTarget
      ? [
          ...firstTrainingGroup(
            skillTargetPresentation.skills,
            skillTargetPresentation.priorityGroups,
          ),
        ]
      : skillTargetPresentation.skills
  const progress = chosen.map((skill) => {
    const slot = workbenchSkillSlots.find((s) => s.key === skill.key || s.label === skill.label)
    const current = subject.skills.find((item) => item.short === slot?.short)?.value
    const target = suggestedTrainingLevel(skill, subject.mindscape)
    const rank = trainingSkillRank(skill, skillTargetPresentation.priorityGroups)
    return {
      name: slot ? skillLabel(slot.key, slot.label) : skill.label,
      rank,
      gap:
        current != null && Number.isInteger(current) && current > 0 && target != null && target > 0
          ? Math.max(0, target - current)
          : null,
    }
  })
  const next = progress.filter((s) => s.gap).sort((a, b) => a.rank - b.rank)[0]
  const pending = progress.filter((s) => s.gap == null).length
  const met = progress.filter((s) => s.gap === 0).length
  const en = locale === 'en'
  const training = progress.length
    ? [
        (ready && !conditionalTarget
          ? en
            ? 'Priority skills '
            : '优先技能 '
          : en
            ? 'Skills '
            : '技能 ') +
          met +
          '/' +
          progress.length,
        next
          ? en
            ? next.name + ' needs ' + next.gap + ' more'
            : next.name + '还差 ' + next.gap + ' 级'
          : null,
        pending ? (en ? pending + ' to check' : pending + ' 项待确认') : null,
      ].filter(Boolean)
    : null
  return (
    <section className="current-overview" aria-label={t('dev.current.sectionAria')}>
      <section className="current-overview__state" aria-labelledby="current-title">
        <header>
          <div>
            <h2 id="current-title">{t('dev.current.heading')}</h2>
          </div>
          <div className="current-state-actions">
            <ShareButton
              source={{ kind: 'agent', agent: subject }}
              disabled={subject.currentPanel.refreshState === 'updating'}
            />
            <span className="account-fact current-level-fact">
              <b>
                {t('dev.current.levelMindscape', {
                  level: subject.level,
                  mindscape: subject.mindscape,
                })}
                {subject.supportsPotential &&
                  (subject.potential == null
                    ? t('dev.current.potentialUnknown')
                    : t('dev.current.potentialValue', { value: subject.potential }))}
              </b>
            </span>

            <button
              type="button"
              className="edit-current"
              onClick={onEditCurrent}
              disabled={!onEditCurrent}
            >
              {t('dev.current.editButton')}
            </button>
          </div>
        </header>
        <div className="current-status-details">
          <div className="skill-comparison" aria-label={t('dev.current.skillsAria')}>
            <svg className="sr-only" aria-hidden="true">
              <defs>
                <filter id={skillInkFilterId} colorInterpolationFilters="sRGB">
                  {/* Keep the bright game glyph and the PNG's original transparency. */}
                  <feColorMatrix type="luminanceToAlpha" />
                  <feComposite in2="SourceAlpha" operator="in" result="glyph" />
                  <feFlood floodColor="var(--soda-link)" />
                  <feComposite in2="glyph" operator="in" />
                </filter>
              </defs>
            </svg>
            <div className="skill-comparison__current">
              <small className="skill-comparison__label">{t('dev.current.currentSkills')}</small>
              <div>
                {workbenchSkillSlots.map(({ key, short, label }) => {
                  const displaySkillLabel = skillLabel(key, label)
                  const skill = subject.skills.find((entry) => entry.short === short)
                  const iconId = `skill-${key}`
                  const SkillIcon = skillFallbackIcons[key]
                  return (
                    <span key={key} data-skill={key}>
                      <small className="skill-comparison__skill-label" title={displaySkillLabel}>
                        {getVisualAsset('illustration', iconId, 'icon') && (
                          <span
                            className="skill-comparison__skill-icon"
                            aria-hidden="true"
                            style={{ filter: `url("#${skillInkFilterId}")` }}
                          >
                            <VisualEntityImage
                              entityType="illustration"
                              entityId={iconId}
                              name={displaySkillLabel}
                              slotId="skill.category-icon"
                              consumer="agent-development.workbench"
                            />
                          </span>
                        )}
                        <SkillIcon
                          className="skill-comparison__skill-fallback"
                          aria-hidden="true"
                          size={18}
                        />
                        <span className="sr-only">{displaySkillLabel}</span>
                      </small>
                      <b>{skill?.value ?? '—'}</b>
                    </span>
                  )
                })}
              </div>
            </div>
            <SkillRecommendationTargets
              key={JSON.stringify([subject.discGoalAccount, subject.agentId])}
              agentId={subject.agentId}
              cinema={subject.graduation.cinema}
              ready={ready && !conditionalTarget}
              skills={skillTargetPresentation.skills}
              priorityGroups={skillTargetPresentation.priorityGroups}
              currentSkills={subject.skills}
              mindscape={subject.mindscape}
            />
            <div className="current-status-feedback">
              {currentUpdate ? (
                <span
                  className="current-update-status"
                  role={currentUpdate.tone === 'failed' ? 'alert' : 'status'}
                >
                  <span>{currentUpdate.message}</span>
                  {currentUpdate.onRetry && (
                    <button
                      type="button"
                      className="button button--quiet"
                      onClick={currentUpdate.onRetry}
                    >
                      {t('dev.current.retry')}
                    </button>
                  )}
                </span>
              ) : training ? (
                <span className="build-training-progress" aria-live="polite">
                  {training.map((item, i) => (
                    <span key={i}>{item}</span>
                  ))}
                </span>
              ) : null}
            </div>
          </div>
          <WorkbenchEnginePlan
            subject={subject}
            conditional={conditionalTarget ? { engine: conditionalTarget.ownEngine } : undefined}
          />
        </div>
      </section>
      <WorkbenchPanelSnapshot
        subject={subject}
        comparisonConditions={comparisonConditions}
        conditionalTarget={conditionalTarget}
      />
    </section>
  )
}
