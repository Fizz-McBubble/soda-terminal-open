import { combineGraduationCompletionScores } from '../application/buildReadiness'
import { useReadyAgents } from '../components/useBuildGoal'
import { useI18n } from '../i18n'
import { useMemo } from 'react'
import type { CoreWarehouse } from '../accounts/coreFlow'
import type { AccountPlanningDraft } from '../accounts/types'
import type { SavedTeamGraduationCompletion } from '../decision/savedTeamGraduationCompletion'
import type { GraduationMetricCompletion } from '../decision/graduationPanelTargets'
import { getAgentName } from '../i18n/localizedRosterNames'
import {
  attachSavedTeamDiscCompletion,
  hasSavedTeamDiscAllocation,
  savedTeamDiscCompletion,
  type SavedTeamGraduationCardCompletion,
} from './savedTeamDiscCompletion'

const localGraduation =
  import.meta.env.VITE_SODA_PUBLIC_BUILD === 'true'
    ? null
    : import.meta.env.VITE_SODA_COMMUNITY_BUILD === 'true'
      ? null
      : await import('./savedPlanGraduationCompletion')

const panelLabels: Record<GraduationMetricCompletion['key'], string> = {
  hp: '生命值',
  atk: '攻击力',
  def: '防御力',
  impact: '冲击力',
  critRate: '暴击率',
  critDamage: '暴击伤害',
  anomalyMastery: '异常掌控',
  anomalyProficiency: '异常精通',
  penRatio: '穿透率',
  energyRegen: '能量自动回复',
}

export function GraduationCompletionLabel({
  completion,
  currentCultivation = false,
}: {
  completion?: SavedTeamGraduationCardCompletion | null
  currentCultivation?: boolean
}) {
  const ready = useReadyAgents()
  const en = useI18n().locale === 'en'
  if (!completion || completion.status !== 'scored' || !Number.isFinite(completion.score))
    return null
  const members = completion.members
  const selected = members.map((m) =>
    m.status === 'scored' && ready.has(m.agentId) && Number.isFinite(m.readinessScore)
      ? m.readinessScore!
      : null,
  )
  const mixed =
    selected.some((x) => x !== null) &&
    members.length % 3 === 0 &&
    members.every((m) => m.status === 'scored')
  const teams: number[] = []
  if (mixed)
    for (let i = 0; i < members.length; i += 3)
      teams.push(
        combineGraduationCompletionScores(
          members.slice(i, i + 3).map((m, j) => selected[i + j] ?? m.score!),
        )!,
      )
  const score = mixed ? combineGraduationCompletionScores(teams) : completion.score
  const memberText = completion.members
    .flatMap((member, i) => {
      if (member.status !== 'scored') return []
      const fields = (member.metrics ?? []).map((metric) => panelLabels[metric.key]).filter(Boolean)
      const details = [
        fields.length ? `计入${fields.join('、')}` : '保存时未记录具体属性',
        ...new Set([...(member.appliedConditions ?? []), ...(member.limitations ?? [])]),
      ]
      const readyScore = mixed ? selected[i] : null
      const score = readyScore ?? member.score
      const isReadySelected = ready.has(member.agentId)
      const goal =
        readyScore != null
          ? en
            ? 'Ready'
            : '达标'
          : isReadySelected
            ? en
              ? 'Ready (shared)'
              : '达标（共用）'
            : en
              ? 'Endgame'
              : '毕业'
      if (en) return [getAgentName(member.agentId) + ' · ' + goal + ' ' + score + '%']
      return [
        `${getAgentName(member.agentId)} ${mixed ? goal + ' ' : ''}${score}%${details.length ? `（${details.join('；')}）` : ''}`,
      ]
    })
    .join('\n')
  const label = mixed
    ? en
      ? (currentCultivation ? 'Current build · ' : '') + 'Selected stat targets ' + score + '%'
      : (currentCultivation ? '当前培养 · ' : '') + '所选面板达成度 ' + score + '%'
    : en
      ? (currentCultivation ? 'Current build · ' : '') + 'Stat targets ' + completion.score + '%'
      : `${currentCultivation ? '当前培养 · ' : ''}局外属性目标达成度 ${completion.score}%`
  const title = en
    ? 'Comparable out-of-combat stats, weighted equally across members.\n' + memberText
    : `只统计有可比目标的局外属性，按成员等权计算。${memberText ? `\n${memberText}` : ''}`
  return (
    <span
      className="team-graduation-completion"
      title={title}
      aria-label={label + (en ? '. ' : '。') + title}
    >
      {label}
    </span>
  )
}

export function SavedPlanGraduationLabel({
  plan,
  warehouse,
  publicCompletion,
}: {
  plan: Pick<AccountPlanningDraft, 'teamExecutionSnapshot' | 'teamPortfolioSnapshot'> &
    Partial<Pick<AccountPlanningDraft, 'warehouseRefs' | 'candidateWarehouse' | 'solutionContext'>>
  warehouse?: Pick<CoreWarehouse, 'roster' | 'discs'>
  publicCompletion?: SavedTeamGraduationCompletion | null
}) {
  const completion = useMemo(() => {
    const executions =
      plan.teamPortfolioSnapshot?.executions ??
      (plan.teamExecutionSnapshot ? [plan.teamExecutionSnapshot] : [])
    if (
      !executions.length ||
      (warehouse && !hasSavedTeamDiscAllocation(executions, warehouse.discs)) ||
      executions.some(
        (execution) =>
          execution.members?.length !== 3 ||
          execution.members.some(
            (member) =>
              member.suggested?.wEngine?.level == null ||
              member.suggested.wEngine.ascension == null ||
              member.suggested.wEngine.refinement == null,
          ) ||
          (execution.members.some((member) => member.cultivation !== undefined) &&
            !execution.members.every((member) => member.cultivation !== undefined)),
      )
    )
      return null
    const hasSavedCultivation = executions.map((execution) =>
      execution.members.every((member) => member.cultivation !== undefined),
    )
    if (hasSavedCultivation.some(Boolean) && !hasSavedCultivation.every(Boolean)) return null
    if (!localGraduation) return publicCompletion ?? null
    try {
      return localGraduation.savedPlanGraduationCompletion(plan, warehouse)
    } catch {
      // Legacy saved snapshots can omit the execution fields needed by the quantitative
      // projection; the independent disc reference fact remains safe to present.
      return null
    }
  }, [plan, publicCompletion, warehouse])
  const discCompletion = useMemo(() => savedTeamDiscCompletion(plan), [plan])
  const cardCompletion = useMemo(
    () => attachSavedTeamDiscCompletion(completion, discCompletion),
    [completion, discCompletion],
  )
  const executions =
    plan.teamPortfolioSnapshot?.executions ??
    (plan.teamExecutionSnapshot ? [plan.teamExecutionSnapshot] : [])
  const currentCultivation =
    executions.length > 0 &&
    executions.every(
      (execution) =>
        execution.members?.length === 3 &&
        execution.members.every((member) => member.cultivation === undefined),
    )
  return (
    <GraduationCompletionLabel
      completion={cardCompletion}
      currentCultivation={currentCultivation}
    />
  )
}
