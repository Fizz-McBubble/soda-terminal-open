import sourceLedger from './assetSourceLedger.v1.json'
import { gameCurrent31CatalogLedger } from './catalogLedger'
import {
  currentReleasedIdentityMap,
  currentReleasedIdentitySourceRegistry,
  findUnmappedAnnouncedAgentIds,
  findReleasedIdentityRegistryMismatches,
  getCurrentReleasedIdentity,
  resolveCurrentReleasedIdentity,
} from './currentReleasedIdentityMap'
import { type GameData31CatalogEntity } from './gameData31CatalogIntake'
import { catalogEntities32, catalogEntities33, catalogEntitiesActive } from './currentCatalogIntake'
import { currentGameDataSelection } from './currentGameDataSelection'
import { gameData33ScopeEffectiveAsOf } from './gameData33CatalogEntities'
import { activeReleaseScopeEffectiveAsOf } from './active/currentReleaseIdentities'
import { stableContentHash } from './types'

export type CurrentScopeDomain = 'agent' | 'wengine' | 'bangboo' | 'drive_disc_set'
export type CurrentScopeEvidence = 'formal' | 'candidate'
export type CurrentScopeReleaseState = 'released' | 'unreleased'

export type CurrentScopeManifestEntry = {
  stableId: string
  aliases: readonly string[]
  domain: CurrentScopeDomain
  displayName: string
  /** Identity/release authority is independent from field evidence below. */
  identityEvidence: CurrentScopeEvidence
  evidence: CurrentScopeEvidence
  releaseAt: string | null
  releaseState: CurrentScopeReleaseState
  accountOwnable: boolean
  sourceVersion: string
  sourceId: string
}

export type CurrentScopeManifest = {
  schema: 'soda-current-scope-manifest/v1'
  id: string
  gameVersion: string
  phase: 'phase_i' | 'phase_ii'
  effectiveAsOf: string
  productionCatalog: {
    sourceVersion: string
    contentHash: string
    recordCount: number
    stableEntityCount: number
  }
  entries: readonly CurrentScopeManifestEntry[]
  coverage: {
    directoryTotal: number
    releasedScope: number
    accountOwnable: number
    byDomain: Readonly<Record<CurrentScopeDomain, number>>
  }
  contentHash: string
}

const registryMismatches = findReleasedIdentityRegistryMismatches(
  currentReleasedIdentityMap.entries,
  currentReleasedIdentitySourceRegistry.sources,
)
if (registryMismatches.length > 0) {
  throw new Error(`released identity source registry mismatch: ${registryMismatches.join(', ')}`)
}
const unmappedAnnouncedAgents = findUnmappedAnnouncedAgentIds(
  currentReleasedIdentityMap.entries,
  currentReleasedIdentitySourceRegistry.sources,
)
if (unmappedAnnouncedAgents.length > 0) {
  throw new Error(
    `released identity map missing announced agents: ${unmappedAnnouncedAgents.join(', ')}`,
  )
}
function isCurrentScopeDomain(
  value: GameData31CatalogEntity['domain'],
): value is CurrentScopeDomain {
  return value !== 'enemy_mode'
}

function dateOnly(value: string | null | undefined) {
  return typeof value === 'string' ? value.slice(0, 10) : null
}

/** A missing release date remains readable, but cannot move a dated asset past the manifest. */
function scopeTimestamp(value: string | null) {
  if (value === null) return NaN
  // Historical day-only evidence uses the server timezone; timed evidence must
  // retain its offset and hour. Ambiguous local datetimes fail closed.
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return Date.parse(`${value}T00:00:00+08:00`)
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value))
    return NaN
  return Date.parse(value)
}

export function isCurrentScopeReleased(
  releaseAt: string | null,
  asOf: string = currentScopeManifest.effectiveAsOf,
) {
  const release = scopeTimestamp(releaseAt)
  const cutoff = scopeTimestamp(asOf)
  return Number.isFinite(release) && Number.isFinite(cutoff) && release <= cutoff
}

const formalEntries: CurrentScopeManifestEntry[] = gameCurrent31CatalogLedger.entries.map(
  (entry) => {
    const release = sourceLedger.records.find((record) => record.stableId === entry.stableId)
    return {
      stableId: entry.stableId,
      aliases: [],
      domain: entry.entityType as CurrentScopeDomain,
      displayName: entry.displayName,
      identityEvidence: 'formal',
      evidence: 'formal',
      releaseAt: dateOnly(release?.releaseAt),
      releaseState: 'released',
      accountOwnable: true,
      sourceVersion: gameCurrent31CatalogLedger.sourceVersion,
      sourceId:
        release?.sourceUrl ??
        entry.sourceUrl ??
        `${gameCurrent31CatalogLedger.sourceVersion}:${entry.stableId}`,
    }
  },
)

export type ReleasedIdentityScopeCheckEntry = {
  stableId: string
  releaseState: string
  releaseAt: string | null
}
export type ReleasedIdentityScopeEntry = {
  stableId: string
  identityEvidence: string
  releaseState: string
}

/** Official released IDs must resolve into this dated scope; source registries may be broader. */
export function findMissingReleasedIdentityScopeEntries(
  identities: readonly ReleasedIdentityScopeCheckEntry[],
  scope: readonly ReleasedIdentityScopeEntry[],
  asOf: string,
) {
  return identities
    .filter(
      (identity) =>
        identity.releaseState === 'released' &&
        identity.releaseAt !== null &&
        isCurrentScopeReleased(identity.releaseAt, asOf),
    )
    .filter(
      (identity) =>
        !scope.some(
          (entry) =>
            entry.stableId === identity.stableId &&
            entry.identityEvidence === 'formal' &&
            entry.releaseState === 'released',
        ),
    )
    .map((identity) => identity.stableId)
}

function buildScope(
  catalogEntities: readonly GameData31CatalogEntity[],
  gameVersion: string,
  phase: CurrentScopeManifest['phase'],
  effectiveAsOf: string,
) {
  const candidateEntries: CurrentScopeManifestEntry[] = catalogEntities
    .filter((entity): entity is GameData31CatalogEntity & { domain: CurrentScopeDomain } =>
      isCurrentScopeDomain(entity.domain),
    )
    .map((entity) => {
      const sourceIdentity = entity.identity.projectStableId ?? entity.id
      const releasedIdentity = getCurrentReleasedIdentity(sourceIdentity)
      const stableId = releasedIdentity?.stableId ?? resolveCurrentReleasedIdentity(sourceIdentity)
      const officialReleaseAt = releasedIdentity?.releaseAt ?? null
      const releaseAt =
        officialReleaseAt ??
        (typeof entity.fields.releaseAt === 'string' ? entity.fields.releaseAt : null)
      const releaseState = isCurrentScopeReleased(releaseAt, effectiveAsOf)
        ? 'released'
        : 'unreleased'
      return {
        stableId,
        aliases: stableId === entity.id ? [] : [entity.id],
        domain: entity.domain,
        displayName: entity.displayName,
        identityEvidence:
          releasedIdentity && isCurrentScopeReleased(officialReleaseAt, effectiveAsOf)
            ? 'formal'
            : 'candidate',
        evidence: 'candidate',
        releaseAt,
        releaseState,
        accountOwnable:
          releasedIdentity?.releaseState === 'released' && releaseState === 'released',
        sourceVersion: entity.source.sourceVersion,
        sourceId: releasedIdentity?.sourceRefs[0] ?? entity.source.id,
      }
    })

  const entriesById = new Map<string, CurrentScopeManifestEntry>()
  for (const entry of [...formalEntries, ...candidateEntries]) {
    const existing = entriesById.get(entry.stableId)
    if (existing) {
      if (existing.domain !== entry.domain || existing.displayName !== entry.displayName) {
        throw new Error(`current scope identity conflict: ${entry.stableId}`)
      }
      continue
    }
    entriesById.set(entry.stableId, entry)
  }

  const entries = [...entriesById.values()]

  const missingReleasedIdentityIds = findMissingReleasedIdentityScopeEntries(
    currentReleasedIdentityMap.entries,
    entries,
    effectiveAsOf,
  )
  if (missingReleasedIdentityIds.length > 0) {
    throw new Error(
      `current scope missing released identities: ${missingReleasedIdentityIds.join(', ')}`,
    )
  }
  const domains: CurrentScopeDomain[] = ['agent', 'wengine', 'bangboo', 'drive_disc_set']
  const coverage = {
    directoryTotal: entries.length,
    releasedScope: entries.filter((entry) => entry.releaseState === 'released').length,
    accountOwnable: entries.filter((entry) => entry.accountOwnable).length,
    byDomain: Object.fromEntries(
      domains.map((domain) => [domain, entries.filter((entry) => entry.domain === domain).length]),
    ) as Record<CurrentScopeDomain, number>,
  }

  const manifestCore = {
    schema: 'soda-current-scope-manifest/v1' as const,
    id: `current-scope-manifest-${gameVersion}-r1`,
    gameVersion,
    phase,
    effectiveAsOf,
    productionCatalog: {
      sourceVersion: gameCurrent31CatalogLedger.sourceVersion,
      contentHash: gameCurrent31CatalogLedger.contentHash,
      recordCount: gameCurrent31CatalogLedger.entries.length,
      stableEntityCount: new Set(formalEntries.map((entry) => entry.stableId)).size,
    },
    entries,
    coverage,
  }

  const manifest: CurrentScopeManifest = {
    ...manifestCore,
    contentHash: stableContentHash(manifestCore),
  }
  return { manifest, candidateEntries }
}

const scope32 = buildScope(catalogEntities32, '3.2', 'phase_ii', '2026-09-30')
const scope33 = buildScope(catalogEntities33, '3.3', 'phase_ii', gameData33ScopeEffectiveAsOf)
const scopeActive = buildScope(
  catalogEntitiesActive,
  '3.4',
  'phase_ii',
  activeReleaseScopeEffectiveAsOf,
)
/** Historical package identity never depends on the installed selection. */
export const currentScopeManifest32 = scope32.manifest
export const currentScopeManifest33 = scope33.manifest
export const currentScopeManifestActive = scopeActive.manifest
const installedScope =
  currentGameDataSelection.gameVersion === '3.4'
    ? scopeActive
    : currentGameDataSelection.gameVersion === '3.3'
      ? scope33
      : scope32
export const currentScopeManifest = installedScope.manifest

export function getCurrentScopeEntry(identity: string) {
  const stableId = resolveCurrentReleasedIdentity(identity)
  return currentScopeManifest.entries.find((entry) => entry.stableId === stableId) ?? null
}

/** Candidate supplement lookup keeps a candidate lineage from inheriting formal ownership. */
export function getCurrentScopeCandidateEntry(identity: string) {
  const stableId = resolveCurrentReleasedIdentity(identity)
  return (
    installedScope.candidateEntries.find(
      (entry) => entry.stableId === stableId || entry.aliases.includes(identity),
    ) ?? null
  )
}
