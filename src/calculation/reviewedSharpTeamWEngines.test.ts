import { expect, it } from 'vitest'
import { compileCurrentWEnginePersonalPlanningEffects } from './currentWEnginePersonalPlanningEffects'
import { projectTargetTeamWEngineModifiers } from './targetTeamEquipmentModifierProjection'
import type { WeaponTriggerHistory } from './reviewedSharpTeamWEngines'
import { getCurrentWEngineStaticData } from '../gameDataPacks/currentWEngineStaticCatalog'
import { resolveTargetTeamWEngineRuntime, targetTeamWEngineRuntimeSource } from '../decision/targetTeamPlanningContextInput'

const sun = 'agent-sunbringer',
  robin = 'agent-robin',
  stun = 'agent-koleda'
const dragon = 'wengine-14160',
  star = 'wengine-14166'
const events: WeaponTriggerHistory['events'] = [
  { agentId: sun, atSeconds: 0, kind: 'enter_combat' },
  { agentId: robin, atSeconds: 0, kind: 'apply_shield' },
  { agentId: robin, atSeconds: 5, kind: 'apply_shield' },
  { agentId: robin, atSeconds: 5, kind: 'aftershock' },
  { agentId: robin, atSeconds: 15, kind: 'aftershock' },
  { agentId: sun, atSeconds: 24, kind: 'ex_special' },
  { agentId: stun, atSeconds: 30, kind: 'aftershock' },
  { agentId: stun, atSeconds: 30, kind: 'ex_special' },
]

it.runIf(!!getCurrentWEngineStaticData(dragon))('binds the declared weapon timeline to its members and preserves prepared observations', () => {
  const history = { atSeconds: 30, events }
  const source = targetTeamWEngineRuntimeSource(dragon)!
  const base = {
    memberIds: [sun, stun, robin],
    parameters: { wEngines: [{ agentId: sun, engineId: dragon, level: 60, refinement: 1 }] },
    declarations: [{ ...source, agentId: sun, engineId: dragon, runtime: { weaponTriggerHistory: history } }],
  }
  expect(resolveTargetTeamWEngineRuntime(base)).toMatchObject({
    status: 'supported', runtimeByAgentId: { [sun]: { weaponTriggerHistory: history } },
  })
  expect(resolveTargetTeamWEngineRuntime({ ...base, memberIds: [sun, robin, 'agent-rina'] }).status)
    .toBe('unsupported')
  expect(resolveTargetTeamWEngineRuntime({
    ...base, prepared: { [sun]: { weaponTriggerHistory: { atSeconds: 30, events: [] } } },
  }).status).toBe('unsupported')
})
function project(atSeconds: number, refinement = 1, extra: WeaponTriggerHistory['events'] = []) {
  const weaponTriggerHistory = {
    atSeconds,
    events: [...events, ...extra].filter((event) => event.atSeconds <= atSeconds),
  }
  return projectTargetTeamWEngineModifiers({
    memberIds: [sun, robin, stun],
    selectionScope: 'declared_subset',
    parameters: {
      wEngines: [
        { agentId: sun, engineId: dragon, refinement },
        { agentId: robin, engineId: star, refinement },
      ],
    },
    runtimeByAgentId: { [sun]: { weaponTriggerHistory }, [robin]: { weaponTriggerHistory } },
  })
}
it.runIf(!!getCurrentWEngineStaticData(dragon))(
  'applies the two signature passives to their declared recipients and channels',
  () => {
    const expected = [
      [0.2, 0.2, 0.1, 0.15, 0.085],
      [0.22, 0.23, 0.115, 0.173, 0.098],
      [0.24, 0.26, 0.13, 0.195, 0.11],
      [0.26, 0.29, 0.145, 0.218, 0.123],
      [0.28, 0.32, 0.16, 0.24, 0.136],
    ]
    for (const [index, [crit, fire, sharp, laceration, damage]] of expected.entries()) {
      const result = project(30, index + 1)
      expect(result.status).toBe('supported')
      const rows = result.directRuntime.buckets
      for (const [application, value, attribute] of [
        ['crit_rate', crit, null],
        ['damage_bonus', fire, 'fire'],
        ['sharp_damage_bonus', sharp, 'fire'],
      ])
        expect(rows).toContainEqual(
          expect.objectContaining({
            providerAgentId: sun,
            recipientAgentIds: [sun],
            application,
            attribute,
            value,
          }),
        )
      for (const [application, value] of [
        ['laceration_damage', laceration],
        ['damage_bonus', damage! * 2],
      ] as const) {
        const row = rows.find(
          (item) => item.providerAgentId === robin && item.application === application,
        )
        expect(row?.recipientAgentIds).toEqual([sun, robin, stun])
        expect(row?.value).toBeCloseTo(value!, 10)
      }
      expect(rows.some((row) => row.application === 'crit_damage')).toBe(false)
      expect(result.directRuntime.exclusions).toContainEqual(
        expect.objectContaining({ agentId: robin, reason: 'shield_consumer_unmodeled' }),
      )
    }
  },
)
it.runIf(!!getCurrentWEngineStaticData(dragon))(
  'refreshes, extends or expires each window at its own boundary',
  () => {
    const find = (
      time: number,
      provider: string,
      application: string,
      extra: WeaponTriggerHistory['events'] = [],
    ) =>
      project(time, 1, extra).directRuntime.buckets.find(
        (row) => row.providerAgentId === provider && row.application === application,
      )?.value
    expect(find(34.999, robin, 'laceration_damage')).toBe(0.15)
    expect(find(35, robin, 'laceration_damage')).toBeUndefined()
    expect(find(35, robin, 'damage_bonus')).toBeUndefined()
    expect(
      find(36, robin, 'damage_bonus', [{ agentId: robin, atSeconds: 35, kind: 'aftershock' }]),
    ).toBe(0.085)
    expect(find(48.999, sun, 'sharp_damage_bonus')).toBe(0.1)
    expect(find(49, sun, 'sharp_damage_bonus')).toBeUndefined()
    expect(find(49, sun, 'crit_rate')).toBe(0.2)
  },
)
it.runIf(!!getCurrentWEngineStaticData(dragon))(
  'preserves unknown observations, specialty matching and squad uniqueness',
  () => {
    const personal = (agentId: string, engineId: string, history?: WeaponTriggerHistory) =>
      compileCurrentWEnginePersonalPlanningEffects({
        agentId,
        engineId,
        refinement: 1,
        runtime: { weaponTriggerHistory: history },
      })
    expect(personal(sun, dragon).buckets.map((x) => x.application)).toEqual(['crit_rate'])
    expect(personal(sun, dragon).exclusions).toHaveLength(2)
    expect(personal(sun, dragon, { atSeconds: 0, events: [] }).exclusions).toHaveLength(0)
    expect(personal(robin, dragon).buckets).toHaveLength(0)
    expect(
      personal(sun, dragon, {
        atSeconds: 2,
        events: [{ agentId: sun, atSeconds: 3, kind: 'ex_special' }],
      }).status,
    ).toBe('unsupported')
    const weaponTriggerHistory = { atSeconds: 20, events: events.filter((e) => e.atSeconds <= 20) }
    expect(
      personal(robin, star, weaponTriggerHistory).buckets.map((b) => [
        b.application,
        b.recipientAgentIds,
      ]),
    ).toEqual([
      ['laceration_damage', [robin]],
      ['damage_bonus', [robin]],
    ])
    const two = projectTargetTeamWEngineModifiers({
      memberIds: [sun, robin, 'agent-ben'],
      selectionScope: 'declared_subset',
      parameters: {
        wEngines: [robin, 'agent-ben'].map((agentId) => ({
          agentId,
          engineId: star,
          refinement: 1,
        })),
      },
      runtimeByAgentId: {
        [robin]: { weaponTriggerHistory },
        'agent-ben': { weaponTriggerHistory },
      },
    })
    expect(two.directRuntime.buckets.filter((row) => row.application !== 'shield_percent')).toEqual(
      [],
    )
    expect(two.directRuntime.exclusions).toContainEqual(
      expect.objectContaining({ reasons: ['multiple_starsong_wearers_active_source_unverified'] }),
    )
  },
)
