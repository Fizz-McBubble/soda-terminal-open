import { dynamicRecommendableInventory } from '../../optimizer/teamDynamicDomain'
import { absoluteDiscRetentionCatalog } from '../../warehouse/absoluteDiscRetentionCatalog'
import { publicAssetCatalog } from '../../application/publicAssetCatalog'
import { describe, expect, it } from 'vitest'
import { driveDiscSchema } from '../../domain/schemas'
import { scheduledAgents } from './scheduledAgents'
import {
  fitTrial,
  trialDiscRules,
  trialInventory,
  trialPresets,
  type TrialMember,
  type TrialRoster,
} from './teamTrialFit'

const kafka = scheduledAgents({ query: 'kafka' })[0]!
const preset = trialPresets(kafka)[0]!
const engine = { engineId: 'wengine-14165', copyId: 'engine-1', level: 60, refinement: 1 }
const roster: TrialRoster = {
  agents: [
    { agentId: 'agent-vivian', owned: true, equippedDiscIds: ['0-1'], wEngineCopyId: 'engine-1' },
    { agentId: 'agent-yuzuha', owned: true },
    { agentId: 'agent-yanagi', owned: false },
  ],
  wEngines: [engine],
}
const team: TrialMember[] = [
  { agentId: kafka.stableId, preference: preset },
  { agentId: 'agent-vivian', preference: {} },
  { agentId: 'agent-yuzuha', preference: {} },
]
const discs = ['set-freedom-blues', 'set-chaos-jazz', 'set-swing-jazz'].flatMap((set, i) =>
  [
    'hp_flat',
    'atk_flat',
    'def_flat',
    'anomaly_proficiency',
    ['electric_dmg', 'ether_dmg', 'atk_percent'][i],
    'energy_regen',
  ].map((mainStat, index) =>
    driveDiscSchema.parse({
      id: i + '-' + (index + 1),
      createdAt: '2026-12-24T00:00:00Z',
      updatedAt: '2026-12-24T00:00:00Z',
      dataVersion: '3.4',
      slot: index + 1,
      rarity: 'S',
      level: 0,
      mainStat,
      subStats: [
        { stat: 'def_percent', value: 4.8, upgrades: 0 },
        { stat: 'crit_rate', value: 2.4, upgrades: 0 },
        { stat: 'crit_dmg', value: 4.8, upgrades: 0 },
      ],
      setId: index < 4 ? set : 'set-moonlight-lullaby',
    }),
  ),
)
const data = trialInventory({ discs, roster })
describe('roster-free trial of an upcoming agent in a real inventory layout', () => {
  it('only accepts the pinned source and verified presets', () => {
    expect(preset).toEqual({
      sets: ['set-freedom-blues', 'set-moonlight-lullaby'],
      mainStats: { 4: ['anomaly_proficiency'], 5: ['electric_dmg'], 6: ['energy_regen'] },
    })
    expect(trialPresets(kafka)[1]?.sets).toEqual(['set-chaos-jazz', 'set-swing-jazz'])
    expect(trialPresets({ ...kafka, rawSha256: 'changed' })).toEqual([])
    expect(data.agents.map((a) => a.stableId).sort()).toEqual(['agent-vivian', 'agent-yuzuha'])
    for (const agentId of ['agent-yanagi', 'agent-vivian', kafka.stableId])
      expect(
        fitTrial(kafka, [team[0]!, team[1]!, { agentId, preference: {} }], data, false).kind,
      ).toBe('members')
  })
  it('uses eighteen distinct physical discs without scoring or mutating the original inventory', () => {
    const before = JSON.stringify({ discs, roster, team })
    const result = fitTrial(kafka, team, data, false)
    if (result.kind !== 'ready') throw Error(result.kind)
    const ids = result.selected.flatMap((row) => row.discs.map((d) => d.disc.id))
    expect(new Set(ids).size).toBe(18)
    expect(
      result.selected.find((m) => m.agentId === kafka.stableId)?.discs.map((d) => d.disc.id),
    ).toContain('0-1')
    expect(data.wearers.get('0-1')).toBe('agent-vivian')
    expect(result.selected[0]).not.toHaveProperty('panelObjective')
    expect(fitTrial(kafka, team, data, true)).toMatchObject({
      kind: 'shortage',
      shortage: { kind: 'slot', slot: 1 },
    })
    expect(JSON.stringify({ discs, roster, team })).toEqual(before)
  })
  it('never fills a missing slot with ambiguous, low-rarity or unknown inventory', () => {
    const d = discs[17]!
    const partial = trialInventory({
      roster,
      discs: [
        ...discs,
        d,
        { ...d, id: 'a', rarity: 'A' },
        { ...d, id: 'b', rarity: 'B' },
        { ...d, id: 'x', setId: 'unknown' },
      ],
    })
    expect(fitTrial(kafka, team, partial, false)).toMatchObject({
      kind: 'shortage',
      shortage: { kind: 'slot', slot: 6, required: 3, available: 2 },
    })
    const wrong = trialInventory({
      roster,
      discs: discs.filter((d) => d.mainStat !== 'electric_dmg'),
    })
    expect(fitTrial(kafka, team, wrong, false)).toMatchObject({
      kind: 'shortage',
      shortage: { slot: 5, available: 0 },
    })
  })
  it('accepts a mixed three-pair setup and excludes an invalid physical record', () => {
    const mixed: TrialMember = {
      agentId: kafka.stableId,
      preference: {
        sets: ['set-freedom-blues', 'set-chaos-jazz', 'set-moonlight-lullaby'],
        mainStats: preset.mainStats,
      },
    }
    const result = fitTrial(kafka, [mixed, ...team.slice(1)], data, false)
    if (result.kind !== 'ready') throw Error(result.kind)
    const picked = result.selected.find((row) => row.agentId === kafka.stableId)!.discs
    for (const set of mixed.preference.sets!)
      expect(picked.filter((row) => row.disc.setId === set)).toHaveLength(2)
    const invalid = trialInventory({
      roster,
      discs: [{ ...discs[0]!, subStats: [] }, ...discs.slice(1)],
    })
    expect(fitTrial(kafka, team, invalid, false)).toMatchObject({
      kind: 'shortage',
      shortage: { kind: 'slot', slot: 1 },
    })
  })
  it('reserves compatible engine copies just once, including equipped copies', () => {
    const chosen = team.map((m, i) => (i === 0 ? { ...m, copyId: engine.copyId } : m))
    expect(data.engines[0]?.wearer).toBe('agent-vivian')
    expect(fitTrial(kafka, chosen, data, false).kind).toBe('ready')
    const rebound = [{ ...chosen[0]!, engineId: 'wengine-13008' }, ...chosen.slice(1)]
    expect(fitTrial(kafka, rebound, data, false).kind).toBe('engine')
    expect(
      fitTrial(
        kafka,
        [chosen[0]!, { ...chosen[1]!, copyId: engine.copyId }, chosen[2]!],
        data,
        false,
      ).kind,
    ).toBe('engine')
    expect(
      fitTrial(kafka, [team[0]!, team[1]!, { ...team[2]!, copyId: engine.copyId }], data, false)
        .kind,
    ).toBe('engine')
    expect(
      trialInventory({ discs, roster: { ...roster, wEngines: [engine, engine] } }).engines,
    ).toHaveLength(0)
  })
  it('shares the usual flexible two-piece choices and distinguishes search limits from shortages', () => {
    const choice: TrialMember = {
      ...team[0]!,
      preference: {
        sets: ['set-freedom-blues'],
        secondarySetIds: ['set-moonlight-lullaby', 'set-swing-jazz'],
        mainStats: preset.mainStats,
      },
    }
    expect(fitTrial(kafka, [choice, ...team.slice(1)], data, false).kind).toBe('ready')
    const large = trialInventory({
      roster,
      discs: Array.from({ length: 100 }, (_, i) =>
        discs.map((d) => ({ ...d, id: i + '-' + d.id })),
      ).flat(),
    })
    expect(fitTrial(kafka, team, large, false).kind).toBe('ready')
    expect(fitTrial(kafka, team, large, false, { nodes: 1, evaluations: 1 }).kind).toBe(
      'incomplete',
    )
  })
})

it('selects the same physical S discs as live loadouts across the released catalog', () => {
  const live = absoluteDiscRetentionCatalog.rules
  expect(trialDiscRules).toMatchObject({
    standardRarity: live.standardRarity,
    enhancementInterval: live.enhancementInterval,
    maxSubStats: live.maxSubStats,
    mainStatsBySlot: live.mainStatsBySlot,
    rarities: { S: live.rarities.S },
  })
  const source = publicAssetCatalog.driveDiscSets.flatMap((set) =>
    discs.slice(0, 6).map((d) => ({ ...d, setId: set.stableId, id: set.stableId + '-' + d.id })),
  )
  const broken = [
    { ...discs[0]!, id: 'bad-level', level: 15 },
    { ...discs[0]!, id: 'bad-sub', subStats: [] },
    { ...discs[1]!, id: 'bad-main', mainStat: 'hp_flat' as const },
    { ...discs[2]!, id: 'unknown', rarity: undefined },
    { ...discs[3]!, id: 'other-set', setId: 'unknown' },
    discs[1]!,
    { ...discs[1]!, rarity: 'A' as const },
  ]
  const all = [...source, ...broken]
  const valid = trialInventory({ discs: all, roster }).pool
  expect(valid).toEqual(source)
  expect(valid).toEqual(dynamicRecommendableInventory(all))
})
