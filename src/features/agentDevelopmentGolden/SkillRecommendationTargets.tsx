import {
  presentationSkillIsHighInvestment,
  presentationSkillNextLevelDetail,
  presentationSkillPriorityLead,
  presentationSkillTargetValue,
} from './agentDevelopmentWorkbenchPresentation'
import type { GoldenWorkbenchData } from './types'
import { ExplanationPopover } from '../../components/ExplanationPopover'
import { getAgentSkillMaxFor } from '../../accounts/agentProgressionRules'
import { useI18n } from '../../i18n'
import { workbenchSkillSlots } from './workbenchSkillSlots'

type SkillTarget = GoldenWorkbenchData['graduation']['skills'][number]

const currentSkillLabels: Record<string, string> = {
  basic: '普',
  dodge: '闪',
  assist: '支',
  special: '特',
  chain: '连',
  core: '核',
  普攻: '普',
  普通攻击: '普',
  闪避: '闪',
  支援: '支',
  支援技: '支',
  特殊: '特',
  特殊技: '特',
  连携: '连',
  连携技: '连',
  核心: '核',
  核心技: '核',
}

type SkillProgress = 'achieved' | 'at-cap' | 'no-upgrade-unknown' | 'other'

function materialBudgetDescription(skill: SkillTarget, i18n: ReturnType<typeof useI18n>) {
  const budget = skill.materialBudget
  if (!budget || budget.status === 'achieved') return null
  const { locale, t, formatNumber } = i18n
  if (budget.status === 'supported') {
    const materials = budget.materials.map((item) => {
      const key =
        item.kind === 'attribute_chip' && [1, 2, 3].includes(item.grade)
          ? (`chip${item.grade}` as 'chip1' | 'chip2' | 'chip3')
          : item.kind === 'attribute_chip'
            ? 'source_material'
            : item.kind
      return `${t(`dev.skills.budget.${key}`, { id: item.itemId })} ×${formatNumber(item.quantity)}`
    })
    return t('dev.skills.budget.total', {
      materials: materials.join(locale === 'en' ? ', ' : '、'),
    })
  }
  return t('dev.skills.budget.unavailable', { reason: t(`dev.skills.budget.${budget.reason}`) })
}

function playerSkillTargetDescription(
  skill: SkillTarget,
  progress: SkillProgress,
  locale: ReturnType<typeof useI18n>['locale'],
) {
  const isEn = locale === 'en'
  const value = presentationSkillTargetValue(skill)
  if (value === '待确认')
    return [
      isEn
        ? 'The recommended level is unconfirmed for these conditions'
        : '当前条件下推荐等级待确认',
      presentationSkillNextLevelDetail(skill, locale),
    ]
      .filter(Boolean)
      .join(isEn ? '. ' : '；')
  if (progress === 'achieved') {
    return skill.targetType === 'minimum_reference'
      ? isEn
        ? `Minimum reference reached at Lv. ${value}`
        : `当前已达到参考下限 ${value} 级`
      : skill.targetType === 'soda_derived'
        ? isEn
          ? `Build reference reached at Lv. ${value}`
          : `已达到培养参考 ${value} 级`
        : isEn
          ? `Recommended target reached at Lv. ${value}`
          : `当前已达到推荐目标 ${value} 级`
  }
  if (progress === 'at-cap') return isEn ? 'Current skill cap reached' : '已达到当前技能上限'
  if (progress === 'no-upgrade-unknown')
    return isEn
      ? 'Check the Agent and skill levels before upgrading further'
      : '当前无法继续升级，请检查角色等级和技能记录'
  const target =
    skill.targetType === 'minimum_reference'
      ? isEn
        ? `Reference level: ${value}`
        : `参考等级 ${value} 级`
      : skill.targetType === 'soda_derived'
        ? isEn
          ? `Build reference: Lv. ${value}`
          : `培养参考 ${value} 级`
        : isEn
          ? `Recommended target: Lv. ${value}`
          : `建议练到 ${value} 级`
  const base = skill.baseTargetLevel ?? skill.sodaDerived?.baseTargetLevel
  const bonus = base != null && skill.targetLevel != null ? skill.targetLevel - base : 0
  const basis =
    bonus > 0
      ? isEn
        ? `Base investment: Lv. ${base}. Includes ${bonus} levels from Mindscape Cinema`
        : `基础投入 ${base} 级，已计入影画赠级 ${bonus} 级`
      : null
  return [
    isEn && skill.priority ? 'Upgrade priority' : presentationSkillPriorityLead(skill),
    target,
    basis,
    presentationSkillNextLevelDetail(skill, locale),
  ]
    .filter(Boolean)
    .join(isEn ? '. ' : '；')
}

export function SkillRecommendationTargets({
  skills,
  currentSkills = [],
  priorityGroups = [],
  mindscape,
}: {
  skills: GoldenWorkbenchData['graduation']['skills']
  currentSkills?: GoldenWorkbenchData['skills']
  priorityGroups?: string[][]
  mindscape?: number
}) {
  const i18n = useI18n()
  const { locale, t } = i18n
  const skillDisplayLabel = (skill: SkillTarget) => {
    if (locale === 'zh-CN') return skill.label
    const short = currentSkillLabels[skill.key ?? ''] ?? currentSkillLabels[skill.label]
    return (
      {
        普: t('assets.editor.skillBasic'),
        闪: t('assets.editor.skillDodge'),
        支: t('assets.editor.skillAssist'),
        特: t('assets.editor.skillSpecial'),
        连: t('assets.editor.skillChain'),
        核: t('assets.editor.skillCore'),
      }[short ?? ''] ?? skill.label
    )
  }
  const skillTargetValue = (skill: SkillTarget) => {
    const val = presentationSkillTargetValue(skill)
    return locale === 'en' && val === '待确认' ? 'TBD' : val
  }
  const displaySkills: SkillTarget[] = workbenchSkillSlots.map(
    (slot) =>
      skills.find(
        (skill) =>
          (currentSkillLabels[skill.key ?? ''] ?? currentSkillLabels[skill.label]) === slot.short,
      ) ?? { key: slot.key, label: slot.label, recommended: '', priority: false },
  )
  const skillProgress = (skill: SkillTarget): SkillProgress => {
    const short = currentSkillLabels[skill.key ?? ''] ?? currentSkillLabels[skill.label]
    const current = currentSkills.find((item) => item.short === short)?.value
    const validMindscape =
      mindscape != null && Number.isInteger(mindscape) && mindscape >= 0 && mindscape <= 6
    const maximum =
      short === '核' ? 7 : validMindscape ? getAgentSkillMaxFor('basic', mindscape) : null
    const validCurrent =
      current != null &&
      Number.isInteger(current) &&
      current > 0 &&
      maximum != null &&
      current <= maximum
    const target = skill.targetLevel
    if (
      validCurrent &&
      target != null &&
      Number.isInteger(target) &&
      target > 0 &&
      target <= maximum &&
      current >= target
    )
      return 'achieved'
    if (skill.nextLevel?.status === 'no_upgrade') {
      return validCurrent && current === maximum ? 'at-cap' : 'no-upgrade-unknown'
    }
    return 'other'
  }
  return (
    <section className="skill-comparison__target" aria-label={t('dev.skills.targetAria')}>
      <header className="skill-comparison__target-heading">
        <small className="skill-comparison__label" id="skill-target-title">
          {t('dev.skills.targetHeading')}
        </small>
        <ExplanationPopover
          className="skill-comparison__advice"
          label={t('dev.skills.adviceLabel')}
          title={t('dev.skills.adviceTitle')}
        >
          <p>{t('dev.skills.adviceIntro')}</p>
          {displaySkills.some(
            (skill) => skill.targetType === 'soda_derived' && skill.targetLevel != null,
          ) && <p>{t('dev.skills.adviceDerived')}</p>}
          {priorityGroups.length > 0 && (
            <p className="skill-comparison__priority-order">
              <span>{t('dev.skills.priorityOrder')}</span>
              {priorityGroups.map((group, index) => (
                <span className="skill-comparison__priority-group" key={group.join('-')}>
                  {index > 0 ? <span aria-hidden="true">→</span> : null}
                  <span>{group.join(' / ')}</span>
                </span>
              ))}
            </p>
          )}
          <dl className="skill-comparison__advice-list">
            {displaySkills.map((skill) => (
              <div key={skill.label}>
                <dt>{skillDisplayLabel(skill)}</dt>
                <dd>
                  {playerSkillTargetDescription(skill, skillProgress(skill), locale)}
                  {skill.materialBudget && skill.materialBudget.status !== 'achieved' && (
                    <div>{materialBudgetDescription(skill, i18n)}</div>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </ExplanationPopover>
      </header>
      <div>
        {displaySkills.map((skill) => (
          <span
            className={presentationSkillIsHighInvestment(skill, mindscape) ? 'priority' : undefined}
            key={skill.label}
            title={playerSkillTargetDescription(skill, skillProgress(skill), locale)}
          >
            <small>{skillDisplayLabel(skill)}</small>
            <b title={playerSkillTargetDescription(skill, skillProgress(skill), locale)}>
              {skillTargetValue(skill)}
            </b>
          </span>
        ))}
      </div>
    </section>
  )
}
