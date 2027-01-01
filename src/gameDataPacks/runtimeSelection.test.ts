import { registerPhaseOneMigrationCases } from './phaseOneMigrationCases'
import Dexie from 'dexie'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SodaDatabase } from '../db/database'
import { gameBase30Formal, gameBase32Current, gameBase33Current } from './baseline'
import { createManifest, gameDataPackageManifestSchema } from './types'
import { compiledCurrentGameBase } from './currentVersionProjection'
import { ensureBundledGameDataPacks, stateId } from './repositoryInitialization'
import { isCompatibleManifestContent } from './manifestContentCompatibility'
import releasedManifest from './releasedGameBase32Manifest.test.json'
import {
  currentGameDataRuntimeSelectionContract,
  readCurrentGameDataRuntimeSelection,
} from './runtimeSelection'

// Future image-cache updates must not change the released game-data identity.
vi.mock('../assets/visualAssets', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../assets/visualAssets')>()
  return {
    ...actual,
    visualAssetManifest: { ...actual.visualAssetManifest, packVersion: 'zzz-visual-assets-3.1.99' },
  }
})

const names: string[] = []

function createDatabase() {
  const name = `soda-runtime-selection-${crypto.randomUUID()}`
  names.push(name)
  return new SodaDatabase(name)
}

afterEach(async () => {
  for (const name of names.splice(0)) await Dexie.delete(name)
  vi.doUnmock('./generated/compiledRuntimeManifestIdentity.json')
  vi.doUnmock('../application/publicVersionIdentity')
  vi.resetModules()
})

async function historical32RuntimeReader() {
  vi.resetModules()
  vi.doMock('./generated/compiledRuntimeManifestIdentity.json', () => ({
    default: gameBase32Current,
  }))
  vi.doMock('../application/publicVersionIdentity', () => ({
    publicVersionIdentity: {
      packageId: gameBase32Current.id,
      packageVersion: gameBase32Current.packageVersion,
      gameVersion: '3.2',
      contentHash: gameBase32Current.contentHash,
      rollbackPackageId: gameBase32Current.rollbackTo,
    },
  }))
  return (await import('./runtimeSelection')).readCurrentGameDataRuntimeSelection
}

describe('current game-data runtime selection', () => {
  it('upgrades the reviewed name correction and propagated metadata digests', async () => {
    const released = gameDataPackageManifestSchema.parse(releasedManifest)
    const relabeled = createManifest({
      ...released,
      sources: released.sources.map((source) => ({
        ...source,
        contentHash:
          source.label === 'current-version-adoption-3.2-phase-ii-r1'
            ? 'fnv1a-cb8972d7'
            : source.contentHash,
      })),
      coverage: released.coverage.map((entry) => ({
        ...entry,
        displayName: entry.stableId === 'set-34200' ? '荆棘玫瑰' : entry.displayName,
        sourceContentHash:
          entry.sourceContentHash === 'fnv1a-54fa1e79' ? 'fnv1a-53ed77d5' : entry.sourceContentHash,
      })),
      changesFromPreviousFormal: released.changesFromPreviousFormal.map((text) =>
        text
          .replaceAll('fnv1a-54fa1e79', 'fnv1a-53ed77d5')
          .replaceAll('fnv1a-34a56a5d', 'fnv1a-cb8972d7'),
      ),
    })
    expect(relabeled.contentHash).toBe('fnv1a-39f991e1')
    const db = createDatabase()
    await db.gameDataPacks.put(relabeled)
    await db.gameDataPackState.put({
      id: stateId,
      activeFormalByKind: { 'game-base': relabeled.id },
      expiredCalculationPackageIds: [],
      updatedAt: '2026-10-10T00:00:00Z',
    })
    await ensureBundledGameDataPacks(db)
    expect(await readCurrentGameDataRuntimeSelection(db)).toMatchObject({
      status: 'compiled_current',
    })
    expect(isCompatibleManifestContent(released.contentHash, gameBase32Current.contentHash)).toBe(
      true,
    )
    expect(gameBase32Current.contentHash).not.toBe(released.contentHash)
    expect(
      gameBase32Current.coverage.find((entry) => entry.stableId === 'set-34200')?.displayName,
    ).toBe('荆棘玫瑰')
  })
  it('does not extend historical compatibility to unknown stored or future compiled content', () => {
    for (const stored of ['fnv1a-142ef3e7', 'fnv1a-fd1d9bb8', 'fnv1a-55673acf']) {
      expect(isCompatibleManifestContent(stored, 'fnv1a-39f991e1')).toBe(true)
      expect(isCompatibleManifestContent(stored, 'fnv1a-future')).toBe(false)
    }
    expect(isCompatibleManifestContent('fnv1a-unknown', 'fnv1a-39f991e1')).toBe(false)
  })

  it.each(['source-labels', 'avatar-cache', 'corrected-source-labels'] as const)(
    'opens the released %s 3.2 manifest without rewriting stored data',
    async (release) => {
      const db = createDatabase()
      const readHistoricalSelection = await historical32RuntimeReader()
      expect(gameBase32Current.contentHash).toBe('fnv1a-d6b17ea2')
      const released = createManifest(gameDataPackageManifestSchema.parse(releasedManifest))
      expect(released.contentHash).toBe('fnv1a-55673acf')
      const previous =
        release === 'avatar-cache'
          ? createManifest(
              JSON.parse(
                JSON.stringify(released)
                  .replaceAll('zzz-visual-assets-3.1.12', 'zzz-visual-assets-3.1.13')
                  .replaceAll('fnv1a-54fa1e79', 'fnv1a-c6b535be')
                  .replaceAll('fnv1a-34a56a5d', 'fnv1a-24c243a0'),
              ),
            )
          : release === 'corrected-source-labels'
            ? released
            : createManifest({
                ...released,
                sources: released.sources.map((source) => ({
                  ...source,
                  verification:
                    source.verification === 'community_reference' ||
                    source.verification === 'derived_reference'
                      ? 'official_reference'
                      : source.verification,
                })),
              })
      // Literal identities of released 719fd5b6 / 3c886248, not generated expectations.
      // The latter changed only image-version provenance and its propagated hashes.
      expect(previous.contentHash).toBe(
        release === 'avatar-cache'
          ? 'fnv1a-fd1d9bb8'
          : release === 'corrected-source-labels'
            ? 'fnv1a-55673acf'
            : 'fnv1a-142ef3e7',
      )
      await db.gameDataPacks.put(previous)
      await db.gameDataPackState.put({
        id: 'active-game-data-packs',
        activeFormalByKind: { 'game-base': previous.id },
        expiredCalculationPackageIds: [],
        updatedAt: '2026-10-03T00:00:00.000Z',
      })
      const before = await Promise.all(db.tables.map((table) => table.toArray()))
      await expect(readHistoricalSelection(db)).resolves.toMatchObject({
        status: 'compiled_current',
        source: 'active_formal_package',
      })
      expect(await Promise.all(db.tables.map((table) => table.toArray()))).toEqual(before)

      const upgrade = createDatabase()
      await upgrade.gameDataPacks.put(previous)
      await upgrade.gameDataPackState.put({
        id: stateId,
        activeFormalByKind: { 'game-base': previous.id },
        expiredCalculationPackageIds: [],
        updatedAt: '2026-10-03T00:00:00Z',
      })
      await ensureBundledGameDataPacks(upgrade)
      expect(await readCurrentGameDataRuntimeSelection(upgrade)).toMatchObject({
        status: 'compiled_current',
      })
      await db.gameDataPacks.put({ ...previous, changesFromPreviousFormal: ['tampered'] })
      await expect(readHistoricalSelection(db)).resolves.toMatchObject({
        status: 'unbound',
        reason: 'active_manifest_invalid',
      })
      await db.gameDataPacks.put(createManifest({ ...previous, migrationNotes: ['other content'] }))
      await expect(readHistoricalSelection(db)).resolves.toMatchObject({
        status: 'unbound',
        reason: 'active_package_not_compiled_artifact',
      })
      await db.gameDataPacks.put(previous)
      await db.gameDataPackState.update('active-game-data-packs', {
        expiredCalculationPackageIds: [previous.id],
      })
      await expect(readHistoricalSelection(db)).resolves.toMatchObject({
        status: 'unbound',
        reason: 'active_package_expired',
      })
    },
  )

  it('uses the compiled baseline only when no persisted selection exists, without writing', async () => {
    const db = createDatabase()
    await db.open()
    const before = await Promise.all([
      db.gameDataPacks.count(),
      db.gameDataPackState.count(),
      db.accounts.count(),
      db.accountDriveDiscs.count(),
    ])

    await expect(readCurrentGameDataRuntimeSelection(db)).resolves.toMatchObject({
      contract: currentGameDataRuntimeSelectionContract,
      status: 'compiled_current',
      source: 'implicit_compiled_baseline',
      packageId: compiledCurrentGameBase.id,
      packageVersion: compiledCurrentGameBase.packageVersion,
    })

    await expect(
      Promise.all([
        db.gameDataPacks.count(),
        db.gameDataPackState.count(),
        db.accounts.count(),
        db.accountDriveDiscs.count(),
      ]),
    ).resolves.toEqual(before)
  })

  registerPhaseOneMigrationCases(createDatabase)

  it('migrates a known 3.3 release to 3.4 while preserving the previous manifest and unrelated data', async () => {
    const db = createDatabase()
    await ensureBundledGameDataPacks(db)
    const previous = createManifest({
      ...gameBase33Current,
      coverage: gameBase33Current.coverage.map((entry) =>
        entry.stableId === 'wengine-13022' ? { ...entry, rarity: 'S' } : entry,
      ),
    })
    expect(previous.contentHash).toBe('fnv1a-b5d90f7b')
    expect(gameBase33Current.contentHash).toBe('fnv1a-88528391')
    await db.gameDataPacks.put(previous)
    const state = (await db.gameDataPackState.get(stateId))!
    const oldSelection = { ...state.activeFormalByKind, 'game-base': previous.id }
    await db.gameDataPackState.update(stateId, { activeFormalByKind: oldSelection })
    await db.settings.delete('game-data-pack-current-3.4-migrated')
    await expect(readCurrentGameDataRuntimeSelection(db)).resolves.toMatchObject({
      status: 'unbound',
      reason: 'active_package_not_compiled_artifact',
    })
    await db.settings.put({ key: 'synthetic-unrelated', value: { marker: 17 } })
    const accountFacts = await Promise.all([db.accounts.toArray(), db.accountDriveDiscs.toArray()])
    await ensureBundledGameDataPacks(db)
    await expect(db.gameDataPacks.get(previous.id)).resolves.toEqual(previous)
    await expect(db.gameDataPackState.get(stateId)).resolves.toMatchObject({
      activeFormalByKind: { ...oldSelection, 'game-base': compiledCurrentGameBase.id },
      expiredCalculationPackageIds: [previous.id],
    })
    await expect(db.settings.get('synthetic-unrelated')).resolves.toMatchObject({
      value: { marker: 17 },
    })
    await expect(
      Promise.all([db.accounts.toArray(), db.accountDriveDiscs.toArray()]),
    ).resolves.toEqual(accountFacts)
    await expect(readCurrentGameDataRuntimeSelection(db)).resolves.toMatchObject({
      status: 'compiled_current',
      source: 'active_formal_package',
    })
    await db.gameDataPackState.update(stateId, { activeFormalByKind: oldSelection })
    await db.settings.delete('game-data-pack-current-3.4-migrated')
    await ensureBundledGameDataPacks(db)
    await expect(db.gameDataPackState.get(stateId)).resolves.toMatchObject({
      activeFormalByKind: oldSelection,
      expiredCalculationPackageIds: [previous.id],
    })
  })

  it.each([
    'external',
    'missing',
    'modified',
    'damaged',
    'expired',
    'rolled-back',
    'damaged-target',
    'already-current',
  ])(
    'preserves the %s selection on startup even without legacy migration markers',
    async (mode) => {
      const db = createDatabase()
      const previous =
        mode === 'external'
          ? createManifest({ ...gameBase33Current, id: 'game-base-external' })
          : mode === 'modified'
            ? createManifest({ ...gameBase33Current, migrationNotes: ['unknown revision'] })
            : mode === 'damaged'
              ? { ...gameBase33Current, contentHash: 'damaged' }
              : mode === 'already-current'
                ? compiledCurrentGameBase
                : gameBase33Current
      if (mode !== 'missing') await db.gameDataPacks.put(previous)
      if (mode === 'damaged-target') {
        await db.gameDataPacks.put({ ...compiledCurrentGameBase, contentHash: 'damaged' })
      }
      const expired =
        mode === 'expired'
          ? [previous.id]
          : mode === 'rolled-back'
            ? [compiledCurrentGameBase.id]
            : []
      const state = {
        id: stateId,
        activeFormalByKind: { 'game-base': previous.id, rotation: 'keep-rotation' },
        expiredCalculationPackageIds: expired,
        updatedAt: '2026-11-11T00:00:00.000Z',
      } as const
      await db.gameDataPackState.put(state)
      for (let run = 0; run < 2; run++) {
        await ensureBundledGameDataPacks(db)
        expect(await db.gameDataPackState.get(stateId)).toEqual(state)
        expect(await db.gameDataPacks.get(previous.id)).toEqual(
          mode === 'missing' ? undefined : previous,
        )
        if (mode === 'damaged-target')
          expect((await db.gameDataPacks.get(compiledCurrentGameBase.id))?.contentHash).toBe(
            'damaged',
          )
        expect(await readCurrentGameDataRuntimeSelection(db)).toMatchObject({
          status: mode === 'already-current' ? 'compiled_current' : 'unbound',
        })
      }
    },
  )

  it.each(['skip', 'marked', 'reverted33', 'reverted34', 'unknown', 'changed', 'bad-target'])(
    'only corrects verified direct 3.2 upgrades (%s)',
    async (mode) => {
      const db = createDatabase()
      const source = gameDataPackageManifestSchema.parse(releasedManifest)
      const pack =
        mode === 'unknown'
          ? createManifest({ ...source, migrationNotes: ['external'] })
          : mode === 'changed'
            ? { ...source, migrationNotes: ['changed'] }
            : source
      const target = compiledCurrentGameBase
      await db.gameDataPacks.put(pack)
      if (mode === 'bad-target') await db.gameDataPacks.put({ ...target, contentHash: 'invalid' })
      const state = {
        id: stateId,
        activeFormalByKind: { 'game-base': pack.id, rotation: 'untouched' },
        expiredCalculationPackageIds:
          mode === 'reverted33' ? [gameBase33Current.id] : mode === 'reverted34' ? [target.id] : [],
        updatedAt: '2026-10-06T00:00:00.000Z',
      }
      await db.gameDataPackState.put(state)
      for (const v of mode === 'skip' ? ['3.2'] : ['3.2', '3.3', '3.4'])
        await db.settings.put({ key: `game-data-pack-current-${v}-migrated`, value: true })
      await ensureBundledGameDataPacks(db)
      const first = await db.gameDataPackState.get(stateId)
      if (mode === 'skip' || mode === 'marked') {
        expect(first).toMatchObject({
          activeFormalByKind: { 'game-base': target.id, rotation: 'untouched' },
          expiredCalculationPackageIds: [pack.id],
        })
        expect(await readCurrentGameDataRuntimeSelection(db)).toMatchObject({
          status: 'compiled_current',
        })
      } else expect(first).toEqual(state)
      await ensureBundledGameDataPacks(db)
      expect(await db.gameDataPackState.get(stateId)).toEqual(first)
      expect(await db.gameDataPacks.get(pack.id)).toEqual(pack)
    },
  )

  it.each([gameBase32Current, gameBase33Current])(
    'upgrades reviewed $id once even without old markers',
    async (previous) => {
      const db = createDatabase()
      await db.gameDataPacks.put(previous)
      await db.gameDataPackState.put({
        id: stateId,
        activeFormalByKind: { 'game-base': previous.id, rotation: 'keep-rotation' },
        expiredCalculationPackageIds: [],
        updatedAt: '2026-11-11T00:00:00.000Z',
      })
      await ensureBundledGameDataPacks(db)
      const state = await db.gameDataPackState.get(stateId)
      expect(state).toMatchObject({
        activeFormalByKind: { 'game-base': compiledCurrentGameBase.id, rotation: 'keep-rotation' },
        expiredCalculationPackageIds: [previous.id],
      })
      await ensureBundledGameDataPacks(db)
      expect(await db.gameDataPackState.get(stateId)).toEqual(state)
      expect(await db.gameDataPacks.get(previous.id)).toEqual(previous)
      expect(await readCurrentGameDataRuntimeSelection(db)).toMatchObject({
        status: 'compiled_current',
      })
    },
  )

  it('accepts only the selected, valid compiled formal package and fails closed for all other states', async () => {
    const db = createDatabase()
    await db.open()
    await db.gameDataPacks.put(compiledCurrentGameBase)
    await db.gameDataPackState.put({
      id: 'active-game-data-packs',
      activeFormalByKind: { 'game-base': compiledCurrentGameBase.id },
      expiredCalculationPackageIds: [],
      updatedAt: '2026-09-06T00:00:00.000Z',
    })
    await expect(readCurrentGameDataRuntimeSelection(db)).resolves.toMatchObject({
      status: 'compiled_current',
      source: 'active_formal_package',
    })

    await db.gameDataPacks.put(gameBase30Formal)
    await db.gameDataPackState.update('active-game-data-packs', {
      activeFormalByKind: { 'game-base': gameBase30Formal.id },
    })
    await expect(readCurrentGameDataRuntimeSelection(db)).resolves.toMatchObject({
      status: 'unbound',
      reason: 'active_package_not_compiled_artifact',
      packageId: gameBase30Formal.id,
    })

    await db.gameDataPacks.put(gameBase32Current)
    await db.gameDataPackState.update('active-game-data-packs', {
      activeFormalByKind: { 'game-base': gameBase32Current.id },
    })
    await expect(readCurrentGameDataRuntimeSelection(db)).resolves.toMatchObject({
      status: 'unbound',
      reason: 'active_package_not_compiled_artifact',
      packageId: gameBase32Current.id,
    })

    await db.gameDataPacks.put({ ...compiledCurrentGameBase, contentHash: 'damaged' })
    await db.gameDataPackState.update('active-game-data-packs', {
      activeFormalByKind: { 'game-base': compiledCurrentGameBase.id },
    })
    await expect(readCurrentGameDataRuntimeSelection(db)).resolves.toMatchObject({
      status: 'unbound',
      reason: 'active_manifest_invalid',
    })

    const sameVersionDifferentContent = createManifest({
      ...compiledCurrentGameBase,
      changesFromPreviousFormal: [
        ...compiledCurrentGameBase.changesFromPreviousFormal,
        '隔离内容变化。',
      ],
    })
    await db.gameDataPacks.put(sameVersionDifferentContent)
    await expect(readCurrentGameDataRuntimeSelection(db)).resolves.toMatchObject({
      status: 'unbound',
      reason: 'active_package_not_compiled_artifact',
      packageId: compiledCurrentGameBase.id,
    })

    await db.gameDataPacks.put(compiledCurrentGameBase)
    await db.gameDataPackState.update('active-game-data-packs', {
      expiredCalculationPackageIds: [compiledCurrentGameBase.id],
    })
    await expect(readCurrentGameDataRuntimeSelection(db)).resolves.toMatchObject({
      status: 'unbound',
      reason: 'active_package_expired',
    })
  })
})
