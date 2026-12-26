import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { exportRosterSnapshot, rosterSnapshotSchema } from '../accounts/publicRosterSnapshot'
import { restoreBackupRoster } from '../accounts/restoreBackupRoster'
import {
  confirmAssetQuickReadImport,
  prepareAssetQuickReadImport,
  restoreAssetQuickReadImport,
} from './accountImport'
import { accountId } from './accountImport.fixtures'
import { registerAccountImportTransactionsFixture } from './accountImportTransactionsFixture'
import { globalSnapshotRegions } from './gameRegion'
import { AssetQuickReadRegionError } from './importErrors'
import { convertAssetSnapshot } from './snapshotAdapter'
import { prepareAssetSnapshotExport } from './snapshotRecovery'
import {
  syntheticAssetSnapshot33,
  syntheticAssetSnapshot34,
} from './syntheticAssetSnapshotTestFixture'

function localFile(region: string) {
  const file = syntheticAssetSnapshot34()
  file.source.requested_game_region = region
  file.source.mode = 'live_copy_only'
  return file
}
const convert = (file: unknown, digest = 'a') =>
  convertAssetSnapshot(file, { snapshotSha256: digest.repeat(64) })

describe('saved regional 3.4 results', () => {
  const fixture = registerAccountImportTransactionsFixture()
  it.each(globalSnapshotRegions)(
    'reviews, merges, backs up and restores a %s file',
    async (region) => {
      const { db, facts, apply } = fixture
      const exported = prepareAssetSnapshotExport(localFile(region))
      expect(exported?.pendingUpdate).toBe(false)
      const result = convert(exported?.snapshot)
      expect(result.issues).toEqual([])
      expect(result.gameRegion).toBe(region)
      expect(result.counts).toMatchObject({ discs: 1, importableAgents: 1, engines: 1 })
      const before = await facts()
      const plan = await prepareAssetQuickReadImport(accountId, result, db)
      expect(plan.syncMode).toBe('merge_only')
      expect(
        (await prepareAssetQuickReadImport(accountId, result, db, { syncMode: 'full_sync' }))
          .syncMode,
      ).toBe('merge_only')
      expect(await facts()).toEqual(before)
      const receipt = await apply(result)
      const after = await facts()
      const roster = after.rosters[0]!.roster
      expect(roster.quickReadRegion).toBe(region)
      const imported = after.discs.filter((disc) => disc.accountId === accountId)
      expect(imported).toHaveLength(1)
      expect(after.discs.filter((disc) => disc.accountId !== accountId)).toEqual(before.discs)
      expect(roster.agents.some((agent) => agent.equippedDiscIds?.includes(imported[0]!.id))).toBe(
        true,
      )
      const backup = rosterSnapshotSchema.parse(exportRosterSnapshot(roster))
      expect(restoreBackupRoster(backup).quickReadRegion).toBe(region)
      const different = convert(localFile(region === 'Asia' ? 'Europe' : 'Asia'), 'b')
      await expect(prepareAssetQuickReadImport(accountId, different, db)).rejects.toMatchObject({
        accountRegion: region,
        fileRegion: region === 'Asia' ? 'Europe' : 'Asia',
      })
      await expect(prepareAssetQuickReadImport(accountId, different, db)).rejects.toThrow(
        AssetQuickReadRegionError,
      )
      await expect(
        prepareAssetQuickReadImport(accountId, convert(syntheticAssetSnapshot34(), 'c'), db),
      ).rejects.toThrow(AssetQuickReadRegionError)
      expect(await facts()).toEqual(after)
      await restoreAssetQuickReadImport(
        accountId,
        receipt.recoveryKey,
        'restore_asset_quick_read',
        db,
      )
      const restored = await facts()
      expect(restored.discs).toEqual(before.discs)
      expect(restored.rosters).toEqual(before.rosters)
    },
  )
  it.each(globalSnapshotRegions)(
    'keeps idle discs separate from worn discs and adds only regular skill bonuses in %s',
    async (region) => {
      const file = localFile(region)
      file.assets.agents[0]!.mindscape = { presence: 'present', value: 6 }
      const second = structuredClone(file.assets.discs[0]!)
      second.uid.value += 1
      file.assets.discs.push(second)
      file.counts.discs = 2
      file.counts.s_discs = 2
      const result = convert(file)
      expect(result.issues).toEqual([])
      await fixture.apply(result)
      const after = await fixture.facts()
      const discs = after.discs.filter((d) => d.accountId === accountId)
      expect(discs).toHaveLength(2)
      const roster = after.rosters.find((r) => r.accountId === accountId)!.roster
      const actor = roster.agents.find((a) => a.equippedDiscIds?.length)
      expect(actor?.equippedDiscIds).toHaveLength(1)
      expect(discs.filter((d) => !actor?.equippedDiscIds?.includes(d.id))).toHaveLength(1)
      expect(actor?.skillLevels).toMatchObject({
        basic: 15,
        dodge: 15,
        special: 15,
        assist: 15,
        chain: 15,
        core: 7,
      })
    },
  )

  it.each([
    [10, 1],
    [10, 2],
    [20, 2],
    [20, 3],
    [30, 3],
    [30, 4],
    [40, 4],
    [40, 5],
    [50, 5],
    [50, 6],
    [60, 6],
  ])('accepts level %i with observed promotion %i', (level, promotion) => {
    const next = localFile('Asia')
    const agent = next.assets.agents[0]!
    agent.level.value = level
    agent.promotion.value = promotion
    const observed = convert(next).agents[0]!
    expect(observed.fields).toMatchObject({ level, ascension: promotion - 1 })
    expect(observed.observedFields).toEqual(expect.arrayContaining(['level', 'ascension']))
  })

  it('keeps confirmed growth but imports valid discs when the observed progression is impossible', async () => {
    const first = localFile('Asia')
    first.assets.agents[0]!.level.value = 40
    first.assets.agents[0]!.promotion.value = 4
    await fixture.apply(convert(first))
    const next = localFile('Asia')
    next.source.capture_started_unix_seconds = first.source.capture_started_unix_seconds + 1
    next.assets.agents[0]!.promotion.value = 3
    next.assets.discs.push(structuredClone(next.assets.discs[0]!))
    next.assets.discs[1]!.uid.value += 1
    next.counts.discs = next.counts.s_discs = 2
    const candidate = convert(next, 'b')
    expect(candidate.importable).toBe(true)
    expect(candidate.retainedObservationAreas).toContain('agents')
    const observed = candidate.agents[0]!.observedFields
    expect(observed).not.toContain('level')
    expect(observed).not.toContain('ascension')
    expect(observed).toContain('skillLevels.basic')
    await fixture.apply(candidate)
    const after = await fixture.facts()
    expect(after.discs.filter((d) => d.accountId === accountId)).toHaveLength(2)
    const saved = after.rosters[0]!.roster.agents.find(
      (agent) => agent.agentId === candidate.agents[0]!.agentId,
    )
    expect(saved).toMatchObject({ level: 40, ascension: 3 })
  })

  it('supports full_sync removal and recovery restore on subsequent live Global captures', async () => {
    const { db, facts } = fixture
    const first = localFile('Asia')
    const dismantled = structuredClone(first.assets.discs[0]!)
    dismantled.uid.value += 1
    first.assets.discs.push(dismantled)
    first.counts.discs = 2
    first.counts.s_discs = 2
    first.source.capture_started_unix_seconds = 1796000000
    await fixture.apply(convert(first, 'a'))
    const afterFirst = await facts()
    expect(afterFirst.discs.filter((d) => d.accountId === accountId)).toHaveLength(2)

    const second = localFile('Asia')
    second.source.capture_started_unix_seconds = 1796003600
    const nextCandidate = convert(second, 'b')
    // Saved file import stays merge_only for Global.
    const filePlan = await prepareAssetQuickReadImport(accountId, nextCandidate, db, {
      syncMode: 'full_sync',
    })
    expect(filePlan.syncMode).toBe('merge_only')
    expect(filePlan.summary.removedDiscs).toBe(0)

    // Live Bridge 1.1.4+ capture reconciles dismantled S discs cleanly and keeps recovery.
    const livePlan = await prepareAssetQuickReadImport(accountId, nextCandidate, db, {
      syncMode: 'live',
      liveCapture: true,
    })
    expect(livePlan.syncMode).toBe('full_sync')
    expect(livePlan.summary.removableDiscs).toBe(1)
    expect(livePlan.summary.removedDiscs).toBe(1)
    const receipt = await confirmAssetQuickReadImport(
      nextCandidate,
      livePlan,
      {
        accountId,
        snapshotSha256: nextCandidate.snapshotSha256,
        sameGameAccountAndCounts: true,
        observedDiscCount: nextCandidate.counts.discs,
        syncMode: 'full_sync',
        liveCapture: true,
      },
      db,
    )
    expect((await facts()).discs.filter((d) => d.accountId === accountId)).toHaveLength(1)
    await restoreAssetQuickReadImport(
      accountId,
      receipt.recoveryKey,
      'restore_asset_quick_read',
      db,
    )
    expect((await facts()).discs.filter((d) => d.accountId === accountId)).toHaveLength(2)
  })

  it('preserves a legacy mainland account with overlapping instance IDs', async () => {
    await fixture.apply(convert(syntheticAssetSnapshot34()))
    const before = await fixture.facts()
    await expect(fixture.apply(convert(localFile('Asia'), 'b'))).rejects.toThrow(
      AssetQuickReadRegionError,
    )
    expect(await fixture.facts()).toEqual(before)
  })
  it('exports pending-adaptation Global snapshots cleanly without dropping region metadata', () => {
    const future = localFile('Asia')
    future.source.protocol_version = '3.5'
    future.source.upstream_commit = 'c'.repeat(40)
    const exported = prepareAssetSnapshotExport(future)
    expect(exported?.pendingUpdate).toBe(true)
    expect(exported?.snapshot.source.requested_game_region).toBe('Asia')
    expect(exported?.snapshot.ready_for_account_import).toBe(false)
  })
  it('rejects wrong region, mode, revision, incomplete and counts-only results', () => {
    const older = syntheticAssetSnapshot33()
    older.source.requested_game_region = 'Asia'
    older.source.mode = 'live_copy_only'
    const file = localFile('Asia')
    for (const invalid of [
      localFile('GLOBAL'),
      localFile('CN'),
      older,
      { ...file, source: { ...file.source, upstream_commit: 'b'.repeat(40) } },
      { ...file, source: { ...file.source, mode: syntheticAssetSnapshot34().source.mode } },
      { ...file, coverage: { ...file.coverage, agent_load_received: false } },
      { ...file, assets: { discs: [], engines: [], agents: [] } },
    ])
      expect(convert(invalid).importable).toBe(false)
  })
})
