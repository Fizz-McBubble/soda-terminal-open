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

    const { createAccountBackup, restoreAccountBackupIndependently } =
      await import('../accounts/backup')
    const backup = await createAccountBackup(accountId, db)
    expect(backup.data.preferences.some((p) => p.key === receipt.recoveryKey)).toBe(false)
    const copy = 'account-quick-mark-copy'
    const { SodaDatabase } = await import('../db/databaseCore')
    const other = new SodaDatabase('asset-quick-read-test-' + crypto.randomUUID())
    try {
      await restoreAccountBackupIndependently(
        JSON.parse(JSON.stringify(backup)),
        { accountId: copy },
        other,
      )
      const restored = await other.accountDriveDiscs.where('accountId').equals(copy).toArray()
      expect((await loadGameMarks(copy, restored, other))?.get('asset-disc-880001')).toBe(
        'discarded',
      )
      expect(await other.accountPreferences.get(copy + ':' + receipt.recoveryKey)).toBeUndefined()
      const copied = await createAccountBackup(copy, other)
      const { preflightAccountBackup } = await import('../accounts/backup')
      expect(preflightAccountBackup(copied).success).toBe(true)
      expect(copied.quickReadMarkBindings?.[0]?.evidenceHash).not.toBe(
        backup.quickReadMarkBindings?.[0]?.evidenceHash,
      )
      const binding = backup.quickReadMarkBindings![0]!
      expect(binding.marks).toEqual({ 'asset-quick-read:880001': 'discarded' })
      expect(JSON.stringify(binding)).not.toContain('subStats')
      for (const changed of [
        { ...backup, quickReadMarkBindings: [binding, binding] },
        { ...backup, quickReadMarkBindings: [{ ...binding, warehouseTotal: 2 }] },
        {
          ...backup,
          quickReadMarkBindings: [{ ...binding, marks: { 'asset-quick-read:880001': 'clear' } }],
        },
        {
          ...backup,
          quickReadMarkBindings: [
            { ...binding, marks: { 'asset-quick-read:880002': 'discarded' } },
          ],
        },
        { ...backup, quickReadMarkBindings: copied.quickReadMarkBindings },
        {
          ...backup,
          data: {
            ...backup.data,
            driveDiscs: backup.data.driveDiscs.map((d) => ({ ...d, level: 3 })),
          },
        },
      ])
        expect(preflightAccountBackup(changed).success).toBe(false)
      const lateFailure = 'account-mark-aborted'
      await expect(
        restoreAccountBackupIndependently(backup, { accountId: lateFailure }, other, () => {
          throw Error('rollback')
        }),
      ).rejects.toThrow('rollback')
      expect(await other.accounts.get(lateFailure)).toBeUndefined()
      expect(
        await other.settings
          .where('key')
          .startsWith('asset-quick-read-mark-cache:' + lateFailure + ':')
          .count(),
      ).toBe(0)
      expect(preflightAccountBackup({ ...backup, quickReadMarkBindings: undefined }).success).toBe(
        true,
      )
    } finally {
      other.close()
    }
  }, 15000)
  it('keeps the right marks on a before-import copy, a vault restore and a subsequent undo', async () => {
    const { db, apply } = fixture
    const {
      createVaultBackup,
      restoreVaultBackup,
      createQuickReadBeforeBackup,
      restoreAccountBackup,
      createAccountBackup,
    } = await import('../accounts/backup')
    const { loadGameMarks } = await import('../pages/warehouseMarkScan')
    const { SodaDatabase } = await import('../db/databaseCore')
    const target = new SodaDatabase('asset-quick-read-test-' + crypto.randomUUID())
    const inspect = async (id: string) => {
      const discs = await target.accountDriveDiscs.where('accountId').equals(id).toArray()
      return (await loadGameMarks(id, discs, target))?.get('asset-disc-880001')
    }
    try {
      const first = candidate()
      first.protocolVersion = '3.4'
      first.gameMarks = { 'asset-quick-read:880001': 'locked' }
      const r1 = await apply(first)
      const second = candidate()
      second.protocolVersion = '3.4'
      second.capturedAt = second.discs.source.capturedAt = '2026-10-11T00:00:00.000Z'
      second.snapshotSha256 = 'e'.repeat(64)
      second.gameMarks = { 'asset-quick-read:880001': 'clear' }
      const r2 = await apply(second)
      const receipts = await db.accountPreferences.where('accountId').equals(accountId).toArray()
      const hash = (key: string) => contentHash(receipts.find((p) => p.key === key)!.value)
      const complete = await createAccountBackup(accountId, db)
      expect(complete.quickReadMarkBindings).toBeUndefined()
      const before = await createQuickReadBeforeBackup(
        accountId,
        r2.recoveryKey,
        hash(r2.recoveryKey),
        db,
      )
      expect(before.data.preferences).toHaveLength(0)
      expect(before.quickReadMarkBindings?.[0]?.batchId).toBe(
        'asset-quick-read-' + first.snapshotSha256,
      )
      await restoreAccountBackup(before, target)
      expect(await inspect(before.account.id)).toBe('locked')
      await removeSavedAssetQuickReadRecovery(
        accountId,
        r1.recoveryKey,
        hash(r1.recoveryKey),
        'downloaded_and_keep_external_copy',
        db,
      )
      const vault = await createVaultBackup(db)
      const backed = vault.accounts.find((a) => a.account.id === accountId)!
      expect(backed.quickReadMarkBindings).toEqual([
        expect.objectContaining({ batchId: 'asset-quick-read-' + first.snapshotSha256 }),
      ])
      expect(
        vault.accounts.find((a) => a.account.id !== accountId)?.quickReadMarkBindings,
      ).toBeUndefined()
      await restoreVaultBackup(JSON.parse(JSON.stringify(vault)), target)
      expect(await inspect(accountId)).toBe('clear')
      await target.settings.put({ key: 'active-account-id', value: accountId })
      await restoreAssetQuickReadImport(
        accountId,
        r2.recoveryKey,
        'restore_asset_quick_read',
        target,
      )
      expect(await inspect(accountId)).toBe('locked')
      expect(await target.accountPreferences.get(accountId + ':' + r1.recoveryKey)).toBeUndefined()
    } finally {
      target.close()
    }
  }, 20000)
})
