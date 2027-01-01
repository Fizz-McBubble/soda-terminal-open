import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { expect, it } from 'vitest'
import { accountId, createQuickReadTestDatabase } from './accountImport.fixtures'
import {
  confirmAssetQuickReadImport,
  prepareAssetQuickReadImport,
  restoreAssetQuickReadImport,
} from './accountImport'
import { convertAssetSnapshot } from './snapshotAdapter'
import { present, syntheticAssetSnapshot33 } from './syntheticAssetSnapshotTestFixture'

it.each([
  { gameId: 1601, engineId: 14160, actor: 'agent-sunbringer' },
  { gameId: 1651, engineId: 14165, actor: 'agent-kafka' },
])(
  'imports $actor alongside Robin and restores the roster, drives and equipment',
  async ({ gameId, engineId, actor }) => {
    const snapshot = syntheticAssetSnapshot33()
    const disc = snapshot.assets.discs[0]
    const agent = snapshot.assets.agents[0]
    snapshot.assets.discs = [
      { ...disc, catalog_id: present(34341) },
      { ...disc, uid: present(990002), catalog_id: present(34441) },
    ]
    snapshot.counts.discs = snapshot.counts.s_discs = 2
    snapshot.assets.engines[0].catalog_id = present(engineId)
    snapshot.assets.agents = [
      { ...agent, catalog_id: present(gameId) },
      {
        ...agent,
        catalog_id: present(1661),
        weapon_uid: { presence: 'omitted', value: null },
        dressed_equips: [{ uid: present(990002), slot: present(1) }],
      },
    ]
    snapshot.counts.agents = 2

    const candidate = convertAssetSnapshot(snapshot, { snapshotSha256: 'b'.repeat(64) })
    expect(candidate.issues).toEqual([])
    expect(candidate.importable).toBe(true)
    expect(candidate.discs.discs.map(({ setId }) => setId)).toEqual(['set-34300', 'set-34400'])
    expect(candidate.agents.map(({ agentId }) => agentId)).toEqual([actor, 'agent-robin'])
    expect(candidate.agents[0].fields.wEngineDetails?.id).toBe('wengine-' + engineId)

    const db = await createQuickReadTestDatabase()
    try {
      const before = await db.accountRosters.get(accountId)
      const storage = db.accountDriveDiscs.where('accountId').equals(accountId)
      const beforeDiscs = await storage.toArray()
      const plan = await prepareAssetQuickReadImport(accountId, candidate, db)
      const receipt = await confirmAssetQuickReadImport(
        candidate,
        plan,
        { accountId, snapshotSha256: candidate.snapshotSha256, sameGameAccountAndCounts: true },
        db,
      )
      db.close()
      await db.open()
      const stored = await storage.toArray()
      expect(stored).toHaveLength(2)
      expect(stored.map(({ setId }) => setId)).toEqual(
        expect.arrayContaining(['set-34300', 'set-34400']),
      )
      expect((await db.accountRosters.get(accountId))?.roster.agents).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            agentId: actor,
            equippedDiscIds: [expect.any(String)],
          }),
          expect.objectContaining({
            agentId: 'agent-robin',
            equippedDiscIds: [expect.any(String)],
          }),
        ]),
      )
      await restoreAssetQuickReadImport(
        accountId,
        receipt.recoveryKey,
        'restore_asset_quick_read',
        db,
      )
      expect((await db.accountRosters.get(accountId))?.roster).toEqual(before?.roster)
      expect(await storage.toArray()).toEqual(beforeDiscs)
    } finally {
      db.close()
      expect(db.name.startsWith('asset-quick-read-test-')).toBe(true)
      await Dexie.delete(db.name)
    }
  },
)
