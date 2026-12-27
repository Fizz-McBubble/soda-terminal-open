import previous from '../gameDataPacks/data/reviewed-team-rotation-summaries.3.3.json'
import update from '../gameDataPacks/data/reviewed-team-rotation-summaries.3.4.json'
import { getAppLocale } from '../i18n/locale'
import { preparedTeamDeployment } from '../application/preparedTeamDeployment'
import { isTeamDeploymentOrder } from '../application/publicTeamDeploymentOrder'
import { teamActionCues } from './teamActionCues'
import { teamMechanicHandoff } from './teamMechanicHandoffs'
import { stunActionCue } from './teamStunCues'
import { supportActionCue } from './teamSupportCues'
import { playerFacingAgentLabel } from '../application/playerFacingLabels'
import { currentVersionProjection } from '../gameDataPacks/currentVersionProjection'
import { isCompleteFiniteTeamPlay } from '../domain/finiteTeamPlayContract'
import { selectedTeamPlayId } from './teamPresentationOrder'
import type { TeamLoadoutOverviewItem } from './teamLoadoutOverviewTypes'

type RotationGuideSource = { label: string; url: string }

export type TeamRotationSummarySource = {
  contract: string
  gameVersion: string
  rows: readonly {
    playId: string
    memberIds: readonly string[]
    primaryAgentId: string
    condition?: string
    opening: string
    handoff?: string
    deployment?: { order: readonly string[]; openerAgentId: string; source: RotationGuideSource }
    loop: string
    burst: string
    evidence?: { axisSha256: string; policySha256: string }
    reference?: { sources: readonly RotationGuideSource[] }
  }[]
}

const replacements = new Set(update.rows.map((row) => row.playId))
const potentialConditions: Record<string, string> = update.parent.potentialBaselineByMember
// The carried Lycaon/Claret axis double-counted non-Ice damage and used expired windows.
const withdrawnInheritedAxes = new Set([
  'sha256:87349b65b7999bf83270b935f7d12e160926f8eae0e7a7b60ecd7c76e33d7a88',
])
const inheritedRows = previous.rows
  .filter((row) => !replacements.has(row.playId) && !withdrawnInheritedAxes.has(row.playId))
  .map((row) => {
    const conditions = row.memberIds.map((id) => potentialConditions[id]).filter(Boolean)
    const correction = update.parent.reviewedCorrections.find(
      ({ playId, axisSha256, original }) =>
        row.playId === playId &&
        row.evidence.axisSha256 === axisSha256 &&
        row.loop === original.loop &&
        (!('burst' in original) || row.burst === original.burst),
    )
    const currentRow = correction ? { ...row, ...correction.replacement } : row
    return conditions.length
      ? { ...currentRow, condition: `${conditions.join('、')}时适用。` }
      : currentRow
  })

export const reviewedTeamRotationSummaries: TeamRotationSummarySource =
  currentVersionProjection.gameVersion === update.gameVersion &&
  previous.gameVersion === update.parent.gameVersion
    ? { ...update, rows: [...inheritedRows, ...update.rows] }
    : previous

export type TeamStructuredRhythm = Readonly<{
  opening: string
  handoff: string
  loop: string
  burst: string
}>

export { selectedTeamPlayId }

const entriesByPlay = new Map<string, TeamRotationSummarySource['rows'][number][]>()
for (const row of reviewedTeamRotationSummaries.rows) {
  const existing = entriesByPlay.get(row.playId)
  if (existing) existing.push(row)
  else entriesByPlay.set(row.playId, [row])
}

function validGuideSource(source: RotationGuideSource) {
  if (!source?.label?.trim()) return false
  try {
    const url = new URL(source.url)
    return url.protocol === 'https:' && !url.username && !url.password
  } catch {
    return false
  }
}

/** A team's summary belongs only to the explicitly selected play. */
export function presentTeamRotationSummary(
  item: Pick<TeamLoadoutOverviewItem, 'agentIds' | 'playDirection'> &
    Partial<Pick<TeamLoadoutOverviewItem, 'deploymentOrder'>>,
  source: TeamRotationSummarySource = reviewedTeamRotationSummaries,
) {
  const play = item.playDirection
  if (
    !play ||
    source.contract !== 'team-rotation-summaries/v1' ||
    source.gameVersion !== currentVersionProjection.gameVersion
  )
    return null
  const members = [...item.agentIds].sort().join('|')
  const id = selectedTeamPlayId(item)
  if (!id) return null
  const candidates =
    source === reviewedTeamRotationSummaries ? (entriesByPlay.get(id) ?? []) : source.rows
  const matches = candidates.filter(
    (row) =>
      row.playId === id &&
      row.memberIds.length === 3 &&
      new Set(row.memberIds).size === 3 &&
      [...row.memberIds].sort().join('|') === members &&
      row.primaryAgentId === play.primaryOutputAgentId &&
      [row.opening, row.loop, row.burst].every((text) => typeof text === 'string' && text.trim()),
  )
  if (matches.length !== 1) return null
  const row = matches[0]!
  // A reviewed handoff only applies to the order that enables it.
  if (
    row.deployment &&
    isTeamDeploymentOrder(item.deploymentOrder, item.agentIds) &&
    item.deploymentOrder.some((agentId, index) => agentId !== row.deployment!.order[index])
  )
    return null
  const digest = /^[a-f0-9]{64}$/u
  if (
    row.evidence &&
    (!digest.test(row.evidence.axisSha256) || !digest.test(row.evidence.policySha256))
  )
    return null
  if (row.reference !== undefined) {
    const sources = row.reference?.sources
    return Array.isArray(sources) && sources.length && sources.every(validGuideSource) ? row : null
  }
  return row.evidence ? row : null
}

/** Mechanic-based suggestions follow the selected trio, opener and output system.
 * These cues are not a reference axis and never participate in scoring. */
export function presentTeamStructuredRhythm(
  item: Pick<TeamLoadoutOverviewItem, 'agentIds' | 'playDirection' | 'deploymentOrder'>,
  playId = selectedTeamPlayId(item),
): TeamStructuredRhythm | null {
  const play = item.playDirection
  if (!playId || !play || !isCompleteFiniteTeamPlay(play, [...item.agentIds].sort().join('|')))
    return null
  const recommended = preparedTeamDeployment(item.agentIds, playId)
  const custom =
    isTeamDeploymentOrder(item.deploymentOrder, item.agentIds) &&
    item.deploymentOrder.join('|') !== recommended?.order.join('|')
  const order = (custom ? item.deploymentOrder : recommended?.order) ?? item.agentIds
  const opener = custom
    ? order[0]
    : (recommended?.openerAgentId ??
      play.roles.find((r) => r.role === 'support')?.agentId ??
      order[0])
  const primary = play.primaryOutputAgentId
  if (!opener || !order.every((id) => teamActionCues[id])) return null
  const en = getAppLocale() === 'en'
  const current = currentVersionProjection.gameVersion === '3.4'
  if (current && !custom && recommended && recommended.order[0] === opener) {
    const handoff = teamMechanicHandoff(playId, primary, order, en)
    if (handoff && playId === selectedTeamPlayId(item)) return handoff
  }
  const move = (id: string) => {
    const cue = current
      ? (supportActionCue(play, id, en) ?? stunActionCue(play, id, en))
      : undefined
    return playerFacingAgentLabel(id) + (en ? ' · ' : '') + (cue ?? teamActionCues[id]![en ? 1 : 0])
  }
  const join = (ids: string[]) => ids.map(move).join(en ? '. ' : '，') + (en ? '.' : '。')
  const setup = order.filter((id) => id !== opener && id !== primary)
  const stun = play.roles.find((r) => r.role === 'stun' && r.agentId !== primary)
  const anomaly = play.roles.find((r) => r.role === 'ordinary_anomaly' && r.agentId !== primary)
  const partner = stun ? playerFacingAgentLabel(stun.agentId) : ''
  const name = playerFacingAgentLabel(primary)
  const primaryEvents = play.roles.find(
    (r) => r.agentId === primary && r.role === 'primary_output',
  )?.eventIds
  // Use only a single evidenced move family. A Chain hit does not guarantee a Stun.
  const singleMove = (prefix: string) =>
    Boolean(primaryEvents?.length && primaryEvents.every((id) => id.startsWith(prefix)))
  function returningAction() {
    if (singleMove('chain.ChainAttack'))
      return en
        ? `Return to ${name}. If a Chain Attack becomes available, select ${name}.`
        : `切回${name}，有连携机会时让${name}接招。`
    if (singleMove('special.EXSpecialAttack'))
      return en
        ? `Return to ${name} and use EX Special when Energy allows.`
        : `切回${name}，能量够时接强化特殊技。`
    if (singleMove('basic.BasicAttack'))
      return en
        ? `Return to ${name} and continue the Basic Attack sequence.`
        : `切回${name}，继续普攻连段。`
    return en
      ? `Once the team is set up, bring ${name} back for the burst.`
      : `队友铺垫好后，切回${name}集中输出。`
  }
  function burstAction() {
    // 3.4 Nekomata, skill 1021. The recorded event is unavailable at Potential 0.
    if (
      current &&
      primary === 'agent-nekomata' &&
      singleMove('dodge.DodgeCounterFluffyPiercingClaw.hit-')
    ) {
      return en
        ? 'At Potential 1 or higher, hold Nekomata’s Basic at 40 Purr Energy for Fluffy Piercing Claw. At Potential 0, land a Dodge Counter or Quick Assist, then attack within 6s.'
        : '猫又潜能1级起，攒到40点呼噜能量就能长按普攻打「绒爪穿刺」。未激发潜能时，闪避反击或快速支援命中后抓住6秒增伤。'
    }
    return opener === primary ? returningAction() : move(primary) + (en ? '.' : '。')
  }
  const burst = burstAction()
  let loop: string
  switch (play.outputSystem) {
    case 'attribute_anomaly':
      if (order.includes('agent-velina')) {
        loop = en
          ? 'Keep Wind Anomaly active. At two Windbite stacks, use the next Vortex to trigger the larger whirlwind and hit a tinted target.'
          : '维持风异常。维琳娜有2点风蚀时，用下一次乱流召唤广域气旋，命中浸染目标触发赋彩。'
        break
      }
      loop = anomaly
        ? en
          ? 'Watch both gauges. If the elements differ, let ' +
            playerFacingAgentLabel(anomaly.agentId) +
            ' and ' +
            name +
            ' alternate procs for Disorder.'
          : '盯住异常槽，属性不同时让' +
            playerFacingAgentLabel(anomaly.agentId) +
            '和' +
            name +
            '错开触发，打出紊乱。'
        : en
          ? 'Keep building Anomaly with ' + name + '. Refresh team effects between procs.'
          : name + '持续积蓄异常，触发后趁下一轮起步补队友效果。'
      break
    case 'aftershock':
      loop = en
        ? 'Keep attacks connecting. Refresh the off-field trigger when follow-ups stop.'
        : '保持攻击命中，追加攻击断档时切回队友补启动条件。'
      break
    case 'rupture':
      loop = en
        ? 'Prepare the next enhanced combo while waiting for the burst window. Refresh buffs before spending resources.'
        : '空档期先蓄好下一套强化连段，爆发前补齐增益再集中消耗资源。'
      break
    case 'sharp':
      loop = en
        ? 'Use parries between combos. Save the enhanced string until team effects are active.'
        : '连段间穿插招架，等队友效果就位再交强化连段。'
      break
    default:
      loop = stun
        ? en
          ? 'When ' +
            partner +
            ' nearly fills Daze, prepare ' +
            name +
            ' to attack as soon as Stun begins.'
          : partner + '快打满失衡时，给' + name + '存好资源，失衡一开就接输出。'
        : en
          ? 'Rotate teammates back in when their effects expire, then return to ' + name + '.'
          : '队友效果快结束时再切回补一次，随后交还' + name + '。'
  }
  return { opening: join([opener]), handoff: join(setup), burst, loop }
}
