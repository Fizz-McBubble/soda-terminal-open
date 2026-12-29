import { additionalWorkerImports } from './workerStaticImports'
import { describe, expect, it } from 'vitest'
import { runInNewContext } from 'node:vm'
import { gzipSync } from 'node:zlib'
import startupManifests from '../src/gameDataPacks/generated/bundledInitializationManifests.json'
import teamScores from '../src/gameDataPacks/generated/graduated-team-scores.v1.json'
import preparedBoxStartup from '../src/gameDataPacks/generated/box-startup-prepared.v1.json'
import { packPreparedTemplates } from './boxStartupIndexAliases'
import encyclopedia from '../src/gameDataPacks/data/current-encyclopedia-display.3.3.json'
import qualification from '../src/gameDataPacks/data/reviewed-planning-event-set32.v1.json'
import { reviewedPlanningEventSetIdentity32 } from '../src/gameDataPacks/reviewedPlanningEventSetIdentity32'
import { stableContentHash, validateManifest } from '../src/gameDataPacks/types'
import {
  teamScoreRuntimeModule,
  startupManifestModule,
  slimWorkerEncyclopediaPayload,
  slimWorkerPlanningEventSetIdentityPayload,
  slimWorkerPlanningEventSetQualificationPayload,
} from './catalogCodeSplitting'

it('preserves all startup manifests byte for byte before the database checks them', () => {
  const before = JSON.stringify(startupManifests)
  const source = startupManifestModule(startupManifests)
  const decoded = runInNewContext(source.replace('export default data;', 'data;'))
  expect(JSON.stringify(decoded)).toBe(before)
  expect(JSON.stringify(startupManifests)).toBe(before)
  expect(decoded.packs).toHaveLength(8)
  expect(decoded.packs.every((pack: unknown) => validateManifest(pack).success)).toBe(true)
  expect(Buffer.byteLength(source)).toBeLessThan(Buffer.byteLength(before) / 3)
  expect(gzipSync(source).length).toBeLessThan(gzipSync(before).length * 0.7)
})

it('keeps repeated values and nullable fields in order without sharing mutable rows', () => {
  const row = { source: 'same source across packs'.repeat(8), note: null, meta: { count: 1 } }
  const input = {
    packs: [
      { coverage: [row, row], missing: [] },
      { coverage: [], missing: [{ ...row, note: 'missing' }, row] },
    ],
  }
  const source = startupManifestModule(input)
  const decoded = runInNewContext(source.replace('export default data;', 'data;'))
  expect(JSON.stringify(decoded)).toBe(JSON.stringify(input))
  const first = decoded.packs[0].coverage[0]
  first.meta.count = 2
  first.source = 'changed'
  expect(decoded.packs[0].coverage[1]).toEqual(row)
  expect(decoded.packs[1].missing[1]).toEqual(row)
})

it('rejects inconsistent fields instead of dropping part of a startup record', () => {
  const pack = { coverage: [{ name: 'one' }], missing: [{ name: 'two', extra: 1 }] }
  expect(() => startupManifestModule({ packs: [pack] })).toThrow(/manifest fields/)
})

it('preserves every rating field, row and ordered default without the offline settlement receipt', () => {
  const { reviewedSettlement, ...expected } = teamScores
  expect(reviewedSettlement).toBeDefined()
  const actual = runInNewContext(teamScoreRuntimeModule(teamScores).replace('export default ', ''))
  expect(JSON.stringify(actual) === JSON.stringify(expected)).toBe(true)
})

describe('workerRuntimePayloadSlimming payload projections', () => {
  it('round-trips every prepared BOX ranking and Bangboo row in the public Worker payload', () => {
    const packed = packPreparedTemplates(preparedBoxStartup)!
    const original = JSON.stringify(preparedBoxStartup)
    expect(Buffer.byteLength(packed)).toBeLessThan(Buffer.byteLength(original) / 3)
    const restored = runInNewContext(
      packed.replace('export default', 'result ='),
      {},
    ) as typeof preparedBoxStartup
    expect(JSON.stringify(restored.templates)).toBe(JSON.stringify(preparedBoxStartup.templates))
    expect(restored).toEqual(preparedBoxStartup)
    expect(packPreparedTemplates({ templates: [{ rank: 1 }, null] })).toBeNull()
  })

  it('retains every pin field read by calculation guards while shrinking encyclopedia >99%', () => {
    const rawBytes = Buffer.byteLength(JSON.stringify(encyclopedia))
    const slim = slimWorkerEncyclopediaPayload(encyclopedia as unknown as Record<string, unknown>)
    const slimBytes = Buffer.byteLength(JSON.stringify(slim))
    expect(slimBytes).toBeLessThan(10_000)
    if ('projection' in encyclopedia) {
      expect(encyclopedia.projection).toBe('calculation-pins/v1')
      expect(encyclopedia.agents).toHaveLength(5)
      expect(rawBytes).toBeLessThan(2_000)
      expect(slimWorkerEncyclopediaPayload(slim)).toEqual(slim)
    } else {
      expect(slimBytes / rawBytes).toBeLessThan(0.01)
    }

    for (const id of ['agent-lycaon', 'agent-cissia', 'agent-astra', 'agent-rina', 'agent-seed']) {
      const fullRow = encyclopedia.agents.find((row) => row.stableId === id)
      const slimRow = slim.agents.find((row) => row.stableId === id)
      expect(slimRow?.source.sha256).toBe(fullRow?.source.sha256)
    }
    const astra = slim.agents.find((row) => row.stableId === 'agent-astra') as
      | {
          core?: { level: number; effects: { description: string }[] }[]
          skills?: { effects: { name: string; description: string }[] }[]
        }
      | undefined
    const coreDesc = astra?.core?.find((row) => row.level === 7)?.effects[0]?.description ?? ''
    const chordDesc =
      astra?.skills?.flatMap((row) => row.effects).find((row) => row.name === '和弦')
        ?.description ?? ''
    const finaleDesc =
      astra?.skills?.flatMap((row) => row.effects).find((row) => row.name === '普通攻击：终曲')
        ?.description ?? ''
    expect(coreDesc).toContain('耀嘉音和入场角色的攻击力提升')
    expect(coreDesc).toContain('持续20秒')
    expect(chordDesc).toContain('消耗25点能量')
    expect(finaleDesc).toContain('对自身施加')
  })

  it('produces byte-identical reviewedPlanningEventSetIdentity32 hashes while shrinking >95%', () => {
    const rawBytes = Buffer.byteLength(JSON.stringify(qualification))
    const slim = slimWorkerPlanningEventSetIdentityPayload(
      qualification as unknown as Record<string, unknown>,
    )
    const slimBytes = Buffer.byteLength(JSON.stringify(slim))
    expect(slimBytes).toBeLessThan(rawBytes * 0.05)
    expect({
      contract: 'soda-reviewed-planning-event-set32/v1',
      qualificationId: slim.qualificationId,
      gameVersion: slim.gameVersion,
      semanticIdentityHash: slim.semanticIdentityHash,
      scopeHash: stableContentHash(slim.scope),
      regressionHash: stableContentHash(slim.regression),
    }).toEqual(reviewedPlanningEventSetIdentity32)
  })

  it('retains every capsuleSchema field for reviewedPlanningEventSet32 while shrinking >99%', () => {
    const rawBytes = Buffer.byteLength(JSON.stringify(qualification))
    const slim = slimWorkerPlanningEventSetQualificationPayload(
      qualification as unknown as Record<string, unknown>,
    )
    const slimBytes = Buffer.byteLength(JSON.stringify(slim))
    expect(slimBytes).toBeLessThan(12_000)
    expect(slimBytes / rawBytes).toBeLessThan(0.01)
    expect(slim.schema).toBe(qualification.schema)
    expect(slim.qualificationId).toBe(qualification.qualificationId)
    expect(slim.semanticIdentityHash).toBe(qualification.semanticIdentityHash)
    expect(slim.ready).toBe(true)
    expect(slim.scope).toEqual(qualification.scope)
    expect(slim.records).toHaveLength(qualification.records.length)
    for (let i = 0; i < qualification.records.length; i += 1) {
      expect(slim.records[i]).toEqual({
        record: {
          entity_id: qualification.records[i].record.entity_id,
          event_id: qualification.records[i].record.event_id,
          formula_family: qualification.records[i].record.formula_family,
          capability: qualification.records[i].record.capability,
        },
        verification: {
          ready: qualification.records[i].verification.ready,
        },
      })
    }
  })
})

it('only promotes large static dependencies of this worker entry, once and without cycles', () => {
  const large = { data: { renderedLength: 110000 } }
  const graph = {
    entry: { imports: ['direct'], modules: {} },
    direct: {
      imports: ['entry', 'small', 'table', 'external'],
      modules: large,
    },
    small: { imports: ['table', 'other'], modules: {} },
    table: { imports: ['direct'], modules: large },
    other: { imports: [], modules: large },
    lazy: { imports: [], modules: large },
  }
  expect(additionalWorkerImports('entry', graph)).toEqual(['table', 'other'])
})
