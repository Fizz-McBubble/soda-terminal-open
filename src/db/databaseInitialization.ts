import { database } from './databaseCore'
import { getBuiltInTemplates } from '../domain/templates'
import { replaceRuntimeProfiles } from '../evaluation/rules'

export type DatabaseMetadata = {
  schemaVersion: number
  gameVersion: string | null
  initializedAt: string
}

export async function initializeDatabase(metadata: Omit<DatabaseMetadata, 'initializedAt'>) {
  await database.open()
  await ensureBuiltInTemplates()
  const { ensureBundledGameDataPacks } = await import('../gameDataPacks/repositoryInitialization')
  await ensureBundledGameDataPacks()
  await database.settings.put({
    key: 'app-metadata',
    value: { ...metadata, initializedAt: new Date().toISOString() } satisfies DatabaseMetadata,
  })
}

export async function syncRuntimeTemplates() {
  replaceRuntimeProfiles(await database.buildProfiles.toArray())
}

export async function ensureBuiltInTemplates() {
  const builtIns = getBuiltInTemplates()
  await database.transaction('rw', database.buildProfiles, async () => {
    for (const builtIn of builtIns) {
      const existing = await database.buildProfiles.get(builtIn.id)
      if (!existing || existing.isDefault) await database.buildProfiles.put(builtIn)
    }
  })
  await syncRuntimeTemplates()
  return builtIns
}
