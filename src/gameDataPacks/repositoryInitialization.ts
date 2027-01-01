import { isCompatibleManifestContent } from './manifestContentCompatibility'
import { database, type SodaDatabase } from '../db/databaseCore'
import bundledProjection from './generated/bundledInitializationManifests.json'
import compiledCurrentGameBase from './generated/compiledRuntimeManifestIdentity.json'
import { type GameDataPackageManifest, type GameDataPackState, validateManifest } from './types'

export const stateId = 'active-game-data-packs' as const
const current31MigrationKey = 'game-data-pack-current-3.1-migrated'
const current32MigrationKey = 'game-data-pack-current-3.2-migrated'
const current33MigrationKey = 'game-data-pack-current-3.3-migrated'
const current34MigrationKey = 'game-data-pack-current-3.4-migrated'

// These releases share a package ID, including the catalog correction within current.3.
const current33ManifestRevisions = [
  ['3.3.0-current.2', 'fnv1a-bcc4d315'],
  ['3.3.0-current.3', 'fnv1a-b5d90f7b'],
  ['3.3.0-current.3', 'fnv1a-88528391'],
] as const

// These are exact generated manifest bytes from the same bundled source, not new data authority.
const bundledGameDataPacks = bundledProjection.packs.map((pack) => {
  const checked = validateManifest(pack)
  if (!checked.success) throw new Error('应用自带游戏资料校验未通过，无法初始化。')
  return checked.manifest
})
if (
  bundledGameDataPacks.length !== 8 ||
  new Set(bundledGameDataPacks.map((pack) => pack.id)).size !== 8
)
  throw new Error('应用自带游戏资料不完整，无法初始化。')
const required = (id: string, kind: string) => {
  const pack = bundledGameDataPacks.find((item) => item.id === id && item.kind === kind)
  if (!pack) throw new Error('应用自带游戏资料身份不匹配，无法初始化。')
  return pack
}
const gameBase31Current = required(bundledProjection.identities.gameBase31, 'game-base')
const gameBase32Current = required(bundledProjection.identities.gameBase32, 'game-base')
const gameBase33Current = required(bundledProjection.identities.gameBase33, 'game-base')
const buildKnowledge30Formal = required(
  bundledProjection.identities.buildKnowledge,
  'build-knowledge',
)
const rotation30Formal = required(bundledProjection.identities.rotation, 'rotation')
const visualCatalog30Formal = required(bundledProjection.identities.visualCatalog, 'visual-catalog')
const current = required(compiledCurrentGameBase.id, compiledCurrentGameBase.kind)
if (
  current.packageVersion !== compiledCurrentGameBase.packageVersion ||
  current.gameVersion !== compiledCurrentGameBase.gameVersion ||
  current.contentHash !== compiledCurrentGameBase.contentHash ||
  current.rollbackTo !== compiledCurrentGameBase.rollbackTo
)
  throw new Error('应用自带游戏资料身份不匹配，无法初始化。')

// Phase II keeps the 3.4 package id. Even browsers that already completed the
// cross-version migration still need the reviewed same-id manifest update.
const current34ManifestRevisions = [
  ['3.4.0-current.1', 'fnv1a-a5cb84e4'],
  ['3.4.0-current.2', 'fnv1a-f567995f'],
] as const
const revisions =
  current.gameVersion === '3.4' ? current34ManifestRevisions : current33ManifestRevisions
const currentRevision = revisions.findIndex(
  ([version, hash]) => current.packageVersion === version && current.contentHash === hash,
)
const sameIdPredecessors = revisions.slice(0, Math.max(0, currentRevision))

export function initialState(now = new Date().toISOString()): GameDataPackState {
  return {
    id: stateId,
    activeFormalByKind: {
      'game-base': compiledCurrentGameBase.id,
      'build-knowledge': buildKnowledge30Formal.id,
      rotation: rotation30Formal.id,
      'visual-catalog': visualCatalog30Formal.id,
    },
    expiredCalculationPackageIds: [],
    updatedAt: now,
  }
}

// Upgrade directly from the actual selection. Replaying older transitions can
// manufacture a 3.2 selection when a browser is missing its early markers.
const migrationKeys: Partial<Record<string, readonly string[]>> = {
  '3.2': [current32MigrationKey],
  '3.3': [current32MigrationKey, current33MigrationKey],
  '3.4': [current32MigrationKey, current33MigrationKey, current34MigrationKey],
}

// Early 3.4 builds marked the check complete even when they failed to recognise
// the released 3.2 labels. Only those exact, validated releases can retry it.
function skipped32Release(previous: GameDataPackageManifest | undefined) {
  return (
    current.gameVersion === '3.4' &&
    previous?.id === gameBase32Current.id &&
    previous.packageVersion === '3.2.0-current.1' &&
    previous.contentHash !== gameBase32Current.contentHash &&
    (previous.contentHash === 'fnv1a-39f991e1' ||
      isCompatibleManifestContent(previous.contentHash, gameBase32Current.contentHash))
  )
}

function reviewedPredecessor(
  id: string,
  previous: GameDataPackageManifest | undefined,
  completed: ReadonlySet<string>,
  retrySkipped32: boolean,
) {
  if (retrySkipped32) return skipped32Release(previous) && validateManifest(previous).success
  // A legacy 3.0.0 selection predates the bundled manifest table.
  const legacy = !completed.size
  if (id === 'game-base-3.0.0' && !previous) return legacy
  if (!previous || previous.id !== id || !validateManifest(previous).success) return false
  if (id === 'game-base-3.0.1')
    return legacy && previous.contentHash === required(id, 'game-base').contentHash
  if (id === gameBase31Current.id)
    return (
      !completed.has(current32MigrationKey) &&
      !completed.has(current33MigrationKey) &&
      previous.contentHash === gameBase31Current.contentHash
    )
  if (id === gameBase32Current.id)
    return (
      current.gameVersion !== '3.2' &&
      !completed.has(current33MigrationKey) &&
      (previous.contentHash === gameBase32Current.contentHash || skipped32Release(previous))
    )
  return (
    current.gameVersion === '3.4' &&
    id === gameBase33Current.id &&
    current33ManifestRevisions.some(
      ([version, hash]) => previous.packageVersion === version && previous.contentHash === hash,
    )
  )
}

export async function ensureBundledGameDataPacks(db: SodaDatabase = database) {
  await db.transaction('rw', db.gameDataPacks, db.gameDataPackState, db.settings, async () => {
    const keys = migrationKeys[current.gameVersion] ?? []
    const marker = keys.at(-1)
    const bundledIds = bundledGameDataPacks.map(({ id }) => id)
    const [state, markers, stored] = await Promise.all([
      db.gameDataPackState.get(stateId),
      db.settings.bulkGet([current31MigrationKey, ...keys]),
      db.gameDataPacks.bulkGet(bundledIds),
    ])
    const selected = state?.activeFormalByKind['game-base']
    const completed = new Set(markers.flatMap((item) => (item?.value ? [item.key] : [])))
    const retrySkipped32 =
      marker === current34MigrationKey &&
      selected === gameBase32Current.id &&
      completed.has(current33MigrationKey) &&
      completed.has(current34MigrationKey)
    const migrating = marker && (!completed.has(marker) || retrySkipped32)
    // Read before seeding missing rows. A newly inserted copy cannot prove
    // the identity of a previously selected, missing or external package.
    let previous: GameDataPackageManifest | undefined
    if (migrating && selected && selected !== current.id) {
      const index = bundledIds.indexOf(selected)
      previous = index < 0 ? await db.gameDataPacks.get(selected) : stored[index]
    }
    const missing: GameDataPackageManifest[] = []
    let targetReady = true
    for (const [index, pack] of bundledGameDataPacks.entries()) {
      const existing = stored[index]
      if (!existing) {
        // Seeding a missing selected predecessor could falsely validate it on the next visit.
        if (pack.id === selected && selected !== current.id) continue
        missing.push(pack)
        continue
      }
      if (pack.id !== current.id) continue
      if (migrating && selected && selected !== current.id)
        targetReady =
          existing.contentHash === current.contentHash && validateManifest(existing).success
      if (
        state &&
        selected === pack.id &&
        !state.expiredCalculationPackageIds.includes(pack.id) &&
        existing.id === pack.id &&
        sameIdPredecessors.some(
          ([version, hash]) => existing.packageVersion === version && existing.contentHash === hash,
        ) &&
        validateManifest(existing).success
      )
        await db.gameDataPacks.put(pack)
    }
    if (missing.length) await db.gameDataPacks.bulkAdd(missing)
    if (!state) await db.gameDataPackState.add(initialState())
    if (!migrating) return
    if (
      state &&
      selected &&
      selected !== current.id &&
      targetReady &&
      !state.expiredCalculationPackageIds.includes(selected) &&
      !state.expiredCalculationPackageIds.includes(current.id) &&
      !(
        selected === gameBase32Current.id &&
        state.expiredCalculationPackageIds.includes(gameBase33Current.id)
      ) &&
      reviewedPredecessor(selected, previous, completed, retrySkipped32)
    ) {
      await db.gameDataPackState.put({
        ...state,
        activeFormalByKind: { ...state.activeFormalByKind, 'game-base': current.id },
        expiredCalculationPackageIds: [...state.expiredCalculationPackageIds, selected],
        updatedAt: new Date().toISOString(),
      })
    } else if (state && selected !== current.id) {
      // A rejected selection is not evidence of a completed upgrade.
      return
    }
    const pendingMarkers = keys
      .filter((key) => !completed.has(key))
      .map((key) => ({ key, value: true }))
    if (pendingMarkers.length) await db.settings.bulkPut(pendingMarkers)
  })
}
