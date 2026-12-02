import { currentVersionAdoption32, gameBase32Current } from '../currentVersionAdoption32'
import { currentVersionAdoption33, gameBase33Current } from '../currentVersionAdoption33'
import { currentVersionAdoptionActive, gameBaseActiveCurrent } from './currentVersionAdoption'
import { currentGameDataSelection } from '../currentGameDataSelection'

export const activeDataPackContract = 'soda-active-game-data-pack/v1' as const

export type ActiveStaticEntityKind = 'agent' | 'wEngine' | 'discSet' | 'bangboo'

export type ActiveStaticEntityRecord = Readonly<{
  stableId: string
  kind: ActiveStaticEntityKind
  name: string
  rarity?: string | null
  specialty?: string | null
  attribute?: string | null
  releaseState: 'released' | 'upcoming' | 'archived'
  accountOwnable: boolean
  sourceProvider: 'genshin_optimizer' | 'nanoka' | 'dimbreath' | 'manual_verified'
}>

export type ActiveEditorialOverride = Readonly<{
  stableId: string
  kind: ActiveStaticEntityKind
  /** Incremental override only: omit unchanged fields to keep version updates lightweight. */
  displayName?: string
  skillPriority?: readonly string[]
  recommendedWEngineIds?: readonly string[]
  recommendedDiscSets?: readonly string[]
  notes?: string
  reviewedForVersion: string
}>

export type ActiveDataPackManifest = Readonly<{
  contract: typeof activeDataPackContract
  gameVersion: string
  packageId: string
  packageVersion: string
  phase: string
  rollbackPackageId: string | null
  adoptionId: string
  adoptionContentHash: string
  scopeManifestId: string
  scopeContentHash: string
}>

export type ActivePackRegistration = Readonly<{
  gameVersion: string
  packageId: string
  packageVersion: string
  phase: string
  rollbackPackageId: string | null
  adoptionId: string
  adoptionContentHash: string
  scopeManifestId: string
  scopeContentHash: string
}>

export type ParentCatalogBridgeContract = Readonly<{
  contract: 'soda-parent-catalog-bridge/v1'
  privateBaselineVersion: '3.3'
  privatePackageVersion: '3.3.0-current.2'
  publishedParentCommit: '31321d9925e22598e8131b452ffb8dcb1ee0f242'
  publishedParentReleaseId: 'soda-open-0a2dbe4b511f23b6-usage'
  privateCounts: Readonly<{
    agents: number
    wengines: number
    bangboos: number
    driveDiscSets: number
  }>
  publishedParentCounts: Readonly<{
    agents: number
    wengines: number
    bangboos: number
    driveDiscSets: number
  }>
  convergeBefore34Delta: readonly string[]
  continuityGateScript: 'scripts/check-published-catalog-continuity.mjs'
  rule: string
}>

const parentCatalogBridge: ParentCatalogBridgeContract = Object.freeze({
  contract: 'soda-parent-catalog-bridge/v1',
  privateBaselineVersion: '3.3',
  privatePackageVersion: '3.3.0-current.2',
  publishedParentCommit: '31321d9925e22598e8131b452ffb8dcb1ee0f242',
  publishedParentReleaseId: 'soda-open-0a2dbe4b511f23b6-usage',
  privateCounts: Object.freeze({
    agents: 61,
    wengines: 102,
    bangboos: 41,
    driveDiscSets: 30,
  }),
  publishedParentCounts: Object.freeze({
    agents: 62,
    wengines: 103,
    bangboos: 41,
    driveDiscSets: 30,
  }),
  convergeBefore34Delta: Object.freeze(['agent-severian', 'wengine-14163']),
  continuityGateScript: 'scripts/check-published-catalog-continuity.mjs',
  rule: 'Private 3.3 retains 61 agents / 102 wengines for frozen scoring continuity; 3.4 incremental packs must converge the published 62-agent / 103-wengine parent baseline (agent-severian + wengine-14163) before adding 3.4 net-new entities and must pass check-published-catalog-continuity.mjs.',
})

function toRegistration(
  adoption:
    | typeof currentVersionAdoption32
    | typeof currentVersionAdoption33
    | typeof currentVersionAdoptionActive,
  gameBase: typeof gameBase32Current | typeof gameBase33Current | typeof gameBaseActiveCurrent,
): ActivePackRegistration {
  return Object.freeze({
    gameVersion: adoption.gameVersion,
    packageId: gameBase.id,
    packageVersion: gameBase.packageVersion,
    phase: adoption.phase,
    rollbackPackageId: gameBase.rollbackTo ?? null,
    adoptionId: adoption.id,
    adoptionContentHash: adoption.contentHash,
    scopeManifestId: adoption.scopeIdentity.manifestId,
    scopeContentHash: adoption.scopeIdentity.contentHash,
  })
}

const builtInRegistrations: readonly ActivePackRegistration[] = Object.freeze([
  toRegistration(currentVersionAdoption32, gameBase32Current),
  toRegistration(currentVersionAdoption33, gameBase33Current),
  toRegistration(currentVersionAdoptionActive, gameBaseActiveCurrent),
])

/**
 * Manifest-driven adoption registry. Starting from 3.4, new versions register
 * a data manifest here (compliant with `version:guard` — no version-suffixed
 * `.ts` files) rather than branching with `if/else` across consumers.
 */
export function createActiveDataPackRegistry(
  initial: readonly ActivePackRegistration[] = builtInRegistrations,
) {
  const entries = new Map<string, ActivePackRegistration>()
  for (const item of initial) {
    if (entries.has(item.gameVersion)) {
      throw new Error(`Duplicate active game-data pack registration for ${item.gameVersion}.`)
    }
    entries.set(item.gameVersion, Object.freeze({ ...item }))
  }
  return {
    register(entry: ActivePackRegistration): ActivePackRegistration {
      if (!/^\d+\.\d+(?:\.\d+)?$/u.test(entry.gameVersion)) {
        throw new Error(`Invalid active pack gameVersion: ${entry.gameVersion}`)
      }
      if (entries.has(entry.gameVersion)) {
        throw new Error(`Active game-data pack ${entry.gameVersion} is already registered.`)
      }
      const frozen = Object.freeze({ ...entry })
      entries.set(entry.gameVersion, frozen)
      return frozen
    },
    listVersions(): readonly string[] {
      return [...entries.keys()]
    },
    resolve(
      selection: Pick<
        typeof currentGameDataSelection,
        'gameVersion' | 'packageId' | 'phase'
      > = currentGameDataSelection,
    ): ActiveDataPackManifest {
      const binding = entries.get(selection.gameVersion)
      if (!binding) {
        throw new Error(`No registered active game-data pack for version ${selection.gameVersion}.`)
      }
      if (
        binding.gameVersion !== selection.gameVersion ||
        binding.packageId !== selection.packageId ||
        binding.phase !== selection.phase
      ) {
        throw new Error('Installed game-data selection does not match the registered active pack.')
      }
      return {
        contract: activeDataPackContract,
        gameVersion: binding.gameVersion,
        packageId: binding.packageId,
        packageVersion: binding.packageVersion,
        phase: binding.phase,
        rollbackPackageId: binding.rollbackPackageId,
        adoptionId: binding.adoptionId,
        adoptionContentHash: binding.adoptionContentHash,
        scopeManifestId: binding.scopeManifestId,
        scopeContentHash: binding.scopeContentHash,
      }
    },
  }
}

const defaultRegistry = createActiveDataPackRegistry()

export function listRegisteredGameVersions(): readonly string[] {
  return defaultRegistry.listVersions()
}

export function resolveActiveDataPackManifest(
  selection: Pick<
    typeof currentGameDataSelection,
    'gameVersion' | 'packageId' | 'phase'
  > = currentGameDataSelection,
): ActiveDataPackManifest {
  return defaultRegistry.resolve(selection)
}

export function resolveActiveParentCatalogBridge(): ParentCatalogBridgeContract {
  return parentCatalogBridge
}

/** Verify that an installed version projection stays synchronized with the manifest registry. */
export function assertActivePackMatchesProjection(projection: {
  gameVersion: string
  packageId: string
  packageVersion: string
  phase: string
  adoptionId: string
  adoptionContentHash: string
  scopeManifestId: string
  scopeContentHash: string
}): ActiveDataPackManifest {
  const manifest = resolveActiveDataPackManifest({
    gameVersion: projection.gameVersion,
    packageId: projection.packageId,
    phase: projection.phase as typeof currentGameDataSelection.phase,
  })
  if (
    manifest.packageVersion !== projection.packageVersion ||
    manifest.adoptionId !== projection.adoptionId ||
    manifest.adoptionContentHash !== projection.adoptionContentHash ||
    manifest.scopeManifestId !== projection.scopeManifestId ||
    manifest.scopeContentHash !== projection.scopeContentHash
  ) {
    throw new Error('Active game-data pack manifest drifted from currentVersionProjection.')
  }
  return manifest
}

/** Merge automated static upstream entities with incremental manual editorial overrides. */
export function mergeActivePackWithOverrides(
  staticEntities: readonly ActiveStaticEntityRecord[],
  overrides: readonly ActiveEditorialOverride[],
) {
  const overrideByKey = new Map(
    overrides.map((entry) => [`${entry.kind}:${entry.stableId}`, entry]),
  )
  return staticEntities.map((entity) => {
    const override = overrideByKey.get(`${entity.kind}:${entity.stableId}`)
    if (!override) return { ...entity, editorialOverride: null }
    return {
      ...entity,
      name: override.displayName ?? entity.name,
      editorialOverride: override,
    }
  })
}
