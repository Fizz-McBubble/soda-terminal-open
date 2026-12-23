import type { SodaDatabase } from '../db/database'
import { database } from '../db/database'
import {
  driveDiscImportFormat,
  driveDiscImportFormatVersion,
  preflightDriveDiscImport,
  type DriveDiscImportPreflight,
} from '../domain/discImport'
import { isZodExportInput, zodDriveDiscAdapterId } from '../domain/zodImportAdapter'
import {
  mergeZodRosterIntoAccountRoster,
  preflightZodAccountRoster,
  type ZodRosterMergeStats,
  type ZodRosterPreflight,
} from '../domain/zodRosterImportAdapter'
import {
  reassessSavedScanImportItem,
  scanImportStagingBatchSchema,
  summarizeScanImportItems,
  type ScanImportAssessmentContext,
  type ScanImportStagingBatch,
} from '../domain/scanImportStaging'
import type { DriveDiscDataManifest, DriveDiscSet } from '../domain/schemas'
import { preflightVaultBackupAgainstDatabase, type AccountBackupPreflight } from './backup'
import { recognizeAccountBackupFile } from './accountBackupRecognition'
import { preflightBackup, type BackupPreflight } from '../domain/backup'
import { accountIdSchema, getScopedId } from './types'

export type DataCenterFileKind =
  | 'scan_data'
  | 'scan_staging'
  | 'account_backup'
  | 'vault_backup'
  | 'legacy_backup'
  | 'unknown'

type DataCenterCounts = {
  total: number
  add: number
  skip: number
  confirm: number
  failed: number
}

type BaseRecognition = {
  kind: DataCenterFileKind
  label: string
  targetAccountId: string | null
  targetAccountName: string | null
  counts: DataCenterCounts
  preservesOriginal: boolean
  replacementScope: string | null
  errors: string[]
  risks: string[]
  input: unknown
}

export type DataCenterFileRecognition = BaseRecognition &
  (
    | {
        kind: 'scan_data'
        scanPreflight: DriveDiscImportPreflight
        zodRoster?: ZodRosterPreflight
      }
    | { kind: 'scan_staging'; staging: ScanImportStagingBatch }
    | { kind: 'account_backup'; backupPreflight: AccountBackupPreflight }
    | {
        kind: 'vault_backup'
        vaultPreflight: Awaited<ReturnType<typeof preflightVaultBackupAgainstDatabase>>
      }
    | { kind: 'legacy_backup'; legacyPreflight: BackupPreflight }
    | { kind: 'unknown' }
  )

type RecognitionContext = {
  accountId: string | null
  accountName: string | null
  driveDiscSets: DriveDiscSet[]
  driveDiscSetIdentities?: ScanImportAssessmentContext['driveDiscSetIdentities']
  rules: DriveDiscDataManifest['rules']
  gameDataVersion: string
}

type ScanDataImportContext = Omit<RecognitionContext, 'accountId' | 'accountName'> & {
  now?: string
}

const emptyCounts = { total: 0, add: 0, skip: 0, confirm: 0, failed: 0 }

function topLevelFormat(input: unknown) {
  if (!input || typeof input !== 'object') return null
  return typeof (input as Record<string, unknown>).format === 'string'
    ? (input as Record<string, unknown>).format
    : null
}

// ZOD allows independent Agent, W-Engine and disc sections. Only a recognized
// roster may omit discs. Keep ordinary scanner files and malformed discs strict.
function preflightAccountAssets(
  input: unknown,
  context: Parameters<typeof preflightDriveDiscImport>[1],
) {
  const zodRoster = preflightZodAccountRoster(input) ?? undefined
  if (
    zodRoster?.hasRosterData &&
    isZodExportInput(input) &&
    (input.discs === undefined || (Array.isArray(input.discs) && input.discs.length === 0))
  ) {
    const preflight: DriveDiscImportPreflight = {
      format: driveDiscImportFormat,
      formatVersion: driveDiscImportFormatVersion,
      batchId: context.batchId ?? 'zod-roster-only',
      sourceAdapter: zodDriveDiscAdapterId,
      items: [],
      readyDiscs: [],
      summary: { total: 0, ready: 0, skipped: 0, failed: 0 },
    }
    return { preflight, zodRoster }
  }
  const preflight = preflightDriveDiscImport(input, context)
  return {
    preflight,
    zodRoster: preflight.sourceAdapter === zodDriveDiscAdapterId ? zodRoster : undefined,
  }
}

export async function recognizeDataCenterFile(
  input: unknown,
  context: RecognitionContext,
  db: SodaDatabase = database,
): Promise<DataCenterFileRecognition> {
  const format = topLevelFormat(input)
  if (format === 'soda-terminal-account-backup') {
    return recognizeAccountBackupFile(input, db)
  }
  if (format === 'soda-terminal-vault-backup') {
    const vaultPreflight = await preflightVaultBackupAgainstDatabase(input, db)
    const total =
      vaultPreflight.backup?.accounts.reduce((sum, backup) => sum + backup.counts.driveDiscs, 0) ??
      0
    return {
      kind: 'vault_backup',
      label: '全部账号备份',
      targetAccountId: null,
      targetAccountName: null,
      counts: { ...emptyCounts, total, add: total, failed: vaultPreflight.errors.length },
      preservesOriginal: false,
      replacementScope: vaultPreflight.backup
        ? `完整替换本地 ${vaultPreflight.backup.accounts.length} 个账号`
        : null,
      errors: vaultPreflight.errors,
      risks: [...vaultPreflight.risks, ...vaultPreflight.conflicts],
      input,
      vaultPreflight,
    }
  }
  if (format === 'soda-terminal-backup') {
    const legacyPreflight = preflightBackup(input)
    const total = legacyPreflight.backup?.counts.driveDiscs ?? 0
    return {
      kind: 'legacy_backup',
      label: '旧版完整备份',
      targetAccountId: context.accountId,
      targetAccountName: context.accountName,
      counts: { ...emptyCounts, total, add: total, failed: legacyPreflight.errors.length },
      preservesOriginal: false,
      replacementScope: '完整替换旧版单账号数据，不会与现有内容合并',
      errors: legacyPreflight.errors,
      risks: legacyPreflight.risks,
      input,
      legacyPreflight,
    }
  }

  const stagingResult = scanImportStagingBatchSchema.safeParse(input)
  if (stagingResult.success) {
    const assessmentContext: ScanImportAssessmentContext = {
      driveDiscSets: context.driveDiscSets,
      driveDiscSetIdentities: context.driveDiscSetIdentities,
      rules: context.rules,
      dataVersion: context.gameDataVersion,
    }
    const items = stagingResult.data.items.map((item) =>
      reassessSavedScanImportItem(item, assessmentContext),
    )
    const summary = summarizeScanImportItems(items)
    const staging = { ...stagingResult.data, items }
    return {
      kind: 'scan_staging',
      label: '扫描数据',
      targetAccountId: context.accountId,
      targetAccountName: context.accountName,
      counts: {
        total: summary.total,
        add: summary.ready,
        skip: summary.duplicate,
        confirm: summary.needsReview,
        failed: summary.invalid,
      },
      preservesOriginal: true,
      replacementScope: null,
      errors: [],
      risks: summary.needsReview ? ['需要确认的记录不会写入正式仓库。'] : [],
      input,
      staging,
    }
  }

  const existingDiscs = context.accountId
    ? await db.accountDriveDiscs.where('accountId').equals(context.accountId).toArray()
    : []
  const { preflight: scanPreflight, zodRoster } = preflightAccountAssets(input, {
    driveDiscSets: context.driveDiscSets,
    driveDiscSetIdentities: context.driveDiscSetIdentities,
    driveDiscRules: context.rules,
    gameDataVersion: context.gameDataVersion,
    existingDiscs,
  })
  if (scanPreflight.sourceAdapter !== 'unknown') {
    const errors = [
      ...scanPreflight.items.flatMap((item) => item.issues.map((issue) => issue.message)),
      ...(zodRoster?.issues ?? []),
    ]
    const risks = zodRoster
      ? scanPreflight.items.some((item) => item.ambiguousMatch)
        ? ['多张驱动盘的盘面相同，已按数量核对，请自行确认装备归属。']
        : []
      : ['盘面完全相同的不同实体可能被指纹识别为重复；请在确认前核对数量。']
    if (zodRoster?.unmatchedCharacters.length) {
      risks.push(`未匹配代理人（已跳过）：${zodRoster.unmatchedCharacters.join(', ')}`)
    }
    if (zodRoster?.unmatchedWEngines.length) {
      risks.push(`未匹配音擎（已跳过）：${zodRoster.unmatchedWEngines.join(', ')}`)
    }
    return {
      kind: 'scan_data',
      label: zodRoster?.hasRosterData ? 'ZOD 账户数据' : '扫描数据',
      targetAccountId: context.accountId,
      targetAccountName: context.accountName,
      counts: {
        total: scanPreflight.summary.total,
        add: scanPreflight.summary.ready,
        skip: scanPreflight.summary.skipped,
        confirm: 0,
        failed: scanPreflight.summary.failed + (zodRoster?.issues.length ?? 0),
      },
      preservesOriginal: true,
      replacementScope: null,
      errors,
      risks,
      input,
      scanPreflight,
      ...(zodRoster ? { zodRoster } : {}),
    }
  }

  return {
    kind: 'unknown',
    label: '无法识别',
    targetAccountId: context.accountId,
    targetAccountName: context.accountName,
    counts: { ...emptyCounts, failed: 1 },
    preservesOriginal: true,
    replacementScope: null,
    errors: ['这不是可识别的扫描数据或 Soda Terminal 备份。'],
    risks: [],
    input,
  }
}

export async function importDriveDiscsToAccount(
  accountId: string,
  input: unknown,
  context: ScanDataImportContext,
  db: SodaDatabase = database,
  beforeCommit?: () => void,
): Promise<DriveDiscImportPreflight & { zodRosterStats?: ZodRosterMergeStats }> {
  accountIdSchema.parse(accountId)
  return db.transaction('rw', [db.accounts, db.accountDriveDiscs, db.accountRosters], async () => {
    if (!(await db.accounts.get(accountId))) throw new Error('目标账号不存在。')
    const existingDiscs = await db.accountDriveDiscs.where('accountId').equals(accountId).toArray()
    const { preflight, zodRoster } = preflightAccountAssets(input, {
      driveDiscSets: context.driveDiscSets,
      driveDiscSetIdentities: context.driveDiscSetIdentities,
      driveDiscRules: context.rules,
      gameDataVersion: context.gameDataVersion,
      existingDiscs,
      now: context.now,
    })
    // Revalidate at the write boundary too: UI preflight is not a transaction
    // contract and callers must not silently import the valid subset of a bad file.
    if (preflight.sourceAdapter === 'unknown' || preflight.summary.failed > 0) {
      throw new Error('文件仍有无法识别或校验失败的记录；请修正后重新预检，未写入任何驱动盘。')
    }
    if (zodRoster?.issues.length) {
      throw new Error('ZOD 角色或音擎数据存在校验错误；请修正后重新预检，未写入账户。')
    }
    if (preflight.readyDiscs.length) {
      await db.accountDriveDiscs.bulkAdd(
        preflight.readyDiscs.map((disc) => ({
          ...disc,
          scopedId: getScopedId(accountId, disc.id),
          accountId,
          sourceLegacyId: null,
          migratedAt: null,
        })),
      )
    }
    let zodRosterStats: ZodRosterMergeStats | undefined
    if (zodRoster?.hasRosterData) {
      const existingByFingerprint = new Map<string, string | null>()
      for (const disc of existingDiscs) {
        if (!disc.importFingerprint) continue
        existingByFingerprint.set(
          disc.importFingerprint,
          existingByFingerprint.has(disc.importFingerprint) ? null : disc.id,
        )
      }
      const incomingFingerprints = new Map<string, number>()
      for (const { fingerprint } of preflight.items) {
        if (fingerprint) {
          incomingFingerprints.set(fingerprint, (incomingFingerprints.get(fingerprint) ?? 0) + 1)
        }
      }
      const existingRosterRow = await db.accountRosters.get(accountId)
      const discIdByZodIndex = new Map<number, string>()
      for (const item of preflight.items) {
        if (item.ambiguousMatch) {
          const owner = zodRoster.discLocationsByIndex.get(item.index)
          const ids = item.unchangedPanelIds
          if (owner && ids && item.status === 'skipped') {
            const worn = existingRosterRow?.roster.agents
              .find((a) => a.agentId === owner)
              ?.equippedDiscIds?.filter((id) => ids.includes(id))
            if (worn?.length === 1) discIdByZodIndex.set(item.index, worn[0]!)
          }
          continue
        }
        // New ID-less copies are created one per source row in this transaction.
        // They need no fingerprint join, even when two panels happen to be identical.
        const freshCopy = item.status === 'ready' && item.disc && !item.disc.importSource?.sourceId
        if (!freshCopy && item.fingerprint && incomingFingerprints.get(item.fingerprint) !== 1)
          continue
        if (item.matchedDiscId) {
          discIdByZodIndex.set(item.index, item.matchedDiscId)
        } else if (item.status === 'ready' && item.disc) {
          discIdByZodIndex.set(item.index, item.disc.id)
        } else if (item.status === 'skipped' && item.fingerprint) {
          const existingId = existingByFingerprint.get(item.fingerprint)
          if (existingId) discIdByZodIndex.set(item.index, existingId)
        }
      }
      const merged = mergeZodRosterIntoAccountRoster(existingRosterRow?.roster, zodRoster, {
        syncedAt: context.now ?? new Date().toISOString(),
        gameVersion: context.gameDataVersion,
        discIdByZodIndex,
      })
      await db.accountRosters.put({
        accountId,
        roster: merged.roster,
        updatedAt: merged.roster.updatedAt,
        source: existingRosterRow?.source ?? 'manual',
      })
      zodRosterStats = merged.stats
    }
    beforeCommit?.()
    return zodRosterStats ? { ...preflight, zodRosterStats } : preflight
  })
}

/** Rechecks the account selected during file recognition at the import boundary. */
export async function importRecognizedScanDataToActiveAccount(
  recognition: Extract<DataCenterFileRecognition, { kind: 'scan_data' }>,
  activeAccountId: string | null | undefined,
  context: ScanDataImportContext,
  db: SodaDatabase = database,
) {
  if (!activeAccountId) throw new Error('请先选择目标账号。')
  if (recognition.targetAccountId !== activeAccountId)
    throw new Error('当前账号已变化，请重新选择文件，核对目标账号与导入数量后再导入。')
  return importDriveDiscsToAccount(activeAccountId, recognition.input, context, db)
}
