import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { saveAccountPlanningDraft } from '../accounts/planningDrafts'
import { contentHash } from '../application/contentHash'
import { quickReadGameOrder } from '../domain/discOrdering'
import {
  confirmAssetQuickReadImport,
  prepareAssetQuickReadImport,
  removeSavedAssetQuickReadRecovery,
  restoreAssetQuickReadImport,
} from './accountImport'
import { accountId, candidate, storedDisc } from './accountImport.fixtures'
import { registerAccountImportTransactionsFixture } from './accountImportTransactionsFixture'

describe('asset quick read full_sync dismantled disc removal and mark preservation', () => {
  const fixture = registerAccountImportTransactionsFixture()

  function ordinary(id: string, source = 'asset-quick-read:770001') {
    return { ...storedDisc(id, source), favorite: false, tags: [] }
  }

  it('reuses a real scan sequence on refresh and restores its previous source after rollback', async () => {
    const { db, apply, facts } = fixture
    const before = ordinary('observed', 'sha256:' + 'e'.repeat(64) + ':0001')
    before.importBatchId = 'scan-synthetic'
    before.importSource!.adapter = 'soda-terminal-scan-staging'
    await db.accountDriveDiscs.put(before)
    const file = candidate()
    file.agents[0]!.equippedSourceIds = []
    const result = await apply(file)
    const row = await db.accountDriveDiscs.get(before.scopedId)
    expect(row?.importSource).toMatchObject({
      adapter: 'asset-quick-read',
      equippedAtRead: false,
      scanSequence: 1,
    })
    const { createAccountBackup } = await import('../accounts/backup')
    const backup = await createAccountBackup(accountId, db)
    expect(backup.data.driveDiscs[0]?.importSource).toMatchObject({
      equippedAtRead: false,
      scanSequence: 1,
    })
    await restoreAssetQuickReadImport(accountId, result.recoveryKey, 'restore_asset_quick_read', db)
    expect((await facts()).discs.find((d) => d.id === before.id)).toEqual(before)
  }, 15000)

  it('only proposes removing stale discs for a live, continuous inventory and honours opt-out', async () => {
    const { db, apply, facts } = fixture
    const first = candidate()
    await apply(first)
    await db.accountDriveDiscs.put(ordinary('absent'))
    const next = candidate()
    next.capturedAt = new Date(Date.parse(first.capturedAt) + 1000).toISOString()
    next.discs.source.capturedAt = next.capturedAt
    next.snapshotSha256 = 'b'.repeat(64)
    const before = await facts()
    const file = await prepareAssetQuickReadImport(accountId, next, db)
    const live = await prepareAssetQuickReadImport(accountId, next, db, { syncMode: 'live' })
    expect(file.syncMode).toBe('merge_only')
    expect(live.syncMode).toBe('full_sync')
    expect(live.summary.removedDiscs).toBe(1)
    expect(await facts()).toEqual(before)
    const keep = await prepareAssetQuickReadImport(accountId, next, db, { syncMode: 'merge_only' })
    expect(keep.next.discs.some((d) => d.id === 'absent')).toBe(true)
    await expect(
      confirmAssetQuickReadImport(
        next,
        live,
        {
          accountId,
          snapshotSha256: next.snapshotSha256,
          sameGameAccountAndCounts: true,
          syncMode: 'merge_only',
        },
        db,
      ),
    ).rejects.toMatchObject({ diagnosticCode: 'import_scope_changed' })
    expect(await facts()).toEqual(before)
  })

  it('updates one enhanced physical disc in place and restores the player annotations', async () => {
    const { db, apply } = fixture
    await apply()
    const discs = () => db.accountDriveDiscs.where('accountId').equals(accountId).toArray()
    const [original] = await discs()
    const annotated = { ...original!, favorite: true, tags: ['保留'] }
    await db.accountDriveDiscs.put(annotated)
    const next = candidate()
    next.capturedAt = new Date(Date.parse(next.capturedAt) + 1000).toISOString()
    next.discs.source.capturedAt = next.capturedAt
    next.snapshotSha256 = 'c'.repeat(64)
    const upgraded = next.discs.discs[0]!
    upgraded.level = 3
    upgraded.subStats.push({ stat: 'crit_dmg', value: 4.8, upgrades: 0 })
    const plan = await prepareAssetQuickReadImport(accountId, next, db, { syncMode: 'live' })
    // No unchanged panel remains to prove inventory continuity. We can still
    // update an exact instance in merge mode without offering removals.
    expect(plan.syncMode).toBe('merge_only')
    expect(plan.summary).toMatchObject({ newDiscs: 0, removedDiscs: 0 })
    expect(await discs()).toEqual([annotated])
    const receipt = await confirmAssetQuickReadImport(
      next,
      plan,
      {
        accountId,
        snapshotSha256: next.snapshotSha256,
        sameGameAccountAndCounts: true,
        syncMode: plan.syncMode,
      },
      db,
    )
    expect(receipt.recap.upgradedSDiscs).toBe(1)
    expect(await discs()).toMatchObject([
      { id: annotated.id, level: 3, subStats: upgraded.subStats, favorite: true, tags: ['保留'] },
    ])
    await restoreAssetQuickReadImport(
      accountId,
      receipt.recoveryKey,
      'restore_asset_quick_read',
      db,
    )
    expect(await discs()).toEqual([annotated])
  })

  it('never interprets an empty disc observation as an empty warehouse', async () => {
    const { db } = fixture
    await db.accountDriveDiscs.put(ordinary('absent'))
    const incoming = candidate()
    incoming.discs.discs = []
    incoming.agents[0]!.equippedSourceIds = []
    incoming.counts.discs = incoming.counts.sDiscs = 0
    const plan = await prepareAssetQuickReadImport(accountId, incoming, db, {
      syncMode: 'full_sync',
    })
    expect(plan.removedDiscScopedIds).toEqual([])
    expect(plan.summary.removableDiscs).toBe(0)
    expect(plan.next.discs.map((disc) => disc.id)).toContain('absent')
  })

  it('keeps protected, newer, other-source and non-S discs even for a mixed-rarity snapshot', async () => {
    const { db } = fixture
    const incoming = candidate()
    incoming.discs.discs.push({
      ...incoming.discs.discs[0]!,
      rarity: 'A',
      slot: 2,
      sourceId: 'asset-quick-read:880002',
      mainStat: 'atk_flat',
      subStats: [
        { stat: 'hp_flat', value: 79, upgrades: 0 },
        { stat: 'crit_rate', value: 1.6, upgrades: 0 },
      ],
    })
    incoming.counts.discs++
    const recent = ordinary('newer')
    recent.updatedAt = '2026-10-11T00:00:00Z'
    const old = [
      recent,
      { ...ordinary('tagged', 'asset-quick-read:770002'), tags: ['自用'] },
      { ...ordinary('starred', 'asset-quick-read:770003'), favorite: true },
      { ...ordinary('lower', 'asset-quick-read:770004'), rarity: 'B' as const },
      { ...ordinary('scan', 'scanner:12'), level: 3 },
    ]
    await db.accountDriveDiscs.bulkPut(old)
    const plan = await prepareAssetQuickReadImport(accountId, incoming, db, {
      syncMode: 'full_sync',
    })
    expect(plan.summary.removableDiscs).toBe(0)
    expect(plan.summary.retainedDiscs).toBe(old.length)
  })

  it('does not remove a disc newly referenced by a plan after preview', async () => {
    const { db, planningInput, facts } = fixture
    await db.accountDriveDiscs.put(ordinary('planned'))
    const incoming = candidate()
    const plan = await prepareAssetQuickReadImport(accountId, incoming, db, {
      syncMode: 'full_sync',
    })
    expect(plan.summary.removedDiscs).toBe(1)
    await saveAccountPlanningDraft(accountId, planningInput('late', ['planned']), db)
    const before = await facts()
    await expect(
      confirmAssetQuickReadImport(
        incoming,
        plan,
        {
          accountId,
          snapshotSha256: incoming.snapshotSha256,
          sameGameAccountAndCounts: true,
          syncMode: 'full_sync',
        },
        db,
      ),
    ).rejects.toMatchObject({ diagnosticCode: 'import_account_changed' })
    expect(await facts()).toEqual(before)
  })

  it('removes dismantled S-rank discs in full_sync, cleans dangling equipped refs, preserves A/B discs, and restores exact order & undo', async () => {
    const { db, facts, patchAgent } = fixture
    const dismantled = ordinary('dismantled-s')
    const keptA = { ...storedDisc('kept-a', 'legacy-a'), rarity: 'A' as const }
    await db.accountDriveDiscs.bulkPut([dismantled, keptA])
    await patchAgent({ equippedDiscIds: [dismantled.id] })
    const before = await facts()

    const incoming = candidate()
    incoming.protocolVersion = '3.4'
    incoming.gameMarks = { 'asset-quick-read:880001': 'locked' }

    const plan = await prepareAssetQuickReadImport(accountId, incoming, db, {
      syncMode: 'full_sync',
    })
    expect(plan.syncMode).toBe('full_sync')
    expect(plan.summary).toMatchObject({
      observedDiscs: 1,
      newDiscs: 1,
      removedDiscs: 1,
      removableDiscs: 1,
      retainedDiscs: 1,
    })

    const receipt = await confirmAssetQuickReadImport(
      incoming,
      plan,
      {
        accountId,
        snapshotSha256: incoming.snapshotSha256,
        sameGameAccountAndCounts: true,
        syncMode: 'full_sync',
      },
      db,
    )
    expect(receipt.removedDiscs).toBe(1)
    expect(receipt.totalDiscs).toBe(2)
    expect(receipt.recap.removedSDiscs).toBe(1)
    expect(receipt.recap.hasMeaningfulChanges).toBe(true)

    const afterDiscs = await db.accountDriveDiscs.where('accountId').equals(accountId).toArray()
    expect(afterDiscs.map((d) => d.id).sort()).toEqual(['asset-disc-880001', 'kept-a'])
    const sDiscs = afterDiscs.filter((d) => d.rarity === 'S')
    expect(
      quickReadGameOrder(sDiscs, (d) => ({
        setId: d.setId,
        slot: d.slot,
        level: d.level,
        rarity: d.rarity,
        importBatchId: d.importBatchId,
        importSource: d.importSource,
        equipped: false,
      })),
    ).toHaveLength(1)

    const updatedRoster = await db.accountRosters.get(accountId)
    const updatedAgent = updatedRoster?.roster.agents.find((a) =>
      a.equippedDiscIds?.includes(dismantled.id),
    )
    expect(updatedAgent).toBeUndefined()

    // Removing the recovery copy must preserve gameMark observations via the mark cache.
    const { loadGameMarks } = await import('../pages/warehouseMarkScan')
    expect((await loadGameMarks(accountId, sDiscs, db))?.get('asset-disc-880001')).toBe('locked')

    await restoreAssetQuickReadImport(
      accountId,
      receipt.recoveryKey,
      'restore_asset_quick_read',
      db,
    )
    expect((await facts()).discs.map((d) => d.id).sort()).toEqual(
      before.discs.map((d) => d.id).sort(),
    )
  }, 15000)

  it('preserves gameMark cache in settings when user removes a Quick Read recovery copy', async () => {
    const { db } = fixture
    const incoming = candidate()
    incoming.protocolVersion = '3.4'
    incoming.gameMarks = { 'asset-quick-read:880001': 'discarded' }
    const plan = await prepareAssetQuickReadImport(accountId, incoming, db, {
      syncMode: 'full_sync',
    })
    const receipt = await confirmAssetQuickReadImport(
      incoming,
      plan,
      {
        accountId,
        snapshotSha256: incoming.snapshotSha256,
        sameGameAccountAndCounts: true,
        syncMode: 'full_sync',
      },
      db,
    )
    const savedRow = await db.accountPreferences.get(`${accountId}:${receipt.recoveryKey}`)
    expect(savedRow).toBeDefined()
    await removeSavedAssetQuickReadRecovery(
      accountId,
      receipt.recoveryKey,
      contentHash(savedRow!.value),
      'downloaded_and_keep_external_copy',
      db,
    )
    const discs = await db.accountDriveDiscs.where('accountId').equals(accountId).toArray()
    const { loadGameMarks } = await import('../pages/warehouseMarkScan')
    expect((await loadGameMarks(accountId, discs, db))?.get('asset-disc-880001')).toBe('discarded')
  }, 15000)
})
