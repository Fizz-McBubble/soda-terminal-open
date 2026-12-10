import { playerErrorMessage } from '../application/playerErrorMessage'
import { displayDiscMainValue, formatDiscStatValue } from './publicDiscFacts'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useAssetBackupHandoff } from './useAssetBackupHandoff'
import { publicAssetCatalog, publicAssetDiscSetById } from '../application/publicAssetCatalog'
import { publicAssetStatLabel } from '../application/publicAssetStatLabels'
import { getAgentName } from '../application/publicRosterNames'
import { isN2AcceptanceRecoveryAvailable } from '../accounts/acceptanceAccountRecoveryEntry'
import {
  createAccountBackup,
  getAccountBackupFilename,
  getIndependentRestoreDisplayName,
  preflightAccountBackupAgainstDatabase,
  restoreAccountBackup,
  restoreAccountBackupIndependently,
  type AccountBackup,
} from '../accounts/backup'
import {
  deleteAccount,
  renameAccount,
  getAccountRoster,
  getActiveAccount,
  setActiveAccount,
  deleteAccountDriveDiscs,
  saveAccountDriveDisc,
  saveAccountBangboo,
  accountDriveDiscRevision as discRevision,
  saveAccountPreference,
} from '../accounts/repository'
import { createPublicScannerEmptyRoster as createEmptyRoster } from '../accounts/publicScannerAccountCreation'
import { saveAgentWEngineAssignment } from '../accounts/wEngineAssignment'
import { AssetMaintenanceGolden } from '../components/assets/r6/AssetMaintenanceGolden'
import type {
  AssetTab,
  BackupPreview,
  DiscItem,
  TypedAssetSave,
} from '../components/assets/r6/types'
import { database } from '../db/databaseCore'
import type { DriveDisc } from '../domain/schemas'
import { normalizeDiscTags } from '../domain/discTags'
import type { AccountPlanningDraft } from '../accounts/types'
import { lastSelectedAgentPreference } from './assetCenterData'
import { usesAssetRosterSummary } from '../application/decisionRoutePolicy'
import { useAssetCenterData } from './useAssetCenterData'
import { AssetCenterReadFeedback } from './AssetCenterReadFeedback'
import {
  useBackupRestoreRefresh,
  backupRestoreRefreshFailure,
  backupRestoreRefreshAccountChanged,
  backupRestoreRefreshSuccess,
} from './useBackupRestoreRefresh'

const lastFullBackupPreference = 'data-center-last-full-backup-v1'
const loadAcceptanceRecovery =
  import.meta.env.VITE_SODA_PUBLIC_BUILD === 'true'
    ? null
    : () => import('../accounts/acceptanceAccountRecovery')

function activeTab(value?: string): AssetTab {
  return value === 'agents' ||
    value === 'wengines' ||
    value === 'bangboos' ||
    value === 'discs' ||
    value === 'account'
    ? value
    : 'account'
}

const catalog = publicAssetCatalog

function asDiscItem(
  disc: DriveDisc,
  relations: { equipped: boolean; equippedAgent?: DiscItem['equippedAgent']; planned: boolean },
): DiscItem {
  return {
    stableId: disc.id,
    rarity: disc.rarity,
    set: publicAssetDiscSetById.get(disc.setId) ?? {
      stableId: disc.setId,
      entityType: 'drive_disc_set',
      playerName: '未识别套装',
      rarity: null,
      specialty: null,
    },
    slot: disc.slot,
    level: disc.level,
    mainStat: publicAssetStatLabel(disc.mainStat),
    mainStatKey: disc.mainStat,
    importBatchId: disc.importBatchId,
    importSource: disc.importSource
      ? {
          adapter: disc.importSource.adapter,
          sourceId: disc.importSource.sourceId,
          capturedAt: disc.importSource.capturedAt,
        }
      : undefined,
    mainValue: displayDiscMainValue(disc),
    subStats: disc.subStats.map((item) => ({
      stat: publicAssetStatLabel(item.stat),
      value: formatDiscStatValue(item.stat, item.value),
      upgrades: item.upgrades,
    })),
    locked: disc.locked,
    favorite: disc.favorite,
    tags: disc.tags,
    equippedAgent: relations.equippedAgent,
    protections: [
      ...(relations.equipped ? (['equipped'] as const) : []),
      ...(relations.planned ? (['planned'] as const) : []),
    ],
    revision: discRevision(disc),
  }
}

function downloadJson(value: unknown, filename: string) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' }),
  )
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

function defaultAgentSelection(
  roster: ReturnType<typeof createEmptyRoster>,
  preferredAgentId: string | null,
) {
  const catalogIds = new Set(catalog.agents.map((agent) => agent.stableId))
  if (preferredAgentId && catalogIds.has(preferredAgentId)) return preferredAgentId
  return (
    roster.agents.find((agent) => agent.owned && catalogIds.has(agent.agentId))?.agentId ??
    catalog.agents[0]?.stableId
  )
}

export function AssetCenterPage() {
  const [searchParams] = useSearchParams()
  const params = useParams()
  const navigate = useNavigate()
  const [revision, setRevision] = useState(0)
  const [message, setMessageState] = useState({ text: '', transient: false, revision: 0 })
  const [acceptanceRecoveryAvailable, setAcceptanceRecoveryAvailable] = useState(false)
  const reads = useAssetCenterData(revision, usesAssetRosterSummary(params.assetType))
  const currentData = reads.assets.data
  const data = currentData ?? reads.assets.retainedData
  const accountOptions = reads.accounts.data
  const knownIdentity =
    !reads.identity.pending && !reads.identity.failed ? (reads.identity.data ?? null) : undefined
  const currentAccountId = currentData ? (currentData.account?.id ?? null) : undefined
  const { deliverableBackupFile, clearIncomingBackup, markIncomingBackupHandled, openScanFile } =
    useAssetBackupHandoff({
      knownIdentity,
      currentAccountId,
      blocked: reads.blocked,
    })
  const propsData =
    data ??
    ({
      account: null,
      roster: createEmptyRoster(),
      discs: [] as DriveDisc[],
      planningDrafts: [] as AccountPlanningDraft[],
      lastSelectedAgentId: null,
    } as const)
  const discs = useMemo(() => {
    const equippedByDisc = new Map<string, Set<string>>()
    for (const agent of propsData.roster.agents) {
      for (const id of agent.equippedDiscIds ?? []) {
        const owners = equippedByDisc.get(id) ?? new Set<string>()
        owners.add(agent.agentId)
        equippedByDisc.set(id, owners)
      }
    }
    const plannedIds = new Set(
      propsData.planningDrafts.flatMap(
        (draft) => resolvePlanningDiscReferences(draft).referenceIds,
      ),
    )
    return propsData.discs.map((disc) => {
      const owners = equippedByDisc.get(disc.id)
      const ownerId = owners?.size === 1 ? owners.values().next().value : undefined
      return asDiscItem(disc, {
        equipped: Boolean(owners?.size),
        equippedAgent: ownerId ? { id: ownerId, name: getAgentName(ownerId) } : undefined,
        planned: plannedIds.has(disc.id),
      })
    })
  }, [propsData.discs, propsData.planningDrafts, propsData.roster])

  const setMessage = useCallback((text: string, transient = false) => {
    setMessageState((current) => ({ text, transient, revision: current.revision + 1 }))
  }, [])
  const queueRestoreRefresh = useBackupRestoreRefresh(setMessage)

  useEffect(() => {
    if (!message.transient || !message.text) return
    const revision = message.revision
    const timer = window.setTimeout(() => {
      setMessageState((current) =>
        current.revision === revision ? { text: '', transient: false, revision } : current,
      )
    }, 3200)
    return () => window.clearTimeout(timer)
  }, [message])

  useEffect(() => {
    if (!loadAcceptanceRecovery) return
    let active = true
    void isN2AcceptanceRecoveryAvailable(window.location.search).then((available) => {
      if (active) setAcceptanceRecoveryAvailable(available)
    })
    return () => {
      active = false
    }
  }, [])

  async function requireCurrentAccount(expectedId: string) {
    const account = await getActiveAccount()
    if (!account || account.id !== expectedId)
      throw new Error('当前账户已经切换，请刷新后重新确认。')
    return account
  }

  async function save(payload: TypedAssetSave) {
    try {
      const account = propsData.account
      if (!account) throw new Error('正在读取当前账户，请稍候再保存。')
      await requireCurrentAccount(account.id)
      if (payload.kind === 'discs') {
        const current = await database.accountDriveDiscs.get(`${account.id}:${payload.stableId}`)
        if (!current || discRevision(current) !== payload.baseRevision)
          throw new Error('这张驱动盘已被扫描、导入或恢复更新，请刷新后重新确认。')
        const saved = {
          ...current,
          locked: current.locked,
          favorite: payload.draft.favorite,
          tags: normalizeDiscTags(payload.draft.tags),
          updatedAt: new Date().toISOString(),
        }
        await saveAccountDriveDisc(account.id, saved, database, payload.baseRevision)
        setMessage('已保存到当前账户。', true)
        setRevision((value) => value + 1)
        return discRevision(saved)
      } else {
        const roster = await getAccountRoster(account.id)
        if (payload.kind === 'agents') {
          const index = roster.agents.findIndex((item) => item.agentId === payload.stableId)
          if (
            index < 0 ||
            JSON.stringify({ source: roster.agents[index] }) !== payload.baseRevision
          )
            throw new Error('代理人资料已更新，请刷新后重新确认。')
          const {
            wEngineCatalogId,
            wEngineLevel,
            wEngineLevelManuallySet,
            wEngineAscension,
            wEngineAscensionManuallySet,
            wEngineRefinement,
            wEngineRefinementManuallySet,
            ...agentDraft
          } = payload.draft
          const savedRoster = await saveAgentWEngineAssignment({
            accountId: account.id,
            agentId: payload.stableId,
            baseRevision: payload.baseRevision,
            draft: {
              wEngineCopyId: payload.draft.wEngineCopyId,
              wEngineCatalogId,
              wEngineLevel,
              wEngineLevelManuallySet,
              ...(wEngineAscension !== undefined ? { wEngineAscension } : {}),
              wEngineAscensionManuallySet,
              wEngineRefinement,
              wEngineRefinementManuallySet,
            },
            agentPatch: agentDraft,
            agents: catalog.agents,
            wengines: catalog.wengines,
          })
          const savedAgent = savedRoster.agents.find((agent) => agent.agentId === payload.stableId)
          if (!savedAgent) throw new Error('代理人资料保存后未能重新读取。')
          const savedRevision = JSON.stringify({ source: savedAgent })
          setMessage('已保存到当前账户。', true)
          setRevision((value) => value + 1)
          return savedRevision
        } else {
          const savedRoster = await saveAccountBangboo(
            account.id,
            payload.stableId,
            payload.draft,
            payload.baseRevision,
          )
          const savedBangboo = savedRoster.bangboos.find(
            (bangboo) => bangboo.bangbooId === payload.stableId,
          )
          if (!savedBangboo) throw new Error('邦布资料保存后未能重新读取。')
          setMessage('已保存到当前账户。', true)
          setRevision((value) => value + 1)
          return JSON.stringify(savedBangboo)
        }
      }
      setMessage('已保存到当前账户。', true)
      setRevision((value) => value + 1)
      return undefined
    } catch (error) {
      setMessage(playerErrorMessage(error, '保存失败。'))
      return null
    }
  }

  async function deleteDiscs(ids: string[], baseRevisions: Record<string, string>) {
    const account = propsData.account
    if (!account) {
      throw new Error('请先创建并选择本机账户。')
    }
    try {
      await requireCurrentAccount(account.id)
      const current = await database.accountDriveDiscs
        .where('accountId')
        .equals(account.id)
        .toArray()
      const byId = new Map(current.map((disc) => [disc.id, disc]))
      if (ids.some((id) => !byId.has(id) || discRevision(byId.get(id)!) !== baseRevisions[id]))
        throw new Error('批量选择中有驱动盘已更新或消失，请刷新后重新确认。')
      const result = await deleteAccountDriveDiscs(account.id, ids, database, baseRevisions)
      setMessage(`已从当前账户删除 ${result.deletedCount} 张驱动盘，关联鉴定与配装引用已同步清理。`)
      setRevision((value) => value + 1)
      return true
    } catch (error) {
      throw new Error(playerErrorMessage(error, '删除驱动盘失败，请重试。'), { cause: error })
    }
  }

  async function createBackup() {
    const account = propsData.account
    if (!account) throw new Error('请先选择本机账户。')
    await requireCurrentAccount(account.id)
    let backup: AccountBackup
    try {
      backup = await createAccountBackup(account.id)
    } catch (error) {
      setMessage(playerErrorMessage(error, '账户备份生成未完成，请重试。'))
      throw error
    }
    downloadJson(backup, getAccountBackupFilename(account.id))
    await saveAccountPreference(account.id, lastFullBackupPreference, backup.exportedAt)
    setMessage('已开始下载账户备份，请检查浏览器下载列表。')
  }

  async function inspectBackup(file: File): Promise<BackupPreview> {
    const input = JSON.parse(await file.text()) as unknown
    const preflight = await preflightAccountBackupAgainstDatabase(input)
    if (!preflight.success || !preflight.backup)
      throw new Error(preflight.errors[0] ?? '备份预检失败。')
    const backup: AccountBackup = preflight.backup
    return {
      fileName: file.name,
      accountName: backup.account.displayName,
      exportedAt: backup.exportedAt,
      scope: `${backup.counts.roster ? '代理人/音擎/邦布' : '无养成资料'} · ${backup.counts.driveDiscs} 张驱动盘 · ${backup.counts.discEvaluations} 条评价 · ${backup.counts.scanBatches} 个扫描批次 / ${backup.counts.scanItems} 条暂存 · ${backup.counts.optimizationResults} 个配装结果 · ${backup.counts.planningDrafts} 份规划草稿 · ${backup.counts.preferences} 项偏好`,
      payload: input,
      identity: preflight.identity,
      archived: backup.account.status === 'archived',
      replacementNotice: preflight.conflicts.join(' '),
      restoreDisplayName: getIndependentRestoreDisplayName(backup.account.displayName),
    }
  }

  async function restore(preview: BackupPreview, beforeCommit?: () => void) {
    queueRestoreRefresh(null)
    const fresh = await preflightAccountBackupAgainstDatabase(preview.payload)
    if (!fresh.success || fresh.identity !== preview.identity)
      throw new Error(
        '账户身份已变化，请重新选择备份、核对恢复目标后再次确认。本地账户数据未改动。',
      )
    let restoredAccountId = fresh.backup!.account.id
    if (preview.identity === 'same_name_different_id') {
      const result = await restoreAccountBackupIndependently(
        preview.payload,
        { displayName: preview.restoreDisplayName ?? '' },
        undefined,
        beforeCommit,
      )
      restoredAccountId = result.account.id
    } else await restoreAccountBackup(preview.payload, undefined, beforeCommit, preview.identity)
    setMessage('备份已恢复，正在读取当前账户资料。')
    try {
      const account = await getActiveAccount()
      if (account && (preview.archived || account.id === restoredAccountId))
        queueRestoreRefresh({ accountId: account.id })
      else if (account) setMessage(backupRestoreRefreshAccountChanged)
      else setMessage(backupRestoreRefreshSuccess)
    } catch {
      setMessage(backupRestoreRefreshFailure)
    }
    setRevision((value) => value + 1)
  }

  async function selectAccount(accountId: string) {
    if (accountId === propsData.account?.id) return
    clearIncomingBackup()
    queueRestoreRefresh(null)
    await setActiveAccount(accountId)
    setMessage('已切换账户。')
    setRevision((value) => value + 1)
  }

  async function deleteLocalAccount(accountId: string) {
    try {
      const account = accountOptions?.find((candidate) => candidate.id === accountId)
      if (!account) throw new Error('账户已不存在，请刷新后重新确认。')
      const result = await deleteAccount(accountId)
      setMessage(
        result.nextActiveAccountId
          ? `已永久删除“${account.displayName}”，并切换到剩余账户。`
          : `已永久删除“${account.displayName}”。本机当前没有账户。`,
      )
      setRevision((value) => value + 1)
      return true
    } catch (error) {
      throw new Error(playerErrorMessage(error, '账户删除失败，原数据未变化。'), { cause: error })
    }
  }

  async function renameLocalAccount(accountId: string, displayName: string) {
    await renameAccount(accountId, displayName)
    // IndexedDB live reads refresh both the list and the current account name.
  }

  function selectAgent(agentId: string) {
    const account = propsData.account
    if (!account) return
    void saveAccountPreference(account.id, lastSelectedAgentPreference, agentId).catch(() => {
      setMessage('未能记住默认代理人；本次选择仍然有效。')
    })
  }

  async function restoreAcceptanceAccount() {
    if (!loadAcceptanceRecovery) return
    try {
      setMessage('正在恢复隔离验收账户…')
      const { restoreN2AcceptanceAccount } = await loadAcceptanceRecovery()
      const result = await restoreN2AcceptanceAccount()
      setMessage(
        `已恢复隔离验收账户：${result.counts.agents} 名代理人、${result.counts.wEngines} 件音擎、${result.counts.bangboos} 名邦布、${result.counts.driveDiscs} 张驱动盘。`,
      )
      setRevision((value) => value + 1)
    } catch (error) {
      setMessage(playerErrorMessage(error, '验收账户恢复失败。'))
    }
  }

  if (!accountOptions || !data) return <AssetCenterReadFeedback reads={reads} />

  return (
    <>
      <AssetCenterReadFeedback reads={reads} />
      <div hidden={!currentData} inert={reads.blocked}>
        <AssetMaintenanceGolden
          accountId={propsData.account?.id ?? 'no-account'}
          accountName={propsData.account?.displayName ?? '尚未选择账户'}
          accountUpdatedAt={propsData.account?.updatedAt ?? new Date(0).toISOString()}
          accountOptions={accountOptions ?? []}
          catalog={catalog}
          discs={discs}
          discCount={currentData && 'discCount' in currentData ? currentData.discCount : undefined}
          roster={propsData.roster}
          initialTab={
            propsData.account || activeTab(params.assetType) !== 'discs'
              ? activeTab(params.assetType)
              : 'account'
          }
          initialSelection={{
            agents:
              searchParams.get('selected') ??
              defaultAgentSelection(propsData.roster, propsData.lastSelectedAgentId) ??
              undefined,
            wengines: searchParams.get('selected') ?? undefined,
          bangboos: searchParams.get('selected') ?? undefined,
          }}
          message={message.text}
          onNavigate={(tab) => navigate(tab === 'account' ? '/assets/account' : `/assets/${tab}`)}
          onPrimaryNavigate={(path) => navigate(path)}
          onSelectAgent={selectAgent}
          onSave={save}
          onDeleteDiscs={deleteDiscs}
          onCreateBackup={createBackup}
          onInspectBackup={inspectBackup}
          incomingBackupFile={deliverableBackupFile}
          onIncomingBackupHandled={markIncomingBackupHandled}
          onOpenScanFile={openScanFile}
          onRestore={restore}
          onSelectAccount={selectAccount}
          onDeleteAccount={deleteLocalAccount}
          onRenameAccount={renameLocalAccount}
          onRestoreAcceptanceAccount={
            acceptanceRecoveryAvailable ? restoreAcceptanceAccount : undefined
          }
        />
      </div>
    </>
  )
}
import { resolvePlanningDiscReferences } from '../accounts/planningDiscReferences'
