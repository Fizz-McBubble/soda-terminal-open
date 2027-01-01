import { expect, it, vi } from 'vitest'
import type { SodaDatabase } from '../db/database'
import { ensureBundledGameDataPacks, stateId } from './repositoryInitialization'
import { gameBaseActiveCurrent } from './active/currentVersionAdoption'
import { createManifest, gameDataPackageManifestSchema } from './types'
import phaseOne34 from './releasedGameBase34PhaseOneManifest.test.json'
import { readCurrentGameDataRuntimeSelection } from './runtimeSelection'

export function registerPhaseOneMigrationCases(createDatabase: () => SodaDatabase) {
  it('upgrades the shipped 3.4 Phase I selection once even after its migration marker was set', async () => {
    const db = createDatabase()
    await ensureBundledGameDataPacks(db)
    const previous = gameDataPackageManifestSchema.parse(phaseOne34)
    const state = await db.gameDataPackState.get(stateId)
    expect(state?.activeFormalByKind['game-base']).toBe(previous.id)
    expect(await db.settings.get('game-data-pack-current-3.4-migrated')).toMatchObject({
      value: true,
    })
    await db.gameDataPacks.put(previous)
    await expect(readCurrentGameDataRuntimeSelection(db)).resolves.toMatchObject({
      status: 'unbound',
      reason: 'active_package_not_compiled_artifact',
    })
    await expect(db.gameDataPacks.get(previous.id)).resolves.toEqual(previous)
    await ensureBundledGameDataPacks(db)
    await expect(readCurrentGameDataRuntimeSelection(db)).resolves.toMatchObject({
      status: 'compiled_current',
      packageVersion: '3.4.0-current.2',
    })
    await expect(db.gameDataPacks.get(previous.id)).resolves.toEqual(gameBaseActiveCurrent)
    const updated = vi.fn()
    db.gameDataPacks.hook('updating', updated)
    await ensureBundledGameDataPacks(db)
    expect(updated).not.toHaveBeenCalled()
    await expect(db.gameDataPackState.get(stateId)).resolves.toEqual(state)
  })

  it.each(['expired', 'invalid', 'unreviewed'])(
    'leaves a %s same-id 3.4 selection untouched',
    async (mode) => {
      const db = createDatabase()
      await ensureBundledGameDataPacks(db)
      const previous = gameDataPackageManifestSchema.parse(phaseOne34)
      const changed = { ...previous, migrationNotes: ['Changed outside the bundled release'] }
      const stored =
        mode === 'expired' ? previous : mode === 'invalid' ? changed : createManifest(changed)
      if (mode === 'expired')
        await db.gameDataPackState.update(stateId, { expiredCalculationPackageIds: [previous.id] })
      await db.gameDataPacks.put(stored)
      await ensureBundledGameDataPacks(db)
      await expect(db.gameDataPacks.get(previous.id)).resolves.toEqual(stored)
      await expect(readCurrentGameDataRuntimeSelection(db)).resolves.toMatchObject({
        status: 'unbound',
      })
    },
  )
}
