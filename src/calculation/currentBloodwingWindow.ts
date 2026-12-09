import { getCurrentAgentEventContract } from './currentAgentMechanicContracts'
import type { SourceBackedEquipmentModifierBucket } from './currentPlanningDamageModifiers'
import type { SourceBackedPlanningTeamDpsInput } from './currentPlanningTeamDpsSchedule32'
import type { PlanningEventSchedule32 } from './planningEventOccurrenceState32'

export const bloodwingWindowSeconds = 25

/** Resolve a party-wide window from sourced casts and the actual equipped candidate. */
export function bindBloodwingWindows(
  input: SourceBackedPlanningTeamDpsInput,
  schedule: PlanningEventSchedule32,
) {
  const unsupported = (reason: string) => ({ status: 'unsupported' as const, blockers: [reason] })
  const byOccurrence = new Map<string, SourceBackedEquipmentModifierBucket[]>()
  const windows: Array<{ start: number; bucket: SourceBackedEquipmentModifierBucket }> = []
  const equipmentFor = (occurrence: PlanningEventSchedule32['occurrences'][number]) =>
    occurrence.equipmentModifierBuckets ?? input.equipmentModifierBuckets ?? []
  for (const occurrence of schedule.occurrences) {
    const cast = occurrence.bloodwingCast
    if (!cast) continue
    const wearer = input.members.find((member) => member.agentId === occurrence.ownerAgentId)
    const contract = getCurrentAgentEventContract(occurrence.ownerAgentId)
    const action = contract?.eventContract.events.find(
      (event) => event.eventId === occurrence.eventId,
    )
    if (
      !wearer ||
      contract?.identity.specialty !== 'stun' ||
      !/^(EXSpecialAttack|ChainAttack)/.test(action?.actionId ?? '') ||
      !Number.isFinite(cast.atSeconds) ||
      cast.atSeconds < 0 ||
      cast.atSeconds > occurrence.atSeconds ||
      !Number.isFinite(cast.combatCritRateDelta) ||
      !occurrence.sourceRefs.length ||
      occurrence.sourceRefs.some((ref) => !ref.trim())
    )
      return unsupported(`赤翼夜曲缺少可核对的击破位施放：${occurrence.occurrenceId}`)
    const equipped = equipmentFor(occurrence).find(
      (bucket) => bucket.requiresBloodwingWindow && bucket.providerAgentId === wearer.agentId,
    )
    const castCritRate = wearer.finalStats.crit_ + cast.combatCritRateDelta
    if (!equipped || !Number.isFinite(castCritRate) || castCritRate < 0.5) continue
    const bucket = { ...equipped }
    delete bucket.requiresBloodwingWindow
    windows.push({
      start: cast.atSeconds,
      bucket: { ...bucket, sourceRefs: [...bucket.sourceRefs, ...occurrence.sourceRefs] },
    })
  }

  if (!windows.length) return { status: 'supported' as const, byOccurrence }

  for (const occurrence of schedule.occurrences) {
    const action = getCurrentAgentEventContract(occurrence.ownerAgentId)?.eventContract.events.find(
      (event) => event.eventId === occurrence.eventId,
    )
    if (action?.formulaFamily !== 'sharp_damage') continue
    const at = occurrence.atSeconds
    const end = at + (occurrence.durationSeconds ?? 0)
    const sorted = windows
      .filter((window) => window.start < end || window.start === at)
      .sort(
        (left, right) =>
          left.start - right.start ||
          left.bucket.providerAgentId.localeCompare(right.bucket.providerAgentId),
      )
    const active = sorted.findLast(
      (window) => window.start <= at && at < window.start + bloodwingWindowSeconds,
    )
    let activeEnd = active ? active.start + bloodwingWindowSeconds : at
    for (const window of sorted) {
      if (window.start <= at) continue
      if (!active || window.start > activeEnd)
        return unsupported(`锐化持续事件必须在赤翼夜曲增益切换处分段：${occurrence.occurrenceId}`)
      activeEnd = window.start + bloodwingWindowSeconds
    }
    if (active && end > activeEnd)
      return unsupported(`锐化持续事件必须在赤翼夜曲增益到期处分段：${occurrence.occurrenceId}`)
    if (active)
      byOccurrence.set(occurrence.occurrenceId, [...equipmentFor(occurrence), active.bucket])
  }
  return { status: 'supported' as const, byOccurrence }
}
