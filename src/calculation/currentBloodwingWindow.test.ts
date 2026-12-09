import { describe, expect, it } from 'vitest'
import { getCurrentAgentEventContract } from './currentAgentMechanicContracts'
import { compileCurrentDriveDiscPlanningEffects } from './currentDriveDiscPlanningEffects'
import { createLevel60NeutralEffectRuntimeMember } from './currentPlanningEffectDomain'
import { currentNormalizedPlanningBaseline } from './currentNormalizedPlanningBaseline'
import { evaluateSourceBackedPlanningTeamDps } from './currentPlanningTeamDpsRuntime'
import { matchesEventScope } from './currentPlanningDamageModifiers'
import type { PlanningEventOccurrenceState32 } from './planningEventOccurrenceState32'

const memberIds = ['agent-sunbringer', 'agent-roxy', 'agent-lycaon'] as const
const [sun, roxy, lycaon] = memberIds
const event = (
  id: string,
  select: (row: { actionId: string; formulaFamily?: string }) => boolean,
) => getCurrentAgentEventContract(id)!.eventContract.events.find(select)!
const sharp = event(sun, (row) => row.formulaFamily === 'sharp_damage')
const ex = event(roxy, (row) => row.actionId.startsWith('EXSpecialAttack'))
const chain = event(lycaon, (row) => row.actionId.startsWith('ChainAttack'))

function fixture({
  monument = true,
  bloodwing = true,
  critRate = 0.5,
}: {
  monument?: boolean
  bloodwing?: boolean
  critRate?: number
} = {}) {
  const members = memberIds.map((id) => {
    const member = createLevel60NeutralEffectRuntimeMember(id)
    return {
      ...member,
      finalStats: {
        ...member.finalStats,
        crit_: id === sun ? 0.75 : critRate,
        lacerationDamage: 0.5,
      },
    }
  })
  const discEffects = compileCurrentDriveDiscPlanningEffects({
    members,
    loadouts: memberIds.map((agentId) => ({
      agentId,
      discs: (agentId === sun ? monument : bloodwing)
        ? Array.from({ length: 4 }, () => ({ setId: agentId === sun ? 'set-34300' : 'set-34400' }))
        : [],
    })),
  })
  expect(discEffects.status).toBe('supported')
  const occurrence = (
    ownerAgentId: string,
    eventId: string,
    atSeconds: number,
    castAt?: number,
  ): PlanningEventOccurrenceState32 => ({
    occurrenceId: String(atSeconds),
    ownerAgentId,
    eventId,
    atSeconds,
    referencesByAgentId: {},
    commonAnomalyObservations: [],
    sourceRefs: ['test:declared-event-order'],
    ...(castAt !== undefined
      ? { bloodwingCast: { atSeconds: castAt, combatCritRateDelta: 0 } }
      : {}),
  })
  const occurrences = [
    occurrence(sun, sharp.eventId, 1),
    occurrence(roxy, ex.eventId, 3, 2),
    occurrence(sun, sharp.eventId, 5),
    occurrence(lycaon, chain.eventId, 13, 12),
    occurrence(sun, sharp.eventId, 28),
    occurrence(sun, sharp.eventId, 36.9),
    occurrence(sun, sharp.eventId, 37),
  ]
  return {
    memberIds,
    members,
    baseline: { ...currentNormalizedPlanningBaseline, declaredDurationSeconds: 45 },
    equipmentModifierBuckets: discEffects.buckets,
    eventSchedule32: {
      occurrences,
      sourceFingerprint: 'test:two-set-catalog',
      declarationFingerprint: 'test:casts-and-hits',
    },
    eventUsages: [
      { ownerAgentId: sun, eventId: sharp.eventId, occurrenceCount: 5 },
      { ownerAgentId: roxy, eventId: ex.eventId, occurrenceCount: 1 },
      { ownerAgentId: lycaon, eventId: chain.eventId, occurrenceCount: 1 },
    ].map((usage) => ({ ...usage, skillLevel: 1, evidenceRefs: ['test:events'] })),
  }
}

describe('3.4 drive disc combat consumers', () => {
  it('limits Monument defense ignore to the wearer and Fire Sharp formula', () => {
    const { equipmentModifierBuckets } = fixture()
    const defense = equipmentModifierBuckets.find(
      (bucket) => bucket.application === 'defense_ignore',
    )!
    expect(defense.recipientAgentIds).toEqual([sun])
    expect(defense.value).toBe(0.2)
    expect(matchesEventScope(defense, sharp, 'fire')).toBe(true)
    expect(matchesEventScope(defense, sharp, 'ether')).toBe(false)
    expect(
      matchesEventScope(defense, { ...sharp, formulaFamily: 'standard_direct_damage' }, 'fire'),
    ).toBe(false)
  })

  it('settles both sets, refreshes a single party buff and stops exactly at expiry', () => {
    function run(input: ReturnType<typeof fixture>) {
      const result = evaluateSourceBackedPlanningTeamDps(input)
      expect(result.status, result.status === 'unsupported' ? result.blockers.join('; ') : '').toBe(
        'supported',
      )
      return 'eventResults' in result ? result.eventResults : []
    }
    const full = run(fixture())
    const below = run(fixture({ critRate: 0.499 }))
    const noSets = run(fixture({ monument: false, bloodwing: false }))
    const damage = (rows: typeof full, time: number) =>
      rows.find((row) => row.atSeconds === time)!.totalDamage
    expect(damage(full, 1)).toBeGreaterThan(damage(noSets, 1))
    expect(damage(full, 5) / damage(full, 1)).toBeCloseTo(1.08, 10)
    expect(damage(full, 28) / damage(full, 1)).toBeCloseTo(1.08, 10)
    expect(damage(full, 36.9) / damage(full, 1)).toBeCloseTo(1.08, 10)
    expect(damage(full, 37)).toBe(damage(full, 1))
    expect(damage(below, 5)).toBe(damage(below, 1))
  })
})
