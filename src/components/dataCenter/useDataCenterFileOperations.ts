import { readBackupInput } from '../../application/readBackupInput'
import { playerErrorMessage } from '../../application/playerErrorMessage'
import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { usePageOperationScope } from '../usePageOperationScope'
import {
  importRecognizedScanDataToActiveAccount,
  recognizeDataCenterFile,
} from '../../accounts/dataCenter'
import {
  getIndependentRestoreDisplayName,
  restoreAccountBackup,
  restoreAccountBackupIndependently,
  restoreVaultBackup,
  preflightVaultBackupAgainstDatabase,
} from '../../accounts/backup'
import { restoreBackup } from '../../domain/backup'
import { persistScanImportStaging, reassessScanImportBatch } from '../../db/database'
import { publicScannerSetIdentities } from '../../application/publicScannerCatalog'
import type { useAppHealth } from '../../appHealthContext'
import type { driveDiscData } from '../../data/gameData'
import {
  idleFileState,
  recognitionPhase,
  type AccountState,
  type FileState,
} from './dataCenterTypes'

export function useDataCenterFileOperations({
  accountState,
  data,
  discData,
  setBusy,
  setMessage,
  setRevision,
}: {
  accountState: AccountState
  data: ReturnType<typeof useAppHealth>['data']
  discData: typeof driveDiscData
  setBusy: (busy: boolean) => void
  setMessage: (message: string) => void
  setRevision: Dispatch<SetStateAction<number>>
}) {
  const [fileState, setFileState] = useState<FileState>(idleFileState)
  const [restoreConfirmation, setRestoreConfirmation] = useState<'replace' | 'independent' | null>(
    null,
  )
  const [restoreDisplayName, setRestoreDisplayName] = useState('')
  const inspectionGeneration = useRef(0)
  const activeReader = useRef<AbortController | null>(null)
  const accountId = accountState?.active?.id ?? null
  const capturePageScope = usePageOperationScope(accountId ?? 'no-account')
  useEffect(() => {
    const generation = ++inspectionGeneration.current
    let active = true
    queueMicrotask(() => {
      if (!active || generation !== inspectionGeneration.current) return
      setFileState(idleFileState)
      setRestoreConfirmation(null)
    })
    return () => {
      active = false
      activeReader.current?.abort()
    }
  }, [accountId])

  async function inspectFile(file: File) {
    const generation = ++inspectionGeneration.current
    const isCurrentPage = capturePageScope()
    const isCurrentInspection = () => isCurrentPage() && generation === inspectionGeneration.current
    setFileState({
      phase: 'reading',
      fileName: file.name,
      fileSize: file.size,
      recognition: null,
      success: null,
    })
    setMessage('')
    try {
      activeReader.current?.abort()
      const reader = new AbortController()
      activeReader.current = reader
      const parsed = await readBackupInput(file, reader.signal)
      if (!isCurrentInspection()) return
      if (!data || !discData) throw new Error('游戏数据尚未加载，暂时无法安全预检。')
      setFileState({
        phase: 'recognized',
        fileName: file.name,
        fileSize: file.size,
        recognition: null,
        success: null,
      })
      const recognition = await recognizeDataCenterFile(parsed, {
        accountId: accountState?.active?.id ?? null,
        accountName: accountState?.active?.displayName ?? null,
        driveDiscSets: data.driveDiscSets,
        driveDiscSetIdentities: publicScannerSetIdentities,
        rules: discData.rules,
        gameDataVersion: discData.dataVersion,
      })
      if (!isCurrentInspection()) return
      setFileState({
        phase: recognitionPhase(recognition),
        fileName: file.name,
        fileSize: file.size,
        recognition,
        success: null,
      })
    } catch (error) {
      if (!isCurrentInspection()) return
      const detail = playerErrorMessage(error, '文件无法读取。')
      setFileState({
        phase: 'error',
        fileName: file.name,
        fileSize: file.size,
        recognition: {
          kind: 'unknown',
          label: '无法识别',
          targetAccountId: accountState?.active?.id ?? null,
          targetAccountName: accountState?.active?.displayName ?? null,
          counts: { total: 0, add: 0, skip: 0, confirm: 0, failed: 1 },
          preservesOriginal: true,
          replacementScope: null,
          errors: [`${detail} 原数据未变化。`],
          risks: [],
          input: null,
        },
        success: null,
      })
    }
  }

  async function executeRecognition() {
    const recognition = fileState.recognition
    if (!recognition || !data || !discData) return
    const accountId = accountState?.active?.id
    setBusy(true)
    try {
      if (recognition.kind === 'scan_data') {
        const result = await importRecognizedScanDataToActiveAccount(recognition, accountId, {
          driveDiscSets: data.driveDiscSets,
          driveDiscSetIdentities: publicScannerSetIdentities,
          rules: discData.rules,
          gameDataVersion: discData.dataVersion,
        })
        const rosterSummaryNote = result.zodRosterStats
          ? `；合入代理人 ${result.zodRosterStats.agentsAdded + result.zodRosterStats.agentsUpdated} 位、音擎 ${result.zodRosterStats.wEnginesImported} 件、装备盘关联 ${result.zodRosterStats.equippedDiscsLinked} 张`
          : ''
        setFileState((current) => ({
          ...current,
          phase: 'success',
          success: {
            title: result.zodRosterStats ? 'ZOD 账户数据已导入' : '扫描数据已导入',
            detail: `新增 ${result.summary.ready} 张驱动盘，重复跳过 ${result.summary.skipped} 张，失败 ${result.summary.failed} 张${rosterSummaryNote}。`,
            batchId: result.batchId,
          },
        }))
      } else if (recognition.kind === 'scan_staging') {
        if (recognition.counts.confirm > 0) {
          await persistScanImportStaging(recognition.staging, {
            driveDiscSets: data.driveDiscSets,
            driveDiscSetIdentities: publicScannerSetIdentities,
            rules: discData.rules,
            dataVersion: discData.dataVersion,
          })
          await reassessScanImportBatch(recognition.staging.batch.id, {
            driveDiscSets: data.driveDiscSets,
            driveDiscSetIdentities: publicScannerSetIdentities,
            rules: discData.rules,
            dataVersion: discData.dataVersion,
          })
          setMessage(`已载入 ${recognition.counts.confirm} 条需要确认的记录；请在下方完成确认。`)
        } else {
          throw new Error('该扫描暂存无需确认，请导出标准扫描数据后再导入。')
        }
      } else if (recognition.kind === 'account_backup') {
        const identity = recognition.backupPreflight.identity
        setRestoreDisplayName(
          getIndependentRestoreDisplayName(recognition.targetAccountName ?? '玩家账户'),
        )
        setRestoreConfirmation(identity === 'same_name_different_id' ? 'independent' : 'replace')
      } else if (recognition.kind === 'vault_backup') {
        const fresh = await preflightVaultBackupAgainstDatabase(recognition.input)
        if (
          JSON.stringify(fresh.conflicts) !== JSON.stringify(recognition.vaultPreflight.conflicts)
        ) {
          throw new Error('本机账户范围已变化，请重新检查备份并确认所有受影响账户。')
        }
        if (
          !window.confirm(
            `完整替换本机保险库？\n${fresh.conflicts.join('\n')}\n恢复前会保存全部账户副本。`,
          )
        )
          return
        const count = await restoreVaultBackup(
          recognition.input,
          undefined,
          undefined,
          fresh.affectedAccounts ?? [],
        )
        setFileState((current) => ({
          ...current,
          phase: 'success',
          success: { title: '保险库恢复完成', detail: `已完整恢复 ${count} 个账号。` },
        }))
      } else if (recognition.kind === 'legacy_backup') {
        if (!recognition.legacyPreflight.backup) return
        const counts = await restoreBackup(recognition.legacyPreflight.backup)
        setFileState((current) => ({
          ...current,
          phase: 'success',
          success: {
            title: '旧版备份恢复完成',
            detail: `已恢复 ${counts.driveDiscs} 张档案；原子事务已完成。`,
          },
        }))
      }
      setRevision((current) => current + 1)
    } catch (error) {
      const detail = playerErrorMessage(error, '操作失败。')
      setFileState((current) => ({
        ...current,
        phase: 'error',
        recognition: current.recognition
          ? { ...current.recognition, errors: [`${detail} 原数据未变化。`] }
          : current.recognition,
      }))
    } finally {
      setBusy(false)
    }
  }

  async function confirmAccountRestore() {
    const recognition = fileState.recognition
    if (recognition?.kind !== 'account_backup' || !restoreConfirmation) return
    setBusy(true)
    try {
      const result =
        restoreConfirmation === 'independent'
          ? await restoreAccountBackupIndependently(recognition.input, {
              displayName: restoreDisplayName,
            })
          : {
              counts: await restoreAccountBackup(
                recognition.input,
                undefined,
                undefined,
                recognition.backupPreflight.identity,
              ),
            }
      setRestoreConfirmation(null)
      setFileState((current) => ({
        ...current,
        phase: 'success',
        success: {
          title: '账号恢复完成',
          detail:
            restoreConfirmation === 'independent'
              ? `已作为独立玩家账户恢复 ${result.counts.driveDiscs} 张正式驱动盘。${recognition.backupPreflight.backup?.account.status === 'archived' ? '此账户保持归档，未设为当前账户。' : '已设为当前账户。'}`
              : `已恢复目标玩家账户：${result.counts.driveDiscs} 张正式驱动盘。${recognition.backupPreflight.backup?.account.status === 'archived' ? '此账户保持归档，当前账户选择保留。' : '已设为当前账户。'}恢复前副本可在账户与备份下载。`,
        },
      }))
      setRevision((current) => current + 1)
    } catch (error) {
      setRestoreConfirmation(null)
      const detail = playerErrorMessage(error, '恢复失败。')
      setFileState((current) => ({
        ...current,
        phase: 'error',
        recognition: current.recognition
          ? { ...current.recognition, errors: [`${detail} 本地账户数据未改动。`] }
          : current.recognition,
      }))
    } finally {
      setBusy(false)
    }
  }

  return {
    fileState,
    setFileState: (next: SetStateAction<FileState>) => {
      inspectionGeneration.current += 1
      setFileState(next)
    },
    restoreConfirmation,
    setRestoreConfirmation,
    restoreDisplayName,
    setRestoreDisplayName,
    inspectFile,
    executeRecognition,
    confirmAccountRestore,
  }
}
