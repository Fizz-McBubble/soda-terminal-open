import type { ReviewedFixedRotationComparison } from '../decision/reviewedClaretFixedRotationComparison'
import type { TargetTeamWarehouseFitQueryResult } from '../application/calculationQueryContract'
import { benchmarkLabel } from '../features/agentDevelopmentGolden/top10Labels'
import { useI18n } from '../i18n'
import './team-decision-summary.css'

/** Essential result facts belong in the workspace, not a second explanation panel. */
export function TeamDecisionAuthorityDetail({
  targetTeamFit,
  memberIds,
  fixedRotationComparison,
}: {
  memberIds: readonly string[]
  targetTeamFit?: TargetTeamWarehouseFitQueryResult
  fixedRotationComparison?: ReviewedFixedRotationComparison
}) {
  const { locale } = useI18n()
  if (!targetTeamFit) return null
  const comparison = targetTeamFit.valueBenchmark
  const baselineModel = comparison?.baseline?.memberModelQualification32
  const candidateModel = comparison?.candidate?.memberModelQualification32
  const sameMembers =
    targetTeamFit.memberIds?.length === memberIds.length &&
    memberIds.every((id) => targetTeamFit.memberIds.includes(id))
  if (fixedRotationComparison && sameMembers) {
    const rotation = fixedRotationComparison
    const moved = rotation.movedRolls ?? 2
    const smallChange = rotation.scenes.some(
      (scene) => Math.abs(scene.teamEstimate?.percent ?? scene.percent) < 0.01,
    )
    const en = locale === 'en'
    const dps = new Intl.NumberFormat(en ? 'en-US' : 'zh-CN', { maximumFractionDigits: 2 })
    const percent = new Intl.NumberFormat(en ? 'en-US' : 'zh-CN', {
      style: 'percent',
      maximumFractionDigits: smallChange ? 3 : 2,
      signDisplay: 'exceptZero',
    })
    const signedDps = new Intl.NumberFormat(en ? 'en-US' : 'zh-CN', {
      maximumFractionDigits: 2,
      signDisplay: 'exceptZero',
    })
    return (
      <div
        className="team-decision-summary"
        aria-label={en ? 'Loadout comparison summary' : '配装结果摘要'}
      >
        <p>
          <strong>{en ? 'Claret fixed-rotation planning DPS' : '克拉蕾固定循环规划 DPS'}</strong>{' '}
          {en
            ? `${rotation.durationSeconds}s · ${rotation.resistance * 100}% RES · three agents`
            : `${rotation.durationSeconds} 秒 · ${rotation.resistance * 100}% 抗性 · 仅三名代理人`}
        </p>
        <p>
          {en
            ? `Slot ${rotation.changedSlot} disc trial · move ${moved} CRIT DMG ${moved === 1 ? 'roll' : 'rolls'} to DEF%`
            : `${rotation.changedSlot} 号盘单件试算 · ${['', '一', '两', '三', '四'][moved]}档暴击伤害强化换为防御力百分比`}
        </p>
        {rotation.scenes.map(
          ({ defense, currentDps, candidateDps, percent: delta, teamDpsDelta, teamEstimate }) => (
            <div key={defense}>
              <p>
                {en ? `${defense} DEF · Claret` : `${defense} 防御 · 克拉蕾`} ·{' '}
                {dps.format(currentDps)} → {dps.format(candidateDps)} ({percent.format(delta / 100)}
                )
              </p>
              <p>
                {teamEstimate && (
                  <>
                    {en ? 'Est. team DPS' : '整队 DPS 估算'} ≈ {dps.format(teamEstimate.currentDps)}{' '}
                    → {dps.format(teamEstimate.candidateDps)} (
                    {percent.format(teamEstimate.percent / 100)}) ·{' '}
                  </>
                )}
                {en
                  ? `Team DPS change ${signedDps.format(teamDpsDelta)}`
                  : `整队 DPS 变化 ${signedDps.format(teamDpsDelta)}`}
              </p>
            </div>
          ),
        )}
      </div>
    )
  }
  const wEngines = targetTeamFit.accountBoundBenchmark.equipmentModifierProjection?.wEngines
  const qualifiedComparison =
    sameMembers &&
    wEngines?.length === memberIds.length &&
    wEngines.every((item) => item.passiveStatus === 'supported') &&
    comparison?.status === 'supported' &&
    baselineModel?.status === 'formal' &&
    candidateModel?.status === 'formal' &&
    baselineModel.scope === 'team_prepared_fixed_event_model' &&
    baselineModel.scope === candidateModel.scope &&
    baselineModel.policyId === candidateModel.policyId &&
    baselineModel.sourceHash === candidateModel.sourceHash &&
    baselineModel.bangbooIncluded === false &&
    candidateModel.bangbooIncluded === false &&
    comparison.baseline.planningDps === baselineModel.planningDps &&
    comparison.candidate.planningDps === candidateModel.planningDps
  const isEn = locale === 'en'
  const comparisonLabel = qualifiedComparison
    ? isEn
      ? benchmarkLabel(comparison, false, locale).replace(
          /^(?:Same-band output|Similar output|Est\. output|Projected output)/,
          '3-agent fixed rotation output',
        )
      : benchmarkLabel(comparison, false).replace(
          /^(?:同段输出|近似输出|预计输出)/,
          '三人固定动作输出',
        )
    : null
  if (!comparisonLabel) return null
  return (
    <div
      className="team-decision-summary"
      aria-label={isEn ? 'Loadout comparison summary' : '配装结果摘要'}
    >
      <p>
        <strong>{comparisonLabel}</strong>
      </p>
    </div>
  )
}
