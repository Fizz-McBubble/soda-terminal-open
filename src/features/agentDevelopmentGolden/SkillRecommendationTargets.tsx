import { shortfall } from '../../calculation/materialShortfall'
import { lazy, Suspense, useState } from 'react'
import { firstTrainingGroup } from '../../application/buildReadiness'
import { suggestedTrainingLevel } from '../../application/developmentTrainingReference'
import {
  presentationSkillIsHighInvestment,
  presentationSkillNextLevelDetail,
  presentationSkillPriorityLead,
  presentationSkillTargetValue,
} from './agentDevelopmentWorkbenchPresentation'
import type { GoldenWorkbenchData } from './types'
import { ExplanationPopover } from '../../components/ExplanationPopover'
import {
  getAgentSkillMaxFor,
  getMindscapeSkillLevelBonus,
} from '../../accounts/agentProgressionRules'
import { resolveAttributeLabel, useI18n } from '../../i18n'
import type { SkillInvestmentMaterial } from '../../calculation/skillInvestmentMaterialBudget'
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
  终结技: '连',
  核心: '核',
  核心技: '核',
}

type SkillProgress = 'achieved' | 'at-cap' | 'no-upgrade-unknown' | 'other'

function materialName(item: SkillInvestmentMaterial, { locale, t }: ReturnType<typeof useI18n>) {
  if (item.kind !== 'attribute_chip')
    return t(`dev.skills.budget.${item.kind}`, { id: item.itemId })
  if (![1, 2, 3].includes(item.grade))
    return t('dev.skills.budget.source_material', { id: item.itemId })
  const grade = t(`dev.skills.budget.chip${item.grade as 1 | 2 | 3}`)
  const attribute = resolveAttributeLabel(item.attribute, locale)
  return attribute ? (locale === 'en' ? `${attribute} ${grade}` : `${grade}·${attribute}`) : grade
}

function materialBudgetDescription(skill: SkillTarget, i18n: ReturnType<typeof useI18n>) {
  const budget = skill.materialBudget
  if (!budget || budget.status === 'achieved') return null
  const { locale, t, formatNumber } = i18n
  if (budget.status === 'supported') {
    const materials = budget.materials.map(
      (item) => `${materialName(item, i18n)} ×${formatNumber(item.quantity)}`,
    )
    return t('dev.skills.budget.total', {
      materials: materials.join(locale === 'en' ? ', ' : '、'),
    })
  }
  return t('dev.skills.budget.unavailable', { reason: t(`dev.skills.budget.${budget.reason}`) })
}

function TrainingBudget({ skills, ready }: { skills: SkillTarget[]; ready: boolean }) {
  const i18n = useI18n()
  const { t, formatNumber } = i18n
  const [stock, setStock] = useState<Record<string, string>>({})
  const en = i18n.locale === 'en'
  const items = new Map<string, SkillInvestmentMaterial>()
  let missing = 0
  for (const { materialBudget: budget } of skills) {
    if (!budget || budget.status === 'unknown') missing++
    if (budget?.status !== 'supported') continue
    for (const item of budget.materials) {
      const quantity = (items.get(item.itemId)?.quantity ?? 0) + item.quantity
      if (!Number.isSafeInteger(quantity)) return null
      items.set(item.itemId, { ...item, quantity })
    }
  }
  if (!items.size) return null
  const label = t(ready ? 'dev.skills.budget.ready' : 'dev.skills.budget.endgame')
  return (
    <section className="skill-comparison__budget" aria-label={label}>
      <strong>{label}</strong>
      {missing > 0 && <span>{t('dev.skills.budget.partial', { count: missing })}</span>}
      <span>
        {en
          ? 'Enter stock for this estimate. Blank means unknown. Nothing is saved.'
          : '已有数量仅用于本次估算，留空表示未知，不写入账户。'}
      </span>
      <div className="skill-budget-head" aria-hidden="true">
        <span>{en ? 'Material' : '材料'}</span>
        <span>{en ? 'Need' : '需求'}</span>
        <span>{en ? 'Owned' : '已有'}</span>
        <span>{en ? 'Missing' : '还差'}</span>
      </div>
      <ul>
        {[...items.values()].map((item) => {
          const name = materialName(item, i18n)
          const value = stock[item.itemId] ?? ''
          const gap = shortfall(item.quantity, value)
          return (
            <li key={item.itemId}>
              <span>{name}</span>
              <b>×{formatNumber(item.quantity)}</b>
              <input
                type="text"
                inputMode="numeric"
                maxLength={15}
                autoComplete="off"
                placeholder="—"
                aria-label={(en ? 'Owned · ' : '已有 · ') + name}
                aria-invalid={gap === 'invalid'}
                value={value}
                onChange={(event) => setStock({ ...stock, [item.itemId]: event.target.value })}
              />
              <output
                aria-label={(en ? 'Missing · ' : '还差 · ') + name}
                data-status={gap === 0 ? 'ready' : gap === 'invalid' ? 'invalid' : undefined}
              >
                {gap === null
                  ? null
                  : gap === 'invalid'
                    ? en
                      ? 'Invalid'
                      : '需整数'
                    : gap === 0
                      ? en
                        ? 'Ready'
                        : '已备齐'
                      : formatNumber(gap)}
              </output>
            </li>
          )
        })}
      </ul>
    </section>
  )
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

const TrainingCinemaReference = lazy(async () => ({
  default: (await import('./AgentCinemaReference')).AgentCinemaReference,
}))

export function SkillRecommendationTargets({
  agentId,
  cinema,
  skills,
  ready = false,
  currentSkills = [],
  priorityGroups = [],
  mindscape,
}: {
  skills: GoldenWorkbenchData['graduation']['skills']
  agentId?: string
  cinema?: GoldenWorkbenchData['graduation']['cinema']
  ready?: boolean
  currentSkills?: GoldenWorkbenchData['skills']
  priorityGroups?: string[][]
  mindscape?: number
}) {
  const i18n = useI18n()
  const { locale, t } = i18n
  const skillDisplayLabel = (skill: Pick<SkillTarget, 'label' | 'key'>) => {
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
  const focus = ready ? firstTrainingGroup(skills, priorityGroups) : null
  const later = (skill: SkillTarget) => focus && skills.includes(skill) && !focus.has(skill)
  const included = displaySkills.filter((skill) => !later(skill))
  const validMindscape =
    mindscape != null && Number.isInteger(mindscape) && mindscape >= 0 && mindscape <= 6
  const bonus = validMindscape ? getMindscapeSkillLevelBonus('basic', mindscape) : 0
  const skillProgress = (skill: SkillTarget): SkillProgress => {
    const short = currentSkillLabels[skill.key ?? ''] ?? currentSkillLabels[skill.label]
    const current = currentSkills.find((item) => item.short === short)?.value
    const maximum =
      short === '核' ? 7 : validMindscape ? getAgentSkillMaxFor('basic', mindscape) : null
    const validCurrent =
      current != null &&
      Number.isInteger(current) &&
      current > 0 &&
      maximum != null &&
      current <= maximum
    const target = suggestedTrainingLevel(skill, mindscape)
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
          {ready ? (locale === 'en' ? 'Train first' : '优先练') : t('dev.skills.targetHeading')}
        </small>
        <ExplanationPopover
          className="skill-comparison__advice"
          label={t('dev.skills.adviceLabel')}
          title={
            cinema
              ? locale === 'en'
                ? 'Skills and Mindscapes'
                : '技能与影画培养建议'
              : t('dev.skills.adviceTitle')
          }
        >
          <TrainingBudget skills={focus ? [...focus] : skills} ready={ready} />
          <p>{t('dev.skills.adviceIntro')}</p>
          {ready ? (
            <p>
              {priorityGroups.length
                ? locale === 'en'
                  ? 'Start with Core and the top combat skill group. Costs cover those skills only.'
                  : '先练核心技与第一组战斗技能，只列这组需要的材料。'
                : locale === 'en'
                  ? 'Without a priority order, focus on Core and the highest recommended skill levels.'
                  : '未列技能顺序时，先看核心技和推荐等级最高的战斗技能。'}
            </p>
          ) : null}
          {included.some((s) => s.targetType === 'minimum_reference' && s.targetLevel == null) && (
            <p>
              {included.some(
                (s) =>
                  s.targetType === 'minimum_reference' &&
                  s.targetLevel == null &&
                  suggestedTrainingLevel(s, mindscape) != null,
              )
                ? bonus > 0
                  ? locale === 'en'
                    ? `For + targets, aim for the displayed minimum first. The budget excludes ${bonus} free Mindscape levels.`
                    : `带 + 的技能建议先练到面板下限，材料已扣除影画赠送的 ${bonus} 级。`
                  : locale === 'en'
                    ? 'For levels marked +, progress and cost stop at the listed minimum.'
                    : '带 + 的参考等级，进度和材料只算到下限。'
                : locale === 'en'
                  ? 'Check Mindscape bonuses before budgeting for these reference levels.'
                  : '请先确认影画和当前技能等级。'}
            </p>
          )}
          {displaySkills.some(
            (skill) => skill.targetType === 'soda_derived' && skill.targetLevel != null,
          ) && <p>{t('dev.skills.adviceDerived')}</p>}
          {priorityGroups.length > 0 && (
            <p className="skill-comparison__priority-order">
              <span>{t('dev.skills.priorityOrder')}</span>
              {priorityGroups.map((group, index) => (
                <span className="skill-comparison__priority-group" key={group.join('-')}>
                  <span aria-hidden="true">{index + 1}.</span>
                  <span>{group.map((label) => skillDisplayLabel({ label })).join(' / ')}</span>
                </span>
              ))}
            </p>
          )}
          <dl className="skill-comparison__advice-list">
            {included.map((skill) => (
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
          {agentId && cinema && mindscape != null && (
            <Suspense fallback={null}>
              <TrainingCinemaReference agent={{ agentId, mindscape, cinema }} />
            </Suspense>
          )}
        </ExplanationPopover>
      </header>
      <div>
        {displaySkills.map((skill) =>
          later(skill) ? (
            <span key={skill.label} className="skill-later">
              <small>{skillDisplayLabel(skill)}</small>
              <b data-target-level={skillTargetValue(skill)}>
                {skillProgress(skill) === 'achieved'
                  ? locale === 'en'
                    ? 'Met'
                    : '已达'
                  : suggestedTrainingLevel(skill, mindscape) == null
                    ? locale === 'en'
                      ? 'Check'
                      : '待确认'
                    : locale === 'en'
                      ? 'Later'
                      : '后练'}
              </b>
            </span>
          ) : (
            <span
              className={
                presentationSkillIsHighInvestment(skill, mindscape) ? 'priority' : undefined
              }
              key={skill.label}
              title={playerSkillTargetDescription(skill, skillProgress(skill), locale)}
            >
              <small>{skillDisplayLabel(skill)}</small>
              <b
                data-target-level={skillTargetValue(skill)}
                title={playerSkillTargetDescription(skill, skillProgress(skill), locale)}
              >
                {skillTargetValue(skill)}
              </b>
            </span>
          ),
        )}
      </div>
    </section>
  )
}
