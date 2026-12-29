import { useRef, useState, useEffect } from 'react'
import type { DataCenterFileRecognition } from '../accounts/dataCenter'
import {
  publicScannerDriveDiscData,
  publicScannerSetIdentities,
} from '../application/publicScannerCatalog'
import { usePageOperationScope } from '../components/usePageOperationScope'
import { zodPreviewMessages } from '../accounts/zodPreviewMessages'
import { isZodExportInput } from '../domain/zodImportAdapter'
import { useI18n } from '../i18n'

type ZodPreview = Extract<DataCenterFileRecognition, { kind: 'scan_data' }>
const data = publicScannerDriveDiscData
const zodContext = data && {
  driveDiscSets: data.driveDiscSets,
  driveDiscSetIdentities: publicScannerSetIdentities,
  rules: data.rules,
  gameDataVersion: data.dataVersion,
}

export function ScannerZodImport({
  account,
  disabled,
  input,
  onDismiss,
  onSaving,
  onImported,
}: {
  account: { id: string; displayName: string }
  disabled: boolean
  input: unknown
  onDismiss: () => void
  onSaving: (busy: boolean) => void
  onImported: () => void
}) {
  const { locale } = useI18n()
  const english = locale === 'en'
  const scope = usePageOperationScope(account.id)
  const [preview, setPreview] = useState<ZodPreview | null>(null)
  const [feedback, setFeedback] = useState<{ kind: 'error' | 'success'; text: string } | null>(null)
  const [pending, setPending] = useState(false)
  const hasBlockingIssues = (preview?.counts.failed ?? 0) > 0
  const messages = zodPreviewMessages(preview, english)
  const pendingRef = useRef(false)
  const context = zodContext
  useEffect(() => {
    const isCurrent = scope()
    async function inspect() {
      setPending(true)
      try {
        if (!context || !isZodExportInput(input)) throw new Error('format')
        const { recognizeDataCenterFile } = await import('../accounts/dataCenter')
        if (!isCurrent()) return
        const result = await recognizeDataCenterFile(input, {
          ...context,
          accountId: account.id,
          accountName: account.displayName,
        })
        if (!isCurrent()) return
        if (result.kind !== 'scan_data') throw new Error('recognition')
        setPreview(result)
      } catch {
        if (isCurrent())
          setFeedback({
            kind: 'error',
            text: english
              ? 'Choose a valid Zenless Optimizer (ZOD) JSON file under 32 MiB.'
              : '请选择有效的 Zenless Optimizer（ZOD）JSON 文件，大小须小于 32 MiB。',
          })
      } finally {
        if (isCurrent()) setPending(false)
      }
    }
    void inspect()
  }, [account.id, account.displayName, context, input, scope, english])

  async function confirm() {
    if (
      disabled ||
      !context ||
      !preview ||
      preview.targetAccountId !== account.id ||
      hasBlockingIssues ||
      pendingRef.current
    )
      return
    const isCurrent = scope()
    pendingRef.current = true
    onSaving(true)
    setPending(true)
    setFeedback(null)
    try {
      const { importDriveDiscsToAccount } = await import('../accounts/dataCenter')
      if (!isCurrent()) return
      const result = await importDriveDiscsToAccount(
        account.id,
        preview.input,
        context,
        undefined,
        () => {
          if (!isCurrent()) throw new Error('account_changed')
        },
      )
      if (!isCurrent()) return
      setPreview(null)
      const roster = result.zodRosterStats
      const agents = roster ? roster.agentsAdded + roster.agentsUpdated : 0
      setFeedback({
        kind: 'success',
        text:
          roster && !result.readyDiscs.length && (agents || roster.wEnginesImported)
            ? english
              ? `Imported · Agents ${agents} · W-Engines ${roster.wEnginesImported}`
              : `导入完成，代理人 ${agents} 名 · 音擎 ${roster.wEnginesImported} 件`
            : english
              ? `Import complete. Added ${result.readyDiscs.length} Drive Discs.`
              : `导入完成，新增 ${result.readyDiscs.length} 张驱动盘。`,
      })
      onImported()
    } catch {
      if (isCurrent())
        setFeedback({
          kind: 'error',
          text: english
            ? 'Import failed. Your account was left unchanged. Select the file again and review it.'
            : '导入失败，账户未更改。请重新选择文件并核对。',
        })
    } finally {
      if (isCurrent()) {
        onSaving(false)
        pendingRef.current = false
        setPending(false)
      }
    }
  }

  return (
    <section className="scanner-workbench__zod" aria-label={english ? 'ZOD import' : 'ZOD 导入'}>
      <div>
        <strong>Zenless Optimizer (ZOD)</strong>
        <p>
          {english
            ? `Import Agents, W-Engines and Drive Discs into “${account.displayName}”. If the file lacks a unique disc number, Soda matches discs by their stats.`
            : `将代理人、音擎和驱动盘导入“${account.displayName}”。文件缺少驱动盘编号时，按词条匹配。`}
        </p>
        {pending && !preview ? (
          <p role="status">{english ? 'Checking ZOD file…' : '正在检查 ZOD 文件…'}</p>
        ) : null}
        {preview ? (
          <section aria-label={english ? 'ZOD import preview' : 'ZOD 导入预览'}>
            <p>
              {english
                ? `Discs to add: ${preview.counts.add} · Skip: ${preview.counts.skip} · Errors: ${preview.counts.failed} · Agents: ${preview.zodRoster?.agents.length ?? 0} · W-Engines: ${preview.zodRoster?.wEngines.length ?? 0}`
                : `新增驱动盘 ${preview.counts.add} 张 · 跳过 ${preview.counts.skip} 张 · 错误 ${preview.counts.failed} 项 · 代理人 ${preview.zodRoster?.agents.length ?? 0} 名 · 音擎 ${preview.zodRoster?.wEngines.length ?? 0} 件`}
            </p>
            {hasBlockingIssues ? (
              <p role="alert">
                {messages?.errors.join(' · ')}
                {english ? '. Nothing was imported.' : '。未导入任何记录。'}
              </p>
            ) : null}
            {messages?.risks.map((risk) => (
              <p key={risk}>{risk}</p>
            ))}
          </section>
        ) : null}
        {feedback ? (
          <p role={feedback.kind === 'error' ? 'alert' : 'status'}>{feedback.text}</p>
        ) : null}
      </div>
      {preview ? (
        <button
          className="button button--primary"
          type="button"
          disabled={disabled || pending || hasBlockingIssues}
          onClick={() => void confirm()}
        >
          {english ? 'Confirm ZOD import' : '确认 ZOD 导入'}
        </button>
      ) : null}
      <button
        type="button"
        className="button button--quiet"
        disabled={pending && Boolean(preview)}
        onClick={onDismiss}
      >
        {feedback?.kind === 'success' ? (english ? 'Done' : '完成') : english ? 'Cancel' : '取消'}
      </button>
    </section>
  )
}
