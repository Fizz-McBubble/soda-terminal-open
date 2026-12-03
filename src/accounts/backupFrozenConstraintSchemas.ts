import { z } from 'zod'
import { statKeySchema } from '../domain/schemas'
import { targetPanelMetricKeys } from '../gameDataPacks/targetPanelSemantics'
import { candidateWarehouseSupportedVersions } from '../gameDataPacks/candidateWarehouseConstraintTypes'

const portfolioBuildSourceSchema = z
  .object({
    id: z.string().min(1),
    url: z.string().min(1),
    sourceVersion: z.string().nullable(),
    checkedAt: z.string().min(1),
    contentHash: z.string().min(1),
    licenseBoundary: z.string().min(1),
    verified: z.boolean(),
    originalSourceVersion: z.string().nullable().optional(),
    authorReviewedVersion: z.string().nullable().optional(),
    retrievedAt: z.string().nullable().optional(),
    pageUpdatedAt: z.string().nullable().optional(),
  })
  .strict()

const portfolioSetPlanSchema = z
  .object({
    pattern: z.enum(['4+2', '2+2+2']),
    primarySetIds: z.array(z.string().min(1)),
    secondarySetIds: z.array(z.string().min(1)),
    sourceText: z.string().optional(),
    priority: z.number().optional(),
    purpose: z.enum(['recommended', 'conditional', 'transition', 'historical']).optional(),
    dependencyFieldPaths: z
      .array(z.enum(['build.drive_disc_sets', 'build.team_bangboo_scenario']))
      .optional(),
    condition: z
      .object({
        sourceId: z.string().min(1),
        sourceUrl: z.string().min(1),
        sourceTextVerified: z.boolean(),
        sourceVersion: z.string().optional(),
        contentHash: z.string().optional(),
        rule: z.discriminatedUnion('kind', [
          z.object({ kind: z.literal('teammate'), agentId: z.string().min(1) }).strict(),
          z.object({ kind: z.literal('teammate_four_piece'), setId: z.string().min(1) }).strict(),
          z
            .object({ kind: z.literal('teammate_not_four_piece'), setId: z.string().min(1) })
            .strict(),
          z.object({ kind: z.literal('electric_team') }).strict(),
          z
            .object({ kind: z.literal('wearer_action'), action: z.literal('wearer_ex_special') })
            .strict(),
          z
            .object({
              kind: z.literal('teammate_specialty_and_action'),
              specialties: z.array(z.enum(['attack', 'rupture', 'armorer'])),
              action: z.enum(['wearer_ex_special', 'team_quick_assist']),
            })
            .strict(),
        ]),
      })
      .strict()
      .optional(),
  })
  .strict()

export const portfolioConstraintSchema = z
  .object({
    agentId: z.string().min(1),
    agentName: z.string().min(1),
    gameVersion: z.enum(candidateWarehouseSupportedVersions),
    status: z.enum(['candidate', 'missing']),
    setPlanReadiness: z.discriminatedUnion('status', [
      z
        .object({
          status: z.literal('executable'),
          pattern: z.enum(['4+2', '2+2+2']),
          primarySetIds: z.array(z.string().min(1)),
          secondarySetIds: z.array(z.string().min(1)),
        })
        .strict(),
      z
        .object({
          status: z.literal('non_executable'),
          reason: z.enum(['missing_secondary_set', 'unresolved_set_roles']),
          missingEvidence: z.string().min(1),
        })
        .strict(),
    ]),
    sources: z.array(portfolioBuildSourceSchema),
    setIds: z.array(z.string().min(1)),
    setPlans: z.array(portfolioSetPlanSchema).optional(),
    unresolvedSetDirections: z.array(z.string()).optional(),
    mainStats: z
      .object({
        4: z.array(statKeySchema).optional(),
        5: z.array(statKeySchema).optional(),
        6: z.array(statKeySchema).optional(),
      })
      .strict(),
    mainStatAlternatives: z
      .array(
        z
          .object({
            slot: z.enum(['4', '5', '6']),
            stats: z.array(statKeySchema),
            purpose: z.enum([
              'transition',
              'personal_damage',
              'anomaly_support',
              'short_fight',
              'secondary',
            ]),
            condition: z.string(),
            automaticEligibility: z.literal(false),
            source: portfolioBuildSourceSchema,
          })
          .strict(),
      )
      .optional(),
    subStatWeights: z.partialRecord(statKeySchema, z.number()),
    reviewedSubStatCandidates: z.array(statKeySchema).optional(),
    reviewedTeamDirectionId: z.string().min(1).optional(),
    reviewedTeamMindscapeByAgentId: z
      .record(z.string().min(1), z.number().int().min(0).max(6).nullable())
      .optional(),
    buildObjective: z.literal('declared_luminize_static_volley32').optional(),
    targetPanelApplicability: z
      .object({
        disposition: z.literal('base_reference_not_applicable'),
        directionId: z.string().min(1),
        reason: z.string().min(1),
      })
      .strict()
      .optional(),
    reviewedTeamDirectionSource: z
      .object({
        postId: z.string().min(1),
        url: z.string().url(),
        contentHash: z.string().min(1),
        bodyHash: z.string().min(1).optional(),
        hashBasis: z.literal('reviewed_claim').optional(),
        sourceVersion: z.string().nullable(),
        targetVersion: z.enum(['3.1', '3.2', '3.4']),
        authorVersion: z.string().optional(),
        localReviewVersion: z.enum(['3.2', '3.4']).optional(),
        localReviewedAt: z.string().optional(),
        localReviewScope: z.string().optional(),
        locator: z
          .object({
            kind: z.enum(['structured_text_span', 'archived_image_region']),
            text: z.string(),
          })
          .strict(),
        secondaryEvidence: z
          .array(
            z
              .object({
                url: z.string().url(),
                contentHash: z.string().min(1),
                sourceVersion: z.string(),
                locator: z.string(),
              })
              .strict(),
          )
          .optional(),
      })
      .strict()
      .refine((source) => source.bodyHash !== undefined || source.hashBasis === 'reviewed_claim')
      .optional(),
    guidanceApplicability: z
      .array(
        z
          .object({
            agentId: z.string().min(1),
            fieldPath: z.string().min(1).optional(),
            status: z.enum(['continuous', 'affected_pending', 'unreviewed_reference', 'missing']),
            version: z.string(),
            source: z
              .object({
                id: z.string().nullable(),
                sourceVersion: z.string().nullable(),
                originalSourceVersion: z.string().nullable(),
                checkedAt: z.string().nullable(),
              })
              .strict(),
            authorReview: z
              .object({
                isExplicitAuthorReview: z.boolean(),
                authorReviewedVersion: z.string().nullable(),
              })
              .strict(),
            localAdoptionReviewId: z.string().nullable(),
            dependencyFingerprint: z.string(),
            isCurrentGuidanceComplete: z.boolean(),
            affectedFieldPaths: z.array(z.string()),
            applicabilityReasons: z.array(z.string()),
          })
          .strict(),
      )
      .optional(),
    wEngineDirections: z.array(z.string()),
    teamAndBangbooPreconditions: z.array(z.string()),
    progressionDirection: z.array(z.string()),
    targetPanel: z
      .object({
        level: z.literal(60),
        values: z.partialRecord(
          z.enum(['atk', 'hp', 'def', 'critRate', 'critDamage']),
          z.union([
            z.number(),
            z
              .object({
                min: z.number(),
                max: z.number().optional(),
                upperOpen: z.boolean().optional(),
              })
              .strict(),
          ]),
        ),
        conditions: z.array(z.string()),
        targetSemantics: z
          .partialRecord(
            z.enum(targetPanelMetricKeys),
            z
              .object({
                requirement: z.enum(['required', 'optional']),
                boundary: z.enum(['minimum', 'cap']),
                observation: z.enum(['out_of_combat', 'in_combat', 'reference']),
              })
              .strict(),
          )
          .optional(),
        sourceIds: z.array(z.string().min(1)),
        label: z.literal('guide_reference_range'),
      })
      .strict()
      .optional(),
    gaps: z.array(z.string()),
    boundary: z.string(),
    contentHash: z.string().min(1),
  })
  .strict()
