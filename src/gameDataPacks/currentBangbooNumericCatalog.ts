import { z } from 'zod'
import rawCatalog from './generated/current-bangboo-numeric-catalog.v1.json'
import reviewedBangboo34 from './data/reviewed-bangboo-numeric.3.4.json' with { type: 'json' }
import reviewedContinuity from './reviewedBangbooContinuity32.json'
import { currentGameDataSelection } from './currentGameDataSelection'
import { stableContentHash } from './types'

const ascensionSchema = z.object({
  hp: z.number(),
  attack: z.number(),
  defence: z.number(),
  critRate: z.number().nonnegative(),
  critDamage: z.number().nonnegative(),
})
const propertySchema = z.object({
  key: z.string().min(1),
  main: z.number(),
  growth: z.number(),
  format: z.literal('%'),
})
const itemSchema = z.object({
  stableId: z.string().regex(/^bangboo-/),
  gameId: z.string().regex(/^\d+$/),
  playerName: z.string().min(1),
  englishName: z.string().min(1),
  codename: z.string().min(1),
  rarity: z.enum(['S', 'A']),
  stats: z.object({
    hpBase: z.number().positive(),
    hpUpgrade: z.number().positive(),
    attackBase: z.number().positive(),
    attackUpgrade: z.number().positive(),
    defenceBase: z.number().positive(),
    defenceUpgrade: z.number().positive(),
    breakStun: z.number().positive(),
    anomalyMastery: z.number().positive(),
    critRate: z.number().nonnegative(),
    critDamage: z.number().nonnegative(),
    penetrationRatio: z.number().nonnegative(),
    ascensionByLevelCap: z.object({
      '10': ascensionSchema,
      '20': ascensionSchema,
      '30': ascensionSchema,
      '40': ascensionSchema,
      '50': ascensionSchema,
      '60': ascensionSchema,
    }),
  }),
  skills: z
    .array(
      z.object({
        slot: z.enum(['a', 'b', 'c']),
        role: z.enum(['active', 'additional_ability', 'chain']),
        name: z.string().min(1),
        levelCount: z.number().int().positive(),
        levelParams: z.array(z.string()).min(1).max(10),
        paramRefs: z.array(z.string().regex(/^\d+$/)),
        semanticSha256: z.string().regex(/^[A-F0-9]{64}$/),
      }),
    )
    .min(2)
    .max(3),
  skillProps: z
    .array(
      z.object({
        skillId: z.string().regex(/^\d+$/),
        elementAccumulationValue: z.number().nonnegative(),
        properties: z.array(propertySchema),
      }),
    )
    .min(1),
  source: z.object({
    url: z.string().url(),
    sha256: z.string().regex(/^[A-F0-9]{64}$/),
    license: z.literal('unknown'),
  }),
})

const catalogSchema = z.object({
  schema: z.literal('soda-current-bangboo-numeric-catalog/v1'),
  gameVersion: z.literal('3.1-phase-ii'),
  generatedFrom: z.object({
    source: z.literal('https://static.nanoka.cc/zzz/3.1'),
    upstreamGenerator: z.string().min(1),
    boundary: z.string().min(1),
    ascensionSupplement: z.object({
      sourceVersions: z.tuple([z.literal('3.2'), z.literal('3.3')]),
      boundary: z.string().min(1),
      sources: z
        .array(
          z.object({
            gameId: z.string().regex(/^\d+$/),
            sourceVersion: z.enum(['3.2', '3.3']),
            url: z.string().url(),
            sha256: z.string().regex(/^[A-F0-9]{64}$/),
            bytes: z.number().int().positive(),
          }),
        )
        .length(82),
    }),
    sourceReplay: z
      .object({
        schema: z.literal('soda-bangboo-source-replay/v1'),
        adoptedSourceVersion: z.literal('3.1'),
        adoptedGameVersion: z.literal('3.1-phase-ii'),
        adoptedUpstreamGenerator: z.string().min(1),
        sourceManifestSha256: z.string().regex(/^[A-F0-9]{64}$/),
        status: z.literal('verified_numeric_and_semantic_continuity'),
        adoptedEntities: z.literal(41),
        candidateEntities: z.literal(41),
        byteIdenticalDetails: z.literal(41),
        differences: z.array(z.unknown()).length(0),
        historicalIndexVerified: z.literal(false),
        autoAdopt: z.literal(false),
      })
      .passthrough()
      .optional(),
  }),
  coverage: z.object({
    entities: z.literal(41),
    statCurves: z.literal(41),
    skillSemanticRecords: z.number().int().positive(),
    skillPropertyRecords: z.number().int().positive(),
  }),
  items: z.array(itemSchema).length(41),
  contentHash: z.string().regex(/^[A-F0-9]{64}$/),
})

const historicalCatalog = catalogSchema.parse(rawCatalog)

/** Source version stays historical; current evaluation requires an exact reviewed binding. */
export function validateBangbooContinuity32(raw: unknown, review: typeof reviewedContinuity) {
  const parsed = catalogSchema.safeParse(raw)
  if (!parsed.success) return false
  const catalog = parsed.data
  if (
    catalog.generatedFrom.sourceReplay &&
    catalog.generatedFrom.sourceReplay.adoptedUpstreamGenerator !==
      catalog.generatedFrom.upstreamGenerator
  )
    return false
  if (
    review.sourceKind !== 'release' ||
    review.reviewedForVersion !== '3.2-phase-ii' ||
    review.pending !== 0 ||
    review.historicalBaselineCatalogContentHash !==
      '71ACF4A0754F975D27CAF88B74911F234ADAF93162495BB10BBA78946CED0A85' ||
    review.baselineCatalogContentHash !== catalog.contentHash ||
    review.ascensionSupplementFingerprint !==
      stableContentHash(catalog.generatedFrom.ascensionSupplement) ||
    review.releaseSource.commit !== '1277ebca4b8a7a6c3bcbaac6d5708dc9f4a55f23' ||
    !review.releaseSource.releaseLabel.includes('PRODWin3.2.0_') ||
    review.releaseSource.tableHashes.length !== 14 ||
    new Set(review.releaseSource.tableHashes.map((entry) => entry.path)).size !== 14 ||
    review.releaseSource.tableHashes.some((entry) => !/^[A-F0-9]{64}$/.test(entry.sha256)) ||
    catalog.generatedFrom.ascensionSupplement.sources.some(
      (source) =>
        source.url !==
        `https://static.nanoka.cc/zzz/${source.sourceVersion}/zh/bangboo/${source.gameId}.json`,
    ) ||
    new Set(
      catalog.generatedFrom.ascensionSupplement.sources.map(
        (source) => `${source.sourceVersion}:${source.gameId}`,
      ),
    ).size !== 82 ||
    catalog.items.some(
      (item) =>
        !['3.2', '3.3'].every((version) =>
          catalog.generatedFrom.ascensionSupplement.sources.some(
            (source) => source.gameId === item.gameId && source.sourceVersion === version,
          ),
        ),
    ) ||
    review.rows.length !== catalog.items.length ||
    new Set(review.rows.map((row) => row.stableId)).size !== catalog.items.length
  )
    return false
  return catalog.items.every((item) => {
    const row = review.rows.find((row) => row.stableId === item.stableId)
    const historical = structuredClone(item)
    for (const ascension of Object.values(historical.stats.ascensionByLevelCap)) {
      delete (ascension as Partial<typeof ascension>).critRate
      delete (ascension as Partial<typeof ascension>).critDamage
    }
    return (
      row?.gameId === item.gameId &&
      row.historicalItemFingerprint === stableContentHash(historical) &&
      row.itemFingerprint === stableContentHash(item) &&
      row.historicalSource.url === item.source.url &&
      row.historicalSource.sha256 === item.source.sha256 &&
      row.targetVersion === '3.2' &&
      ['reviewed_field_continuity', 'reviewed_current_fields_with_text_change'].includes(
        row.status,
      ) &&
      row.numericFieldsVerified === 11 &&
      row.ascensionCapsVerified === 6 &&
      row.skillPropertyRecordsVerified === item.skillProps.length &&
      row.skillLevelRecordsVerified === item.skills.length
    )
  })
}

if (!validateBangbooContinuity32(historicalCatalog, reviewedContinuity))
  throw new Error('Bangboo current 3.2 source continuity binding failed.')

const bangboo34Items = reviewedBangboo34.items.map((item) => {
  // The 3.4 source stores ratio fields in basis points, including ascension bonuses.
  const ratios = <T extends { critRate: number; critDamage: number }>(stats: T) => ({
    ...stats,
    critRate: stats.critRate / 10_000,
    critDamage: stats.critDamage / 10_000,
  })
  return itemSchema.parse({
    ...item,
    stats: {
      ...ratios(item.stats),
      penetrationRatio: item.stats.penetrationRatio / 10_000,
      ascensionByLevelCap: Object.fromEntries(
        Object.entries(item.stats.ascensionByLevelCap).map(([cap, stats]) => [cap, ratios(stats)]),
      ),
    },
  })
})

export const currentBangbooNumericCatalog = {
  ...historicalCatalog,
  sourceVersion: historicalCatalog.gameVersion,
  reviewedForVersion: reviewedContinuity.reviewedForVersion,
  continuityReview: reviewedContinuity,
  get items() {
    return currentGameDataSelection.gameVersion === '3.4'
      ? [...historicalCatalog.items, ...bangboo34Items]
      : historicalCatalog.items
  },
}
const byStableId33 = new Map(historicalCatalog.items.map((item) => [item.stableId, item] as const))
const byStableId34 = new Map([
  ...historicalCatalog.items.map((item) => [item.stableId, item] as const),
  ...bangboo34Items.map((item) => [item.stableId, item] as const),
])

export function getCurrentBangbooNumericData(stableId: string) {
  return (
    (currentGameDataSelection.gameVersion === '3.4' ? byStableId34 : byStableId33).get(stableId) ??
    null
  )
}

export function projectCurrentBangbooStats(input: {
  stableId: string
  level: number
  ascensionLevelCap: 10 | 20 | 30 | 40 | 50 | 60
}) {
  const item = getCurrentBangbooNumericData(input.stableId)
  if (
    !item ||
    !Number.isInteger(input.level) ||
    input.level < 1 ||
    input.level > input.ascensionLevelCap ||
    ![10, 20, 30, 40, 50, 60].includes(input.ascensionLevelCap)
  ) {
    return { status: 'unsupported' as const }
  }
  const levelCapKey = String(input.ascensionLevelCap) as '10' | '20' | '30' | '40' | '50' | '60'
  const ascension = item.stats.ascensionByLevelCap[levelCapKey]
  return {
    status: 'supported' as const,
    hp: Math.floor(
      item.stats.hpBase + ((input.level - 1) * item.stats.hpUpgrade) / 10000 + ascension.hp,
    ),
    attack: Math.floor(
      item.stats.attackBase +
        ((input.level - 1) * item.stats.attackUpgrade) / 10000 +
        ascension.attack,
    ),
    defence: Math.floor(
      item.stats.defenceBase +
        ((input.level - 1) * item.stats.defenceUpgrade) / 10000 +
        ascension.defence,
    ),
    breakStun: item.stats.breakStun,
    anomalyMastery: item.stats.anomalyMastery,
    critRate: item.stats.critRate + ascension.critRate,
    critDamage: item.stats.critDamage + ascension.critDamage,
    penetrationRatio: item.stats.penetrationRatio,
  }
}

export function resolveCurrentBangbooSkillProperty(input: {
  stableId: string
  skillId: string
  propertyKey: string
  skillLevel: number
}) {
  const item = getCurrentBangbooNumericData(input.stableId)
  const property = item?.skillProps
    .find((skill) => skill.skillId === input.skillId)
    ?.properties.find((entry) => entry.key === input.propertyKey)
  if (
    !property ||
    !Number.isInteger(input.skillLevel) ||
    input.skillLevel < 1 ||
    input.skillLevel > 10
  ) {
    return { status: 'unsupported' as const }
  }
  return {
    status: 'supported' as const,
    value: (property.main + property.growth * (input.skillLevel - 1)) / 10000,
    format: property.format,
  }
}
