import { normalizeAlias, resolveStat } from './discImportStats'

import type { DriveDisc, DriveDiscDataManifest, DriveDiscSet } from './schemas'
import { storedDiscSchema } from './discOrderSource'
import { driveDiscFactIdentity } from './driveDiscFactIdentity'
import { mainSubStatConflictIndices } from './discStatValidity'
import { matchesSSubStatValue } from './discScoringInput'
import { isZodExportInput, normalizeZodDriveDiscs, zodDriveDiscAdapterId } from './zodImportAdapter'
import {
  driveDiscImportFormat,
  driveDiscImportFormatVersion,
  standardDriveDiscImportSchema,
  type StandardDriveDiscImport,
} from './discImportSchema'
export {
  driveDiscImportFormat,
  driveDiscImportFormatVersion,
  standardDriveDiscImportSchema,
} from './discImportSchema'
type StandardImportDisc = StandardDriveDiscImport['discs'][number]

export type DriveDiscImportSetIdentity = Pick<
  DriveDiscSet,
  'id' | 'name' | 'englishName' | 'aliases'
> & { evidenceOnly?: boolean; effectStatus?: 'formal' | 'candidate' }

type ImportContext = {
  driveDiscSets: DriveDiscSet[]
  driveDiscSetIdentities?: DriveDiscImportSetIdentity[]
  driveDiscRules?: DriveDiscDataManifest['rules']
  gameDataVersion: string
  existingDiscs?: DriveDisc[]
  now?: string
  batchId?: string
}

export type DriveDiscImportIssue = {
  index: number
  message: string
  field?: string
}

export type DriveDiscImportItem = {
  index: number
  status: 'ready' | 'skipped' | 'failed'
  disc?: DriveDisc
  fingerprint?: string
  matchedDiscId?: string
  ambiguousMatch?: boolean
  unchangedPanelIds?: readonly string[]
  issues: DriveDiscImportIssue[]
}

export type DriveDiscImportPreflight = {
  format: typeof driveDiscImportFormat
  formatVersion: typeof driveDiscImportFormatVersion
  batchId: string
  sourceAdapter: string
  readyDiscs: DriveDisc[]
  items: DriveDiscImportItem[]
  summary: {
    total: number
    ready: number
    skipped: number
    failed: number
  }
}

export type DriveDiscImportAdapter = {
  id: string
  canParse(input: unknown): boolean
  normalize(input: unknown): StandardDriveDiscImport
}

function resolveSet(input: StandardImportDisc, driveDiscSets: DriveDiscImportSetIdentity[]) {
  if (input.setId) {
    const direct = driveDiscSets.find((set) => set.id === input.setId)
    if (direct) return direct
  }
  const normalizedName = normalizeAlias(input.setName ?? '')
  return driveDiscSets.find((set) =>
    [set.name, set.englishName, ...(set.aliases ?? [])].some(
      (alias) => alias && normalizeAlias(alias) === normalizedName,
    ),
  )
}

function stableHash(value: string) {
  let hash = 2166136261
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0).toString(36)
}

function createFingerprint(
  disc: Omit<DriveDisc, 'id' | 'createdAt' | 'updatedAt' | 'dataVersion'>,
) {
  const subStats = [...disc.subStats]
    .sort((left, right) => left.stat.localeCompare(right.stat))
    .map((item) => `${item.stat}:${item.value}:${item.upgrades}`)
    .join('|')
  return stableHash(
    [
      disc.importSource?.adapter,
      disc.importSource?.sourceId,
      disc.setId,
      disc.slot,
      disc.level,
      disc.rarity ?? 'S',
      disc.mainStat,
      subStats,
    ].join('::'),
  )
}

function createBatchId(input: StandardDriveDiscImport, now: string) {
  return (
    input.batch.id ?? `import-${stableHash(`${input.source.adapter}:${now}:${input.discs.length}`)}`
  )
}

function toDriveDisc(
  input: StandardImportDisc,
  context: Required<Pick<ImportContext, 'driveDiscSets' | 'gameDataVersion' | 'now' | 'batchId'>> &
    Pick<ImportContext, 'driveDiscRules' | 'driveDiscSetIdentities'>,
  source: StandardDriveDiscImport['source'],
  index: number,
): DriveDiscImportItem {
  const issues: DriveDiscImportIssue[] = []
  const resolvedSet = resolveSet(input, [
    ...context.driveDiscSets,
    ...(context.driveDiscSetIdentities ?? []),
  ])
  const setId = resolvedSet?.id
  if (!setId) issues.push({ index, field: 'set', message: '无法识别驱动盘套装。' })
  if (resolvedSet?.evidenceOnly) {
    issues.push({ index, field: 'set', message: '套装仅有截图证据，尚未完成公开数据核验。' })
  }
  const mainStat = resolveStat(input.mainStat)
  if (!mainStat)
    issues.push({ index, field: 'mainStat', message: `无法识别主词条：${input.mainStat}` })

  const subStats = input.subStats.flatMap((subStat, subIndex) => {
    const stat = resolveStat(subStat.stat)
    if (!stat) {
      issues.push({
        index,
        field: `subStats.${subIndex}.stat`,
        message: `无法识别副词条：${subStat.stat}`,
      })
      return []
    }
    return [{ stat, value: subStat.value, upgrades: subStat.upgrades }]
  })

  const rules = context.driveDiscRules
  for (const subIndex of mainSubStatConflictIndices(
    mainStat,
    input.subStats.map((row) => ({ stat: resolveStat(row.stat) })),
  )) {
    issues.push({
      index,
      field: `subStats.${subIndex}.stat`,
      message: '副词条不能与主词条相同。',
    })
  }
  if (mainStat && rules) {
    const allowed = rules.mainStatsBySlot[String(input.slot)] ?? []
    if (!allowed.includes(mainStat)) {
      issues.push({
        index,
        field: 'mainStat',
        message: `${input.slot} 号位不允许主词条 ${input.mainStat}。`,
      })
    }
  }
  if (rules) {
    const maxLevel = rules.maxLevelByRarity[input.rarity]
    if (input.level > maxLevel) {
      issues.push({ index, field: 'level', message: `${input.rarity} 级驱动盘等级超出上限。` })
    }
    for (const [subIndex, subStat] of (input.rarity === 'S' ? subStats : []).entries()) {
      if (!matchesSSubStatValue(subStat.stat, subStat.value, subStat.upgrades, rules)) {
        issues.push({
          index,
          field: `subStats.${subIndex}.value`,
          message: `副词条 ${subStat.stat} 的数值与强化次数不匹配。`,
        })
      }
    }
    if (new Set(subStats.map((subStat) => subStat.stat)).size !== subStats.length) {
      issues.push({ index, field: 'subStats', message: '副词条存在重复字段。' })
    }
  }

  if (!setId || !mainStat || issues.length) return { index, status: 'failed', issues }

  const sourceId = input.sourceId ?? input.id
  const base = {
    setId,
    slot: input.slot,
    level: input.level,
    rarity: input.rarity,
    mainStat,
    subStats,
    locked: input.locked,
    favorite: false,
    tags: [],
    importBatchId: context.batchId,
    importSource: {
      adapter: source.adapter,
      sourceId,
      sourceFile: source.sourceFile,
      capturedAt: source.capturedAt,
      detailPanel: source.detailPanel,
    },
  } satisfies Omit<DriveDisc, 'id' | 'createdAt' | 'updatedAt' | 'dataVersion'>
  const fingerprint = createFingerprint(base)
  const parsed = storedDiscSchema.safeParse({
    ...base,
    id: `imported-disc-${fingerprint}`,
    importFingerprint: fingerprint,
    createdAt: context.now,
    updatedAt: context.now,
    dataVersion: context.gameDataVersion,
  })

  if (!parsed.success) {
    return {
      index,
      status: 'failed',
      fingerprint,
      issues: [
        {
          index,
          message: parsed.error.issues[0]?.message ?? '驱动盘数据不合法。',
        },
      ],
    }
  }

  return { index, status: 'ready', disc: parsed.data, fingerprint, issues: [] }
}

const standardAdapter: DriveDiscImportAdapter = {
  id: 'soda-terminal-standard',
  canParse(input) {
    return (
      !!input &&
      typeof input === 'object' &&
      (input as Record<string, unknown>).format === driveDiscImportFormat
    )
  },
  normalize(input) {
    return standardDriveDiscImportSchema.parse(input)
  },
}

function normalizeScannerDisc(input: Record<string, unknown>) {
  const main = input.mainStat ?? input.main_stat ?? input.main
  const subStats = input.subStats ?? input.sub_stats ?? input.substats ?? []
  return {
    id: typeof input.id === 'string' ? input.id : undefined,
    setId: typeof input.setId === 'string' ? input.setId : undefined,
    setName:
      typeof input.setName === 'string'
        ? input.setName
        : typeof input.set === 'string'
          ? input.set
          : typeof input.equipmentSet === 'string'
            ? input.equipmentSet
            : undefined,
    slot: Number(input.slot ?? input.position),
    level: Number(input.level ?? input.enhancement ?? 0),
    rarity: input.rarity,
    mainStat: String(main ?? ''),
    subStats: Array.isArray(subStats)
      ? subStats.map((subStat) => {
          const item = subStat as Record<string, unknown>
          return {
            stat: String(item.stat ?? item.name ?? ''),
            value: Number(item.value ?? 0),
            upgrades: Number(item.upgrades ?? item.upgrade ?? item.rolls ?? 0),
          }
        })
      : [],
    locked: Boolean(input.locked ?? input.lock),
    sourceId: typeof input.uid === 'string' ? input.uid : undefined,
  }
}

const scannerAdapter: DriveDiscImportAdapter = {
  id: 'zzz-scanner-compatible',
  canParse(input) {
    if (!input || typeof input !== 'object') return false
    return (
      Array.isArray((input as Record<string, unknown>).drive_discs) ||
      Array.isArray((input as Record<string, unknown>).discs)
    )
  },
  normalize(input) {
    const object = input as Record<string, unknown>
    const rawDiscs = (object.drive_discs ?? object.discs) as Record<string, unknown>[]
    return standardDriveDiscImportSchema.parse({
      format: driveDiscImportFormat,
      formatVersion: driveDiscImportFormatVersion,
      source: {
        adapter: scannerAdapter.id,
        sourceFile: typeof object.source === 'string' ? object.source : 'scan_data.json',
        capturedAt: typeof object.scanned_at === 'string' ? object.scanned_at : undefined,
        detailPanel:
          typeof object.resolution === 'string'
            ? { resolution: object.resolution, region: 'DETAIL' }
            : undefined,
      },
      batch: {
        id: typeof object.batch_id === 'string' ? object.batch_id : undefined,
      },
      discs: rawDiscs.map(normalizeScannerDisc),
    })
  },
}

const zodAdapter: DriveDiscImportAdapter = {
  id: zodDriveDiscAdapterId,
  canParse(input) {
    return isZodExportInput(input)
  },
  normalize(input) {
    return normalizeZodDriveDiscs(input as Record<string, unknown>)
  },
}

const adapters = [standardAdapter, zodAdapter, scannerAdapter]

function getAdapter(input: unknown) {
  return adapters.find((adapter) => adapter.canParse(input))
}

// ZOD IDs are local to the exporter. Match exact panels across import sources,
// never by list position. Only new copies carry their own source row directly.
function reconcileZodDiscs(items: DriveDiscImportItem[], existing: readonly DriveDisc[]) {
  const byPanel = new Map<string, DriveDisc[]>()
  const incomingCounts = new Map<string, number>()
  const unchangedPanels = new Map<string, string[]>()
  const taken = new Set<string>()
  const usedIds = new Set(existing.map((d) => d.id))
  for (const disc of existing) {
    const key = driveDiscFactIdentity(disc)
    const rows = byPanel.get(key) ?? []
    rows.push(disc)
    byPanel.set(key, rows)
  }
  for (const { disc } of items) {
    if (!disc) continue
    const key = driveDiscFactIdentity(disc)
    incomingCounts.set(key, (incomingCounts.get(key) ?? 0) + 1)
  }
  for (const item of items) {
    if (!item.disc) continue
    const key = driveDiscFactIdentity(item.disc)
    const rows = byPanel.get(key) ?? []
    const sourceId = item.disc.importSource?.sourceId
    const sameId = (d: DriveDisc) =>
      d.importSource?.adapter === zodDriveDiscAdapterId &&
      !!sourceId &&
      d.importSource.sourceId === sourceId
    const match =
      rows.find(sameId) ??
      rows.find(
        (d) =>
          !taken.has(d.id) &&
          (!sourceId ||
            d.importSource?.adapter !== zodDriveDiscAdapterId ||
            !d.importSource.sourceId),
      )
    const incoming = incomingCounts.get(key)!
    if (rows.length && (rows.length > 1 || incoming > 1)) {
      item.ambiguousMatch = true
      // A repeat of an ID-less group can preserve a known wearer, never pick a new one.
      if (!sourceId && rows.length === incoming) {
        const ids = unchangedPanels.get(key) ?? rows.map((d) => d.id)
        unchangedPanels.set(key, ids)
        item.unchangedPanelIds = ids
      }
    }
    if (match) {
      taken.add(match.id)
      item.status = 'skipped'
      if (!item.ambiguousMatch) item.matchedDiscId = match.id
      item.disc = undefined
      item.issues = [{ index: item.index, message: '检测到重复驱动盘，已跳过。' }]
      continue
    }
    // A second identical, ID-less row in one export represents another physical copy.
    const baseId = item.disc.id
    let n = 1
    while (usedIds.has(item.disc.id)) item.disc.id = baseId + '-' + ++n
    usedIds.add(item.disc.id)
  }
}

export function preflightDriveDiscImport(
  input: unknown,
  context: ImportContext,
): DriveDiscImportPreflight {
  const adapter = getAdapter(input)
  if (!adapter) {
    return {
      format: driveDiscImportFormat,
      formatVersion: driveDiscImportFormatVersion,
      batchId: context.batchId ?? 'unparsed',
      sourceAdapter: 'unknown',
      readyDiscs: [],
      items: [
        {
          index: 0,
          status: 'failed',
          issues: [{ index: 0, message: '无法识别导入文件格式。' }],
        },
      ],
      summary: { total: 0, ready: 0, skipped: 0, failed: 1 },
    }
  }

  let normalized: StandardDriveDiscImport
  try {
    normalized = adapter.normalize(input)
  } catch {
    return {
      format: driveDiscImportFormat,
      formatVersion: driveDiscImportFormatVersion,
      batchId: context.batchId ?? 'unparsed',
      sourceAdapter: adapter.id,
      readyDiscs: [],
      items: [
        {
          index: 0,
          status: 'failed',
          issues: [{ index: 0, message: '导入数据格式或稀有度无效，请核对来源。' }],
        },
      ],
      summary: { total: 0, ready: 0, skipped: 0, failed: 1 },
    }
  }
  const now = context.now ?? new Date().toISOString()
  const batchId = context.batchId ?? createBatchId(normalized, now)
  const existingFingerprints = new Set(
    (context.existingDiscs ?? []).flatMap((disc) =>
      disc.importFingerprint ? [disc.importFingerprint] : [],
    ),
  )
  const seenFingerprints = new Set<string>()
  const items = normalized.discs.map((disc, index) => {
    const item = toDriveDisc(
      disc,
      {
        driveDiscSets: context.driveDiscSets,
        driveDiscSetIdentities: context.driveDiscSetIdentities,
        driveDiscRules: context.driveDiscRules,
        gameDataVersion: context.gameDataVersion,
        now,
        batchId,
      },
      normalized.source,
      index,
    )
    if (normalized.source.adapter === zodDriveDiscAdapterId && !item.disc?.importSource?.sourceId)
      return item
    if (!item.fingerprint || item.status !== 'ready') return item
    if (existingFingerprints.has(item.fingerprint) || seenFingerprints.has(item.fingerprint)) {
      return {
        ...item,
        status: 'skipped' as const,
        disc: undefined,
        issues: [{ index, message: '检测到重复驱动盘，已跳过。' }],
      }
    }
    seenFingerprints.add(item.fingerprint)
    return item
  })
  if (normalized.source.adapter === zodDriveDiscAdapterId)
    reconcileZodDiscs(items, context.existingDiscs ?? [])
  const readyDiscs = items.flatMap((item) =>
    item.status === 'ready' && item.disc ? [item.disc] : [],
  )

  return {
    format: driveDiscImportFormat,
    formatVersion: driveDiscImportFormatVersion,
    batchId,
    sourceAdapter: normalized.source.adapter,
    readyDiscs,
    items,
    summary: {
      total: normalized.discs.length,
      ready: readyDiscs.length,
      skipped: items.filter((item) => item.status === 'skipped').length,
      failed: items.filter((item) => item.status === 'failed').length,
    },
  }
}
