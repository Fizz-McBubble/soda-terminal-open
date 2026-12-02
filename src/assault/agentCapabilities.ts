import sourceLedger from '../gameDataPacks/assetSourceLedger.v1.json'
import { reviewedPotentialDefinitions } from '../gameDataPacks/reviewedPotentialDefinitions'
import {
  isPotentialGuideReference,
  reviewedPotentialGuideReferences,
  type PotentialGuideReference,
} from '../gameDataPacks/reviewedPotentialGuideReferences'
import type { PlayerBuildSource } from '../gameDataPacks/playerBuildProfiles'

/**
 * Agent-only maintenance capabilities.  This is deliberately separate from
 * progression values: potential is an independent overlay and never changes
 * mindscape or ordinary skill defaults.
 */
export type AgentCapability = {
  supportsPotentialImage: boolean
  /** Source label, which can be an archive label rather than an introduced version. */
  sourceVersion: string | null
  evidence: 'formal' | 'licensed_wiki_direct' | 'reviewed_guide_direct' | 'pinned_formula_source_32'
  sourceUrl: string | null
  sourceContentHash: string | null
  sourceBinding32?: {
    targetVersion: '3.2'
    upstreamCommit: string
    formulaPath: string
    formulaSha256: string
    status: 'source_registered'
    missingObservationPolicy: 'preserve_unknown'
  }
  missingObservationPolicy?: 'preserve_unknown'
}

type ReviewedPotentialGuideEntry = {
  value: PotentialGuideReference
  source: PlayerBuildSource
}

function isVerifiedPotentialGuideEntry(entry: unknown): entry is ReviewedPotentialGuideEntry {
  if (!entry || typeof entry !== 'object') return false
  const candidate = entry as Partial<ReviewedPotentialGuideEntry>
  const source = candidate.source
  return (
    isPotentialGuideReference(candidate.value) &&
    source?.verified === true &&
    typeof source.url === 'string' &&
    source.url.trim().length > 0 &&
    typeof source.contentHash === 'string' &&
    /^[a-f0-9]{64}$/i.test(source.contentHash)
  )
}

const formalPotentialImageCapabilities: Readonly<Record<string, AgentCapability>> = {
  'agent-ellen': {
    supportsPotentialImage: true,
    sourceVersion: '3.0',
    evidence: 'formal',
    sourceUrl: null,
    sourceContentHash: null,
  },
  'agent-soldier-11': {
    supportsPotentialImage: true,
    sourceVersion: '3.0',
    evidence: 'formal',
    sourceUrl: null,
    sourceContentHash: null,
  },
}

const wikiPotentialImageCapabilities: Readonly<Record<string, AgentCapability>> =
  Object.fromEntries(
    sourceLedger.potentialEligibility.map((entry) => [
      entry.stableId,
      {
        supportsPotentialImage: true,
        sourceVersion: entry.sourceVersion,
        evidence: entry.evidence as Extract<AgentCapability['evidence'], 'licensed_wiki_direct'>,
        sourceUrl: entry.sourceUrl,
        sourceContentHash: entry.sourceContentHash,
      } satisfies AgentCapability,
    ]),
  )

const reviewedGuidePotentialImageCapabilities: Readonly<Record<string, AgentCapability>> =
  Object.fromEntries(
    Object.entries(reviewedPotentialGuideReferences).flatMap(([agentId, entry]) => {
      if (!isVerifiedPotentialGuideEntry(entry)) return []
      return [
        [
          agentId,
          {
            supportsPotentialImage: true,
            // This is deliberately the guide's archive label, not an inferred introduction version.
            sourceVersion: entry.source.sourceVersion,
            evidence: 'reviewed_guide_direct',
            sourceUrl: entry.source.url,
            sourceContentHash: entry.source.contentHash,
          } satisfies AgentCapability,
        ],
      ]
    }),
  )

/**
 * The typed catalog enumerates every non-empty potentialParams subject in the
 * locked current snapshot. Its archived guide source is eligibility evidence,
 * not a Formal numeric claim. Formal and licensed-ledger evidence still wins
 * in the final precedence merge below.
 */
const catalogPotentialImageCapabilities: Readonly<Record<string, AgentCapability>> =
  Object.fromEntries(
    reviewedPotentialDefinitions.map((definition) => [
      definition.agentId,
      {
        supportsPotentialImage: true,
        sourceVersion: definition.source.sourceVersion,
        evidence: 'reviewed_guide_direct',
        sourceUrl: definition.source.url,
        sourceContentHash: definition.source.contentHash,
      } satisfies AgentCapability,
    ]),
  )

/** Formal and licensed-wiki records remain authoritative if evidence overlaps. */
const potentialImageCapabilities: Readonly<Record<string, AgentCapability>> = {
  ...reviewedGuidePotentialImageCapabilities,
  ...catalogPotentialImageCapabilities,
  ...wikiPotentialImageCapabilities,
  ...formalPotentialImageCapabilities,
  // Eligibility comes from this exact newly reviewed source. It is neither a
  // package-wide promotion nor evidence that an account has activated potential.
  'agent-koleda': {
    supportsPotentialImage: true,
    sourceVersion: '3.2',
    evidence: 'pinned_formula_source_32',
    sourceUrl:
      'https://github.com/frzyc/genshin-optimizer/blob/3456cd0f6f5bea10e168074502460dac2fcd6df4/libs/zzz/formula/src/data/char/sheets/Koleda.ts',
    sourceContentHash: '632180C58A583A7024641799AF82A21906D78973C2046A48C2DFB88E21E59C8C',
    sourceBinding32: {
      targetVersion: '3.2',
      upstreamCommit: '3456cd0f6f5bea10e168074502460dac2fcd6df4',
      formulaPath: 'libs/zzz/formula/src/data/char/sheets/Koleda.ts',
      formulaSha256: '632180C58A583A7024641799AF82A21906D78973C2046A48C2DFB88E21E59C8C',
      status: 'source_registered',
      missingObservationPolicy: 'preserve_unknown',
    },
  },
  // 3.4 Phase I Potential Awakenings (潜能激发): preserve_unknown keeps missing account observations empty.
  'agent-vivian': {
    supportsPotentialImage: true,
    sourceVersion: '3.4',
    evidence: 'reviewed_guide_direct',
    sourceUrl: 'https://static.nanoka.cc/zzz/3.4/zh/character/1331.json',
    sourceContentHash: 'cb719ebb6e4dfc896267f89011d52e8afef42911c20654496e69937e3ade8eec',
    missingObservationPolicy: 'preserve_unknown',
  },
  'agent-ju-fufu': {
    supportsPotentialImage: true,
    sourceVersion: '3.4',
    evidence: 'reviewed_guide_direct',
    sourceUrl: 'https://static.nanoka.cc/zzz/3.4/zh/character/1391.json',
    sourceContentHash: '0147956b803c4b26241784b6a933315ef0e6f58fa382e6eac9445c0008709a7b',
    missingObservationPolicy: 'preserve_unknown',
  },
}

export function getAgentCapability(agentId: string): AgentCapability | null {
  return potentialImageCapabilities[agentId] ?? null
}

export function supportsPotentialImage(agentId: string): boolean {
  return getAgentCapability(agentId)?.supportsPotentialImage === true
}

/**
 * Keeps an account's explicit potential observation intact while supplying the
 * planning default only to agents confirmed by the capability ledger.  A
 * missing value is not itself a scanned observation.
 */
export function resolvePotentialImage(
  agentId: string,
  value: number | null | undefined,
): number | undefined {
  if (value !== null && value !== undefined) return value
  const capability = getAgentCapability(agentId)
  if (
    capability?.sourceBinding32?.missingObservationPolicy === 'preserve_unknown' ||
    capability?.missingObservationPolicy === 'preserve_unknown'
  )
    return undefined
  return supportsPotentialImage(agentId) ? 6 : undefined
}
