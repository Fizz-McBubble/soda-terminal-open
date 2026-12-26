import type { SodaDatabase } from '../db/databaseCore'
import {
  accountBackupSchema,
  vaultBackupSchema,
  type AccountBackup,
  type AccountBackupIdentity,
  type AccountBackupPreflight,
} from './backupSchemas'
import { resolvePlanningDiscReferences } from './planningDiscReferences'
import { validateTeamPortfolioPlanningDraft } from './teamPortfolioPlanningValidation'
import { getScopedId } from './types'
import { restoredQuickReadMarks } from './backupQuickReadRecovery'
import { getAppLocale } from '../i18n/locale'
import { backupFieldLabel, backupValidationMessage } from './backupValidationMessage'

export function duplicateIds(items: Array<{ scopedId: string }>) {
  const seen = new Set<string>()
  const duplicates = new Set<string>()
  for (const item of items) {
    if (seen.has(item.scopedId)) duplicates.add(item.scopedId)
    seen.add(item.scopedId)
  }
  return [...duplicates]
}

export function getCounts(data: AccountBackup['data']): AccountBackup['counts'] {
  return {
    driveDiscs: data.driveDiscs.length,
    discEvaluations: data.discEvaluations.length,
    scanBatches: data.scanBatches.length,
    scanItems: data.scanItems.length,
    roster: data.roster ? 1 : 0,
    optimizationResults: data.optimizationResults.length,
    preferences: data.preferences.length,
    planningDrafts: data.planningDrafts.length,
  }
}

export function preflightAccountBackup(input: unknown): AccountBackupPreflight {
  const parsed = accountBackupSchema.safeParse(input)
  if (!parsed.success) {
    const message = backupValidationMessage(parsed.error.issues[0])
    return {
      success: false,
      errors: [message],
      playerValidationMessage: message,
      conflicts: [],
      risks: [],
    }
  }
  const backup = parsed.data
  const errors: string[] = []
  let playerValidationMessage: string | undefined
  function addPlayerValidationMessage(message: string, internalError = message) {
    if (!errors.length) playerValidationMessage = message
    errors.push(internalError)
  }
  const english = getAppLocale() === 'en'
  function missingReference(
    group: 'agents' | 'scanItems' | 'discEvaluations' | 'planningDrafts',
    index: number,
    internal: string,
  ) {
    const label = backupFieldLabel(group, english)
    const isBatch = group === 'scanItems'
    addPlayerValidationMessage(
      english
        ? label +
            ' #' +
            (index + 1) +
            ' refers to a missing ' +
            (isBatch ? 'scan batch' : 'Drive Disc') +
            '. Export a new backup from the original device.'
        : label +
            '第 ' +
            (index + 1) +
            ' 项缺少对应的' +
            (isBatch ? '扫描批次' : '驱动盘') +
            '，请在原设备重新导出备份。',
      internal,
    )
  }
  const accountId = backup.account.id
  const collections = [
    ['driveDiscs', backup.data.driveDiscs],
    ['discEvaluations', backup.data.discEvaluations],
    ['scanBatches', backup.data.scanBatches],
    ['scanItems', backup.data.scanItems],
    ['optimizationResults', backup.data.optimizationResults],
    ['preferences', backup.data.preferences],
    ['planningDrafts', backup.data.planningDrafts],
  ] as const
  for (const [key, items] of collections) {
    const label = backupFieldLabel(key, false)
    const duplicates = duplicateIds(items)
    if (duplicates.length) errors.push(`${label}包含重复记录，无法安全恢复。`)
    const crossAccountIndex = items.findIndex((item) => item.accountId !== accountId)
    if (crossAccountIndex >= 0)
      addPlayerValidationMessage(
        english
          ? `${backupFieldLabel(key, true)} #${crossAccountIndex + 1} belongs to a different account from this backup.`
          : `${label}第 ${crossAccountIndex + 1} 项的账户归属与备份账户不一致。`,
      )
    const logicalIds = items.map((item) => ('id' in item ? item.id : item.key))
    if (new Set(logicalIds).size !== logicalIds.length)
      errors.push(`${label}包含重复身份，无法安全恢复。`)
    if (
      items.some(
        (item) => item.scopedId !== getScopedId(accountId, 'id' in item ? item.id : item.key),
      )
    )
      errors.push(`${label}的账户记录标识不一致，无法安全恢复。`)
  }
  // Historical references may outlive the live warehouse, but must still have a saved record.
  // These archived discs are deliberately not restored into accountDriveDiscs or solver inputs.
  const liveDiscIds = new Set(backup.data.driveDiscs.map((item) => item.id))
  const discIds = new Set([
    ...liveDiscIds,
    ...backup.data.scanBatches.flatMap((batch) =>
      (batch.replacedDiscs ?? []).map((disc) => disc.id),
    ),
  ])
  const batchIds = new Set(backup.data.scanBatches.map((item) => item.id))
  for (const [index, evaluation] of backup.data.discEvaluations.entries()) {
    if (!discIds.has(evaluation.discId))
      missingReference('discEvaluations', index, '一条驱动盘评价缺少对应的驱动盘记录。')
  }
  for (const [index, item] of backup.data.scanItems.entries()) {
    if (!batchIds.has(item.batchId))
      missingReference('scanItems', index, '一条扫描暂存记录缺少对应批次。')
  }
  for (const [index, agent] of (backup.data.roster?.agents ?? []).entries()) {
    for (const discId of agent.equippedDiscIds ?? []) {
      // A full scan can replace inventory without observing the old equipment.
      // Keep its reference recoverable; only live discs are usable as current gear.
      if (!discIds.has(discId))
        missingReference('agents', index, '一位代理人的当前装备不在该备份范围内。')
    }
  }
  const brokenPlan = backup.data.planningDrafts.findIndex((draft) =>
    resolvePlanningDiscReferences(draft).referenceIds.some((discId) => !discIds.has(discId)),
  )
  if (brokenPlan >= 0)
    missingReference('planningDrafts', brokenPlan, '一份已保存方案引用了备份范围外的驱动盘。')
  for (const draft of backup.data.planningDrafts) {
    if (!draft.teamPortfolioSnapshot) continue
    const validation = validateTeamPortfolioPlanningDraft(draft)
    if (!validation.valid) errors.push(`一份多队已保存方案无效：${validation.errors.join('；')}`)
  }
  if (!restoredQuickReadMarks(backup)) {
    addPlayerValidationMessage(
      english
        ? 'The saved marks do not match the Drive Discs in this backup. Export a new backup from the original device.'
        : '补标记录与备份中的驱动盘不一致，请在原设备重新导出备份。',
    )
  }
  const actualCounts = getCounts(backup.data)
  for (const [key, actual] of Object.entries(actualCounts)) {
    const declared = backup.counts[key as keyof AccountBackup['counts']]
    if (declared !== actual)
      addPlayerValidationMessage(
        english
          ? `Declared counts / ${backupFieldLabel(key, true)} does not match the backup contents (declared ${declared}, found ${actual}).`
          : `备份声明数量 / ${backupFieldLabel(key, false)}与实际内容不一致（声明 ${declared} 项，实际 ${actual} 项）。`,
      )
  }
  return {
    success: errors.length === 0,
    backup: errors.length === 0 ? backup : undefined,
    errors,
    playerValidationMessage,
    conflicts: [],
    risks: ['恢复会替换目标账号的作用域数据，但不会影响其他账号、旧单账号表或游戏数据包。'],
  }
}

export async function preflightAccountBackupAgainstDatabase(input: unknown, db?: SodaDatabase) {
  const preflight = preflightAccountBackup(input)
  if (!preflight.backup) return preflight
  const accountId = preflight.backup.account.id
  db ??= (await import('../db/databaseCore')).database
  const existing = await db.accounts.get(accountId)
  const sameName = await db.accounts
    .filter(
      (account) =>
        account.id !== accountId &&
        account.status === 'active' &&
        account.displayName.toLocaleLowerCase() ===
          preflight.backup!.account.displayName.toLocaleLowerCase(),
    )
    .toArray()
  const identity: AccountBackupIdentity = existing
    ? 'same_id'
    : sameName.length
      ? 'same_name_different_id'
      : 'new_account'
  return {
    ...preflight,
    identity,
    existingAccountName: existing?.displayName,
    conflicts: existing
      ? [`玩家账户“${existing.displayName}”已存在；确认后将完整替换该账户的数据范围。`]
      : sameName.length
        ? [`本机已有同名玩家账户；此备份会作为独立账户恢复，不会合并或覆盖现有账户。`]
        : [],
    risks: [
      ...preflight.risks,
      ...(existing ? ['恢复前将自动保存目标账户的完整恢复副本，可在账户与备份下载。'] : []),
    ],
  }
}

export function preflightVaultBackup(input: unknown) {
  const parsed = vaultBackupSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false, backup: undefined, errors: ['保险库备份损坏或版本过新。'], risks: [] }
  }
  const accountIds = parsed.data.accounts.map((item) => item.account.id)
  const duplicateAccounts = accountIds.filter((id, index) => accountIds.indexOf(id) !== index)
  const errors = [...new Set(duplicateAccounts)].map((id) => `保险库包含重复账号：${id}`)
  if (parsed.data.accounts.filter((account) => account.account.isDefault).length > 1) {
    errors.push('保险库不能包含多个默认账号。')
  }
  for (const account of parsed.data.accounts) errors.push(...preflightAccountBackup(account).errors)
  return {
    success: errors.length === 0,
    backup: errors.length === 0 ? parsed.data : undefined,
    errors,
    risks: ['完整保险库恢复会替换全部账号作用域数据；旧单账号表和游戏数据包不受影响。'],
  }
}

export async function preflightVaultBackupAgainstDatabase(input: unknown, db?: SodaDatabase) {
  const preflight = preflightVaultBackup(input)
  if (!preflight.backup) return { ...preflight, conflicts: [], affectedAccounts: [] }
  db ??= (await import('../db/databaseCore')).database
  const existing = await db.accounts.toArray()
  const existingIds = new Set(existing.map((account) => account.id))
  const incomingIds = new Set(preflight.backup.accounts.map((item) => item.account.id))
  const conflicts = preflight.backup.accounts
    .filter((account) => existingIds.has(account.account.id))
    .map(
      (account) =>
        `账号 ${account.account.displayName}（${account.account.id}）已存在；确认后保险库恢复将替换它。`,
    )
  const removed = existing.filter((account) => !incomingIds.has(account.id))
  return {
    ...preflight,
    conflicts: [
      ...conflicts,
      ...removed.map(
        (account) =>
          `账户“${account.displayName}”（${account.id}）不在此备份中；恢复会移除它，完整资料将保存在恢复前副本中。`,
      ),
    ],
    affectedAccounts: existing.map((account) => ({
      id: account.id,
      displayName: account.displayName,
      action: incomingIds.has(account.id) ? ('replace' as const) : ('remove' as const),
    })),
    risks: [...preflight.risks, '恢复前将自动保存本机全部账户的完整副本，可在账户与备份下载。'],
  }
}
