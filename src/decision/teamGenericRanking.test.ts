import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import artifact from '../gameDataPacks/generated/generic-team-ranking.v1.json'
import historicalReferences from '../gameDataPacks/data/reviewed-generic-reference-intervals.3.3.json'
import { currentScopeManifest } from '../gameDataPacks/currentScopeManifest'
import {
  createGenericTeamRankingReader,
  currentGenericTeamRankingStatus,
  lookupCurrentGenericTeamRanking,
} from './teamGenericRanking'
import { selectDefaultTeamRecommendationPool } from './defaultTeamRecommendationSelection'
import { projectGenericTeamRating, compareGenericTeamReferences } from './teamGenericRankingMethod'
import { originalTeamRankingCases } from './originalTeamRankingCases'
import { seal } from './teamGenericRanking.compact.testFixture'
import type { TeamRatingResult } from './teamDecisionAuthority'
import { preparedBoxFormationRanking } from './preparedBoxFormationRanking'
import { teamReferenceIntervalSchema } from './teamReferenceInterval'

// Fixed outputs for the nine original pairs from the published 3.4 baseline (38e22ba32).
const currentGraduatedScores = {
  'original-1': [
    [26, 'C'],
    [63, 'B+'],
  ],
  'original-2': [
    [26, 'C'],
    [79, 'A'],
  ],
  'original-3': [
    [86, 'A+'],
    [91, 'S'],
  ],
  'original-4': [
    [94, 'S'],
    [91, 'S'],
  ],
  'original-5': [
    [55, 'B'],
    [93, 'S'],
  ],
  'original-6': [
    [55, 'B'],
    [90, 'S'],
  ],
  'original-7': [
    [57, 'B'],
    [56, 'B'],
  ],
  'original-8': [
    [93, 'S'],
    [84, 'A+'],
  ],
  'original-9': [
    [56, 'B'],
    [79, 'A'],
  ],
} as const

function historicalReference(memberIds: readonly string[]) {
  const key = [...memberIds].sort().join('|')
  const record = historicalReferences.records.find(
    (row) => [...row.memberIds].sort().join('|') === key,
  )!
  const interval = teamReferenceIntervalSchema.parse({
    claimId: record.id,
    ...record.interval,
    scope: 'formed_generic_reference',
    confidence: historicalReferences.confidence,
    sourceRefs: record.sourceRefs,
    conditions: record.conditions,
    limitations: record.limitations,
    rationale: record.rationale,
    referenceIdentity: historicalReferences.analysis.sha256,
  })
  return { status: 'recommended' as const, band: interval.lower, referenceInterval: interval }
}

const ids = (team: readonly string[]) => team.map((id) => 'agent-' + id)
describe('adopted generic ranking and consumer', () => {
  it('provides one current full-domain product authority', () => {
    expect(currentGenericTeamRankingStatus.status).toBe('ready')
    const releasedIds = currentScopeManifest.entries
      .filter(
        (row) => row.domain === 'agent' && row.releaseState === 'released' && row.accountOwnable,
      )
      .map((row) => row.stableId)
      .sort()
    expect([...artifact.agentIds].sort()).toEqual(releasedIds)
    expect(releasedIds).toHaveLength(65)
    expect(currentGenericTeamRankingStatus.coverage?.total).toBe(43_680)
    expect(currentGenericTeamRankingStatus.coverage?.recommended).toBeGreaterThan(100)
    expect(createHash('sha256').update(JSON.stringify(historicalReferences)).digest('hex')).toBe(
      'b724b3ade33e7ca8b0aa479026fcd0b0c66c50da421b5855f3ab6b46958fd8d3',
    )
  })
  it.each(originalTeamRankingCases)(
    '$id keeps historical calibration separate from adopted 3.4 ratings',
    (sample) => {
      const leftMembers = ids(sample.left)
      const rightMembers = ids(sample.right)
      const left = lookupCurrentGenericTeamRanking(leftMembers)
      const right = lookupCurrentGenericTeamRanking(rightMembers)
      const historicalLeft = historicalReference(leftMembers)
      const historicalRight = historicalReference(rightMembers)
      expect(compareGenericTeamReferences(historicalLeft, historicalRight)).toBe(
        sample.referencePreference,
      )
      // The archived T5 proposal never qualified as an adopted interval.
      if (sample.id === 'original-3' || sample.id === 'original-4') {
        expect(historicalRight.referenceInterval.claimId).toBe('local-formed-reference-20261024-T5')
      }
      for (const result of [left, right]) {
        expect(result?.genericOrder).toMatchObject({
          status: 'recommended',
          referenceInterval: null,
        })
      }
      expect(compareGenericTeamReferences(left!.genericOrder!, right!.genericOrder!)).toBe(
        'unrated',
      )
      const catalogHash = currentGenericTeamRankingStatus.contentHash
      const [leftScore, rightScore] = currentGraduatedScores[sample.id]
      expect(preparedBoxFormationRanking(leftMembers, catalogHash)?.graduatedScore).toMatchObject({
        score: leftScore[0],
        band: leftScore[1],
      })
      expect(preparedBoxFormationRanking(rightMembers, catalogHash)?.graduatedScore).toMatchObject({
        score: rightScore[0],
        band: rightScore[1],
      })
    },
  )
  it('retains reviewed directions without inventing a conventional damage owner', () => {
    const team = ids(['sigrid', 'norma', 'astra'])
    const ranking = lookupCurrentGenericTeamRanking(team)
    expect(ranking?.genericOrder?.status).toBe('recommended')
    const result = selectDefaultTeamRecommendationPool(
      [
        {
          candidateId: 'sigrid',
          memberIds: team,
          sourceRecommended: false,
          explicitSelectionOnly: false,
          inferredStrength: false,
          ratingStatus: 'rated',
          ratingBand: 'A+',
          confidence: 'low',
          mechanicallyClosed: false,
          recommendationScore: null,
          sourceExcluded: false,
          teamSystemRanking: ranking,
        },
      ],
      () => null,
    )
    expect(result.defaultIds.has('sigrid')).toBe(true)
  })
  it('does not promote model-only exploration merely because it has a system classification', () => {
    const row = artifact.rows.find((row) => row[3] === 1)!
    const team = row.slice(0, 3).map((i) => artifact.agentIds[i]!)
    const ranking = lookupCurrentGenericTeamRanking(team)
    expect(ranking?.genericOrder).toMatchObject({ status: 'exploration', band: null })
    const modelRating: TeamRatingResult = {
      contract: 'soda-team-decision-authority/v1',
      status: 'rated',
      candidateId: 'model',
      featureFingerprint: 'model-only',
      ratingBand: 'S',
      confidence: 'high',
      explanation: 'diagnostic model',
      tradeoffs: [],
    }
    expect(projectGenericTeamRating(modelRating, ranking)).toMatchObject({
      status: 'rated',
      ratingBand: 'Experimental',
      confidence: 'experimental',
    })
    const result = selectDefaultTeamRecommendationPool(
      [
        {
          candidateId: 'explore',
          memberIds: team,
          sourceRecommended: true,
          explicitSelectionOnly: false,
          inferredStrength: true,
          ratingStatus: 'rated',
          ratingBand: 'S',
          confidence: 'high',
          mechanicallyClosed: true,
          recommendationScore: 100,
          sourceExcluded: false,
          teamSystemRanking: ranking,
        },
      ],
      () => team[0]!,
    )
    expect(result.defaultIds.size).toBe(0)
  })
  it('rejects stale identity without a legacy capacity-rank fallback', () => {
    const content = { ...artifact }
    delete (content as Partial<typeof content>).contentHash
    expect(
      createGenericTeamRankingReader(seal({ ...content, intrinsicIndexContentHash: 'stale' }))
        .status.status,
    ).toBe('unavailable')
  })
  it('rejects duplicate/missing trios even if the caller recomputes its own hash', () => {
    const content = { ...artifact }
    delete (content as Partial<typeof content>).contentHash
    const rows = [...content.rows]
    rows[0] = rows[1]!
    expect(createGenericTeamRankingReader(seal({ ...content, rows })).status.status).toBe(
      'unavailable',
    )
  })
  it('rejects source-free recommended rows and model promotion', () => {
    const content = { ...artifact }
    delete (content as Partial<typeof content>).contentHash
    const sourceKey = Object.keys(content.evidence)[0]! as keyof typeof content.evidence
    const evidence = {
      ...content.evidence,
      [sourceKey]: { ...content.evidence[sourceKey]!, sourceRefs: [] },
    }
    expect(createGenericTeamRankingReader(seal({ ...content, evidence })).status.status).toBe(
      'unavailable',
    )
  })
})
