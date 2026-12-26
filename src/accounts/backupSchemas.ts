import {
  teamExecutionSchema,
  teamExecutionPortfolioSnapshotSchema,
} from './backupTeamExecutionSchemas'
export { teamExecutionPortfolioSnapshotSchema } from './backupTeamExecutionSchemas'
import { portfolioConstraintSchema } from './backupFrozenConstraintSchemas'
import { formedTeamReferenceSchema } from '../application/publicFormedTeamReference'
import { koledaFixedEventConditionsInputSchema32 } from '../application/publicKoledaFixedEventConditions32'
import { savedPlanningBenchmark32Schema } from '../application/publicSavedPlanningBenchmark32'
import {
  planningEventDeclarationsInputShapeGaps32,
  planningEventDeclarationsMetadataGaps32,
} from '../application/publicPlanningEventDeclarations32'
import { z } from 'zod'
import { discGameMarkSchema } from '../domain/discGameMark'
import { assetQuickReadRecoveryLimit } from '../assetQuickRead/quickReadRecoveryFacts'
import {
  developmentComparisonParametersSchema,
  teamDiscFitSchema,
} from './developmentComparisonParametersSchema'
import { rosterSnapshotSchema } from './publicRosterSnapshot'
import { databaseSchemaVersion } from '../db/databaseName'
import { scanImportBatchMetaSchema, scanImportItemSchema } from '../domain/scanImportStaging'
import { storedDiscSchema } from '../domain/discOrderSource'
import { discEvaluationSchema, driveDiscSchema } from '../domain/schemas'
import { accountIdSchema, accountProfileSchema } from './types'
import { ratedTeamPlayIdPattern } from './savedTeamRatingPlayIdentity'
import { accountScopeShape, optimizationResultSchema } from './backupRecordSchemas'
import { authorComparisonAccountFactBindingSchema } from './backupAuthorComparisonSchemas'
import { isSourceResourceGrantDeclaration32 } from '../calculation/sourceMechanismResourceGrantContract32'
import { savedDeclaredLuminizeSettlement32Schema } from './luminizeSavedContract32'
import { luminizeEquipmentComparisonOptionsSchema32 } from '../application/publicLuminizeComparison32'
import { resourceTimelineDeclarationSchema32 } from '../calculation/resourceTimelineDeclarationContract32'
import { refinePlanningResourceTimeline32 } from './resourceTimelineSavedContract32'

export const accountBackupFormat = 'soda-terminal-account-backup'
export const accountBackupFormatVersion = 1
export const vaultBackupFormat = 'soda-terminal-vault-backup'
export const vaultBackupFormatVersion = 1

const preferenceSchema = z.object({
  scopedId: z.string().min(1),
  accountId: accountIdSchema,
  key: z.string().min(1),
  value: z.unknown(),
  updatedAt: z.string().datetime(),
})

// This is an opaque historical snapshot, not a validated/normalized live input.
// Preserve malformed older declarations and source order for account recovery.
// Both localCalculationQueryClientCore and localTargetTeamFitQuery revalidate
// through normalizeReviewedEventConditionDeclarations32 before any runtime;
// comparison/new-save adapters also require that canonical identity.
const historicalEventConditionDeclarationsSchema32 = z
  .unknown()
  .transform(
    (raw) =>
      raw as import('../calculation/reviewedEventConditionDeclarations32').ReviewedEventConditionDeclarations32,
  )

export const targetTeamStandardReferenceResultSchema32 = z
  .object({
    protocol: z.enum([
      'local-standard-s0-a6-3x48-native-objective32',
      'local-formed-key-mindscapes-3x48-native-objective32',
    ]),
    status: z.enum(['metadata', 'selected', 'unsupported']),
    preparedIdentity: z.string().min(1).nullable(),
    referenceFingerprint: z.string().min(1).nullable(),
    sourceBindingFingerprint: z.string().min(1).nullable(),
    potentialByAgentId: z.record(z.string(), z.number().int().min(0).max(6)).optional(),
    referenceCultivation: z
      .array(
        z
          .object({
            agentId: z.string().min(1),
            level: z.number().int().min(1).max(60),
            mindscape: z.number().int().min(0).max(6),
            potential: z.number().int().min(0).max(6).nullable(),
            baseSkillLevel: z.number().int().min(1).max(16),
            effectiveSkillLevel: z.number().int().min(1).max(16),
            coreLevel: z.number().int().min(1).max(7),
            substatRollBudget: z.literal(48),
          })
          .strict(),
      )
      .length(3)
      .refine((rows) => new Set(rows.map((row) => row.agentId)).size === 3)
      .optional(),
    searchDiagnostics: z
      .object({
        evaluations: z.number().int().nonnegative(),
        unknownEvaluations: z.number().int().nonnegative(),
        differentCoverageEvaluations: z.number().int().nonnegative(),
        allDiscreteCombinationsVisited: z.boolean(),
      })
      .strict()
      .refine((row) => row.unknownEvaluations + row.differentCoverageEvaluations <= row.evaluations)
      .optional(),
    metadata: z
      .custom<
        NonNullable<
          import('../application/targetTeamStandardReference32').TargetTeamStandardReferenceResult32['metadata']
        >
      >((value) => planningEventDeclarationsMetadataGaps32(value).length === 0, {
        message: 'standard_reference_metadata_invalid',
      })
      .nullable(),
    selectionIdentity: z.string().min(1).nullable(),
    objectiveIdentity: z.string().min(1).nullable(),
    coverageIdentity: z.string().min(1).nullable(),
    searchCompleteness: z.literal('bounded').nullable(),
    equipment: z.array(
      z
        .object({
          agentId: z.string().min(1),
          engineId: z.string().min(1),
          refinement: z.number().int().min(1).max(5),
          branchIdentity: z.string().min(1),
          discCount: z.number().int().positive(),
          discs: z
            .array(
              driveDiscSchema.pick({
                slot: true,
                setId: true,
                level: true,
                mainStat: true,
                subStats: true,
              }),
            )
            .length(6)
            .optional(),
        })
        .strict()
        .refine(
          (row) =>
            !row.discs ||
            (row.discCount === row.discs.length &&
              new Set(row.discs.map((disc) => disc.slot)).size === 6),
          { message: 'standard_reference_disc_slots_invalid', path: ['discs'] },
        ),
    ),
    consumerBindings: z
      .object({
        status: z.enum(['bound', 'unsupported']),
        selectionIdentity: z.string().min(1),
        capacityReferenceIdentity: z.string().min(1).nullable(),
        supportReferenceIdentity: z.string().min(1).nullable(),
        gaps: z.array(z.string().min(1)),
      })
      .strict()
      .optional(),
    gaps: z.array(z.string().min(1)),
  })
  .strict()
  .superRefine((value, context) => {
    const referenceMemberIds =
      value.metadata?.memberIds ?? value.equipment.map((row) => row.agentId)
    if (
      value.referenceCultivation &&
      referenceMemberIds.length > 0 &&
      (referenceMemberIds.length !== value.referenceCultivation.length ||
        value.referenceCultivation.some((row) => !referenceMemberIds.includes(row.agentId)))
    )
      context.addIssue({
        code: 'custom',
        message: 'standard_reference_cultivation_members_mismatch',
      })
    if (
      value.status === 'selected' &&
      (value.equipment.length !== 3 ||
        !value.preparedIdentity ||
        !value.sourceBindingFingerprint ||
        !value.selectionIdentity ||
        !value.objectiveIdentity ||
        !value.coverageIdentity ||
        value.consumerBindings?.status !== 'bound')
    )
      context.addIssue({
        code: 'custom',
        message: 'standard_reference_selected_result_incomplete',
      })
  })

const targetTeamStandardReferenceRequestSchema32 = z.discriminatedUnion('stage', [
  z
    .object({
      stage: z.literal('prepare'),
      potentialByAgentId: z.record(z.string().min(1), z.number().int().min(0).max(6)).optional(),
    })
    .strict(),
  z
    .object({
      stage: z.literal('select'),
      preparedIdentity: z.string().min(1),
      sourceBindingFingerprint: z.string().min(1),
      declarations: z
        .custom<
          import('../application/publicPlanningEventDeclarations32').PlanningEventDeclarationsInput32
        >((value) => planningEventDeclarationsInputShapeGaps32(value).length === 0, { message: 'standard_reference_declarations_invalid' })
        .optional(),
      potentialByAgentId: z.record(z.string().min(1), z.number().int().min(0).max(6)).optional(),
    })
    .strict(),
])

const candidateRankingTieBreakerSchema = z.enum([
  'fixed_event_output',
  'loadout_score',
  'fewer_swaps',
  'incoming_order',
])
const candidateRankingBasisSchema = z.discriminatedUnion('kind', [
  z
    .object({
      kind: z.literal('functional_capacity'),
      capacityKey: z.string(),
      capacityKind: z.enum(['source_daze_basis', 'shield_generation', 'source_support_target']),
      value: z.number(),
      unit: z.enum(['失衡量', '护盾量', '攻击力', '贯穿力', '%', '系数']),
      contextKey: z.string(),
      coverageIdentity: z.string(),
      direction: z.literal('higher'),
      tieBreakers: z.array(candidateRankingTieBreakerSchema),
    })
    .strict(),
  z
    .object({
      kind: z.literal('panel_target'),
      priorityStat: z.enum(['anomalyProficiency', 'energyRegen', 'sharp', 'source']),
      attackDeficit: z.number(),
      targetValue: z.number().nullable(),
      direction: z.literal('ascending_deficit_then_descending_priority'),
      tieBreakers: z.array(candidateRankingTieBreakerSchema),
    })
    .strict(),
  z
    .object({
      kind: z.literal('fixed_event_output'),
      domain: z.literal('fixed_event_direct_damage'),
      metric: z.literal('total_damage'),
      totalDamage: z.number(),
      planningDps: z.number().nullable(),
      direction: z.literal('higher'),
      tieBreakers: z.array(candidateRankingTieBreakerSchema),
    })
    .strict(),
  z
    .object({
      kind: z.literal('prepared_anomaly_output'),
      domain: z.literal('prepared_anomaly_settlement'),
      metric: z.literal('total_damage'),
      totalDamage: z.number(),
      direction: z.literal('higher'),
      tieBreakers: z.array(candidateRankingTieBreakerSchema),
    })
    .strict(),
  z
    .object({
      kind: z.literal('source_priority'),
      sourcePlanRank: z.number(),
      direction: z.literal('group_partition_only'),
      tieBreakers: z.tuple([]),
    })
    .strict(),
  z
    .object({
      kind: z.literal('unranked'),
      reason: z.enum([
        'no_comparable_peer',
        'coverage_or_target_mismatch',
        'objective_unresolved',
        'producer_eligibility_unavailable',
        'parameter_bound_projection_mismatch',
      ]),
      direction: z.null(),
      tieBreakers: z.tuple([]),
    })
    .strict(),
])
const candidateRankingSchema = z
  .object({
    contract: z.literal('soda-development-candidate-ranking/v1'),
    version: z.string().min(1),
    candidateRarityScope: z.literal('S'),
    source: z.enum([
      'dynamic_objective',
      'prepared_anomaly_settlement',
      'source_and_local_refinement',
    ]),
    comparisonParametersIdentity: z.string().nullable(),
    entries: z.array(
      z
        .object({
          candidateRank: z.number().int().positive(),
          candidateIdentity: z.string(),
          calculationIdentity: z.string().nullable().optional(),
          groupId: z.string(),
          groupRank: z.number().int().positive().nullable(),
          groupSize: z.number().int().positive(),
          comparable: z.boolean(),
          comparisonParametersIdentity: z.string().nullable(),
          recommendedFourPlusTwo: z.boolean().nullable().optional(),
          orderingPolicy: z
            .array(
              z.enum([
                'recommended_4plus2',
                'fixed_event_output',
                'prepared_anomaly_output',
                'functional_capacity',
                'panel_target',
                'loadout_score',
                'fewer_swaps',
                'incoming_order',
              ]),
            )
            .optional(),
          basis: candidateRankingBasisSchema,
        })
        .strict(),
    ),
    identity: z.string(),
  })
  .strict()
const candidateSearchExclusionSchema = z
  .object({
    effectKey: z.string(),
    reason: z.string(),
    fields: z.array(z.string()),
    sourceRefs: z.array(z.string()),
    effectPath: z.string().nullable().optional(),
    recipientAgentIds: z.array(z.string()).nullable().optional(),
    writeFields: z.array(z.string()).optional(),
    resolvedInactive: z.boolean().optional(),
    action: z.string().nullable().optional(),
  })
  .strict()
const candidateSearchDiagnosticsSchema = z
  .object({
    contract: z.literal('soda-personal-search-diagnostics/v1'),
    domain: z.enum(['fixed_event_direct_damage', 'prepared_anomaly_settlement', 'unknown']),
    fixedEvent: z
      .object({
        status: z.enum(['comparable', 'not_comparable', 'unsupported', 'not_evaluated']),
        comparableAlternatives: z.number().int().nonnegative().nullable(),
        baselineState: z
          .enum(['supported', 'limited', 'unknown', 'unsupported', 'stale'])
          .nullable(),
      })
      .strict(),
    functionalUnknown: z.array(
      z
        .object({
          side: z.enum(['baseline', 'candidate']),
          key: z.string(),
          kind: z.string(),
          contextKey: z.string(),
          sourceRefs: z.array(z.string()),
          excluded: z.array(z.string()),
          blockers: z.array(z.string()),
          observations: z.number().int().nonnegative(),
        })
        .strict(),
    ),
    functionalEvidence: z
      .object({
        baseline: z.enum(['not_evaluated', 'unavailable', 'present']),
        baselineStatus: z.string().nullable(),
        baselineBlockers: z.array(z.string()),
        candidatesUnavailable: z.number().int().nonnegative(),
      })
      .strict(),
    excludedEffects: z.array(candidateSearchExclusionSchema),
    unobservedTriggers: z.array(
      z
        .object({
          reason: z.string(),
          fields: z.array(z.string()),
          sourceRefs: z.array(z.string()),
        })
        .strict(),
    ),
    evidenceCounts: z
      .object({
        functionalUnknown: z.number().int().nonnegative(),
        excludedEffects: z.number().int().nonnegative(),
        unobservedTriggers: z.number().int().nonnegative(),
      })
      .strict(),
    physicalAlternatives: z
      .object({
        scope: z.literal('supplied_eligible_s_inventory'),
        evaluatedAssignments: z.number().int().nonnegative(),
        evaluatedAlternatives: z.number().int().nonnegative(),
        status: z.enum(['observed', 'proven_none', 'not_observed', 'not_evaluated']),
      })
      .strict(),
    budget: z
      .object({
        nodes: z
          .object({
            used: z.number().int().nonnegative(),
            limit: z.number().int().nonnegative().nullable(),
          })
          .strict(),
        evaluations: z
          .object({
            used: z.number().int().nonnegative(),
            limit: z.number().int().nonnegative().nullable(),
          })
          .strict(),
        exhausted: z.boolean().nullable(),
      })
      .strict(),
    boundary: z.string(),
  })
  .strict()

const planningSolutionContextSchema = z.object({
  contract: z.literal('soda-solution-context/v1'),
  scope: z.enum(['agent_independent', 'team_joint', 'portfolio_joint']),
  resourcePolicy: z.enum(['advisory', 'within_team_exclusive', 'cross_team_exclusive']),
  sourceCandidateId: z.string().min(1),
  inputFingerprint: z.string().min(1),
  solverMethod: z.string().min(1),
  candidateSearch: z
    .object({
      rankingMethod: z.enum([
        'dynamic_objective',
        'source_and_local_refinement',
        'prepared_anomaly_settlement',
        'comparison_groups',
        'parameter_bound_unranked',
      ]),
      rankingScopes: z
        .array(
          z.enum(['fixed_event_slice', 'declared_event', 'panel_target', 'functional_capacity']),
        )
        .optional(),
      candidateRanking: candidateRankingSchema.optional(),
      diagnostics: candidateSearchDiagnosticsSchema.optional(),
      status: z.enum([
        'not_run',
        'budget_exhausted',
        'proven_infeasible',
        'complete',
        'objective_unresolved',
      ]),
      nodes: z.number().int().nonnegative(),
      evaluations: z.number().int().nonnegative(),
      exactWithinDeclaredModel: z.boolean(),
      productionGameAccuracyCertified: z.literal(false),
    })
    .strict()
    .optional(),
  gameVersion: z.string().min(1),
  knowledgeVersion: z.string().min(1),
  exactVariantKey: z.string().min(1).nullable(),
  ratedTeamPlayId: z.string().regex(ratedTeamPlayIdPattern).optional(),
  developmentTeamDirection: z
    .object({ agentId: z.string().min(1), directionId: z.string().min(1) })
    .strict()
    .optional(),
  scenarioSelection: z
    .custom<
      import('../application/publicPlanningScenarioContract').CurrentPlanningScenarioSelection32
    >(() => true)
    .optional(),
  scenarioIdentity: z.string().optional(),
  standardReference32: targetTeamStandardReferenceResultSchema32.optional(),
  formedTeamReference: formedTeamReferenceSchema.optional(),
  standardReferenceRequest32: targetTeamStandardReferenceRequestSchema32.optional(),
  eventConditionDeclarationsByAgentId: historicalEventConditionDeclarationsSchema32.optional(),
  eventConditionDeclarationsIdentity: z.string().optional(),
  resourceGrantDeclaration32: z
    .custom<
      import('../calculation/sourceMechanismResourceGrants32').SourceResourceGrantDeclaration32
    >(isSourceResourceGrantDeclaration32, {
      message: 'resource_grant_declaration_missing_or_invalid',
    })
    .optional(),
  declaredLuminizeSettlement32: savedDeclaredLuminizeSettlement32Schema.optional(),
  resourceTimelineDeclaration32: resourceTimelineDeclarationSchema32.optional(),
  resourceTimelineDeclarationIdentity32: z.string().min(1).optional(),
  comparisonParameters: developmentComparisonParametersSchema.optional(),
})

const candidateWarehouseSchema = z.object({
  inventoryTransition: z.literal(true).optional(),
  scope: z.enum(['agent', 'team', 'portfolio']),
  totalScore: z.number(),
  loadouts: z.array(
    z.object({
      agentId: z.string().min(1),
      reviewedDiscAlternative: z
        .object({ id: z.string().min(1), sourceHash: z.string().regex(/^fnv1a-[0-9a-f]{8}$/u) })
        .strict()
        .optional(),
      totalScore: z.number(),
      discIds: z.array(z.string().min(1)),
      effectiveRolls: z.number(),
      setPattern: z.enum(['4+2', '2+2+2', 'scattered']),
      degraded: z.boolean(),
    }),
  ),
  boundary: z.string(),
  panelObjectiveNote: z.string().optional(),
})

const teamEquipmentParameterSelectionSchema = z
  .object({
    discFit: teamDiscFitSchema.optional(),
    wEngines: z.array(
      z
        .object({
          agentId: z.string().min(1),
          engineId: z.string().min(1),
          refinement: z.number().int().min(0),
          level: z.number().int().min(0).max(60).optional(),
          ascension: z.number().int().min(0).max(5).optional(),
        })
        .strict(),
    ),
    potentialByAgentId: z.record(z.string().min(1), z.number().int().min(0).max(6)).optional(),
    koledaFixedEventConditions32: koledaFixedEventConditionsInputSchema32.optional(),
    luminizeComparison32: luminizeEquipmentComparisonOptionsSchema32.optional(),
    resourceTimelineDeclaration32: resourceTimelineDeclarationSchema32.optional(),
    bangbooId: z.string().min(1),
    bangbooStars: z.number().int().min(0),
  })
  .strict()

const teamEquipmentParametersSchema = teamEquipmentParameterSelectionSchema
  .extend({
    source: z.enum(['source_defaults', 'player_confirmed']),
  })
  .strict()

export const teamPortfolioBuildIntentSchema = z
  .object({
    contract: z.literal('soda-build-intent/v1'),
    scope: z.literal('portfolio_joint'),
    resourcePolicy: z.literal('cross_team_exclusive'),
    agentIds: z.array(z.string().min(1)),
    recommendations: z.array(
      z
        .object({
          agentId: z.string().min(1),
          constraint: portfolioConstraintSchema.nullable(),
        })
        .strict(),
    ),
    teamCount: z.union([z.literal(2), z.literal(3)]),
    lockedCandidateIds: z.array(z.string().min(1)),
    equipmentParametersByCandidateId: z
      .record(z.string().min(1), teamEquipmentParameterSelectionSchema)
      .optional(),
    resolvedTeams: z
      .array(z.tuple([z.string().min(1), z.string().min(1), z.string().min(1)]))
      .optional(),
    agentPotentialById: z.record(z.string().min(1), z.number().int().min(0).nullable()).optional(),
    agentMindscapeById: z
      .record(z.string().min(1), z.number().int().min(0).max(6).nullable())
      .optional(),
    selectedDirectionIdByAgentId: z.record(z.string().min(1), z.string().min(1)).optional(),
    fingerprint: z.string().min(1),
  })
  .strict()

const teamPortfolioDiscChoicesSchema = z
  .object({
    contract: z.literal('soda-team-portfolio-disc-choices/r1'),
    loadouts: z.array(
      z
        .object({
          agentId: z.string().min(1),
          choices: z.array(
            z
              .object({
                discId: z.string().min(1),
                score: z.number().finite(),
                mainStatScore: z.number().finite(),
                subStatScore: z.number().finite(),
                effectiveLines: z.number().int().nonnegative(),
                effectiveRolls: z.number().int().nonnegative(),
                wastedUpgrades: z.number().int().nonnegative(),
                reasons: z.array(z.string()),
              })
              .strict(),
          ),
        })
        .strict(),
    ),
  })
  .strict()

const planningDraftSchema = z
  .object({
    scopedId: z.string().min(1),
    accountId: accountIdSchema,
    id: z.string().min(1),
    kind: z.enum(['agent', 'team']),
    name: z.string().min(1),
    state: z.enum(['draft', 'saved']),
    selection: z.object({
      agentIds: z.array(z.string()),
      bangbooId: z.string().nullable(),
      scenario: z.string(),
    }),
    manualOverrides: z.object({
      wEngineDirection: z.string(),
      discDirection: z.string(),
      progressionDirection: z.string(),
      notes: z.string(),
    }),
    knowledgeRefs: z.array(
      z.object({
        profileId: z.string(),
        status: z.enum(['formal', 'candidate', 'missing']),
        version: z.string(),
        source: z.string(),
      }),
    ),
    warehouseRefs: z.array(z.string()),
    solutionContext: planningSolutionContextSchema.optional(),
    savedRole: z.enum(['current_reference', 'history']).optional(),
    candidateWarehouse: candidateWarehouseSchema.optional(),
    teamExecutionSnapshot: teamExecutionSchema.optional(),
    teamPortfolioSnapshot: teamExecutionPortfolioSnapshotSchema.optional(),
    teamPortfolioBuildIntent: teamPortfolioBuildIntentSchema.optional(),
    teamPortfolioDiscChoices: teamPortfolioDiscChoicesSchema.optional(),
    teamEquipmentParameters: teamEquipmentParametersSchema.optional(),
    planningBenchmark32: savedPlanningBenchmark32Schema.optional(),
    teamAccountFactBinding: authorComparisonAccountFactBindingSchema.optional(),
    comparisonCapability: z.enum(['formal', 'direction']),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
    revision: z.number().int().nonnegative(),
  })
  .superRefine(refinePlanningResourceTimeline32)
  .superRefine((plan, context) => {
    const reference = plan.solutionContext?.formedTeamReference
    if (
      reference &&
      (plan.kind !== 'team' ||
        [...plan.selection.agentIds].sort().join('|') !==
          reference.members
            .map((row) => row.agentId)
            .sort()
            .join('|'))
    ) {
      context.addIssue({
        code: 'custom',
        path: ['solutionContext', 'formedTeamReference'],
        message: '成型参考必须属于当前方案的同一组三人。',
      })
    }
  })

const accountBackupDataSchema = z.object({
  driveDiscs: z.array(storedDiscSchema.extend(accountScopeShape)),
  discEvaluations: z.array(discEvaluationSchema.extend(accountScopeShape)),
  scanBatches: z.array(scanImportBatchMetaSchema.extend(accountScopeShape)),
  scanItems: z.array(scanImportItemSchema.extend(accountScopeShape)),
  roster: rosterSnapshotSchema.nullable(),
  optimizationResults: z.array(optimizationResultSchema),
  preferences: z.array(preferenceSchema),
  planningDrafts: z.array(planningDraftSchema).default([]),
})

const accountBackupCountsSchema = z.object({
  driveDiscs: z.number().int().nonnegative(),
  discEvaluations: z.number().int().nonnegative(),
  scanBatches: z.number().int().nonnegative(),
  scanItems: z.number().int().nonnegative(),
  roster: z.number().int().min(0).max(1),
  optimizationResults: z.number().int().nonnegative(),
  preferences: z.number().int().nonnegative(),
  planningDrafts: z.number().int().nonnegative().default(0),
})

export const accountBackupSchema = z.object({
  format: z.literal(accountBackupFormat),
  formatVersion: z.literal(accountBackupFormatVersion),
  exportedAt: z.string().datetime(),
  databaseSchemaVersion: z.number().int().positive().max(databaseSchemaVersion),
  account: accountProfileSchema,
  dataPackRefs: z.object({
    gameDataVersion: z.string().min(1),
    buildKnowledgeVersion: z.string().min(1).nullable(),
    rotationId: z.string().min(1).nullable(),
  }),
  counts: accountBackupCountsSchema,
  data: accountBackupDataSchema,
  // Only the current inventory and the pre-import states of the saved recoveries.
  quickReadMarkBindings: z
    .array(
      z
        .object({
          batchId: z.string().regex(/^asset-quick-read-[a-f0-9]{64}$/),
          capturedAt: z.string().datetime({ offset: true }),
          warehouseTotal: z.number().int().min(1).max(3000).optional(),
          marks: z.record(
            z.string().regex(/^asset-quick-read:[1-9][0-9]{0,9}$/),
            discGameMarkSchema,
          ),
          evidenceHash: z.string().regex(/^sha256:[a-f0-9]{64}$/),
        })
        .strict(),
    )
    .max(assetQuickReadRecoveryLimit + 1)
    .optional(),
  quickReadRecoveryBinding: z
    .object({
      recoveryKeys: z.array(z.string().regex(/^asset-quick-read-recovery-[a-f0-9]{64}$/)),
      afterExportHash: z.string().regex(/^sha256:[a-f0-9]{64}$/),
    })
    .optional(),
})

export const vaultBackupSchema = z.object({
  format: z.literal(vaultBackupFormat),
  formatVersion: z.literal(vaultBackupFormatVersion),
  exportedAt: z.string().datetime(),
  databaseSchemaVersion: z.number().int().positive().max(databaseSchemaVersion),
  accounts: z.array(accountBackupSchema),
})

export type AccountBackup = z.infer<typeof accountBackupSchema>
export type VaultBackup = z.infer<typeof vaultBackupSchema>

export type AccountBackupPreflight = {
  success: boolean
  backup?: AccountBackup
  errors: string[]
  playerValidationMessage?: string
  conflicts: string[]
  risks: string[]
  identity?: AccountBackupIdentity
  existingAccountName?: string
}

export type AccountBackupIdentity = 'same_id' | 'same_name_different_id' | 'new_account'
