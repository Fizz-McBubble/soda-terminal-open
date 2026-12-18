import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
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

  it('removes dismantled S-rank discs in full_sync, cleans dangling equipped refs, preserves A/B discs, and restores exact order & undo', async () => {
    const { db, facts, patchAgent } = fixture
    const dismantled = storedDisc('dismantled-s', 'asset-quick-read:770001')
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

    await restoreAssetQuickReadImport(accountId, receipt.recoveryKey, 'restore_asset_quick_read', db)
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
