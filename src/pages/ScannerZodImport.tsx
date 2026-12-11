import { useRef, useState } from 'react'
import type { DataCenterFileRecognition } from '../accounts/dataCenter'
import { localDataFileMaxBytes } from '../application/localDataFile'
import { publicScannerDriveDiscData } from '../application/publicScannerCatalog'
import { JsonFilePicker } from '../components/JsonFilePicker'
import { usePageOperationScope } from '../components/usePageOperationScope'
import { isZodExportInput } from '../domain/zodImportAdapter'
import { useI18n } from '../i18n'

type ZodPreview = Extract<DataCenterFileRecognition, { kind: 'scan_data' }>

export function ScannerZodImport({
  account,
  disabled,
  onImported,
}: {
  account: { id: string; displayName: string }
  disabled: boolean
  onImported: () => void
}) {
  const { locale } = useI18n()
  const english = locale === 'en'
  const scope = usePageOperationScope(account.id)
  const [preview, setPreview] = useState<ZodPreview | null>(null)
  const [feedback, setFeedback] = useState<{ kind: 'error' | 'success'; text: string } | null>(null)
  const [pending, setPending] = useState(false)
  const hasBlockingIssues = (preview?.counts.failed ?? 0) > 0
  const pendingRef = useRef(false)
  const data = publicScannerDriveDiscData
  const context = data && {
    driveDiscSets: data.driveDiscSets,
    rules: data.rules,
    gameDataVersion: data.dataVersion,
  }

  async function inspect(file: File) {
    if (disabled || !context || pendingRef.current) return
    const isCurrent = scope()
    pendingRef.current = true
    setPending(true)
    setPreview(null)
    setFeedback(null)
    try {
      if (file.size > localDataFileMaxBytes) throw new Error('size')
      const input: unknown = JSON.parse(await file.text())
      if (!isCurrent()) return
      if (!isZodExportInput(input)) throw new Error('format')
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
      if (isCurrent()) {
        pendingRef.current = false
        setPending(false)
      }
    }
  }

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
      setFeedback({
        kind: 'success',
        text: english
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
        pendingRef.current = false
        setPending(false)
      }
    }
  }

  return (
    <details>
      <summary>
        {english ? 'Import Zenless Optimizer (ZOD) JSON' : '导入 Zenless Optimizer（ZOD）JSON'}
      </summary>
      <p>
        {english
          ? `Import to ${account.displayName}. Exports without game disc IDs match on stats.`
          : `导入至 ${account.displayName}。没有游戏盘 ID 的导出会按词条匹配。`}
      </p>
      <JsonFilePicker
        inputLabel="ZOD JSON"
        onFile={inspect}
        disabled={disabled || !context || pending}
        checking={pending}
      />
      {preview ? (
        <section aria-label={english ? 'ZOD import preview' : 'ZOD 导入预检'}>
          <p>
            {english
              ? `Discs to add: ${preview.counts.add} · Skip: ${preview.counts.skip} · Errors: ${preview.counts.failed} · Agents: ${preview.zodRoster?.agents.length ?? 0} · W-Engines: ${preview.zodRoster?.wEngines.length ?? 0}`
              : `新增驱动盘 ${preview.counts.add} 张 · 跳过 ${preview.counts.skip} 张 · 错误 ${preview.counts.failed} 项 · 代理人 ${preview.zodRoster?.agents.length ?? 0} 名 · 音擎 ${preview.zodRoster?.wEngines.length ?? 0} 件`}
          </p>
          {hasBlockingIssues ? (
            <p role="alert">
              {english
                ? 'Some records failed validation. Correct the export before importing.'
                : '部分记录未通过校验。请修正导出文件后再导入。'}
            </p>
          ) : null}
          {preview.risks.length ? (
            <p>
              {english
                ? 'Some entries are unmatched or need review.'
                : '部分字段未匹配或需要检查。'}
            </p>
          ) : null}
          <button
            className="button"
            type="button"
            disabled={disabled || pending || hasBlockingIssues}
            onClick={() => void confirm()}
          >
            {english ? 'Confirm ZOD import' : '确认 ZOD 导入'}
          </button>
        </section>
      ) : null}
      {feedback ? (
        <p role={feedback.kind === 'error' ? 'alert' : 'status'}>{feedback.text}</p>
      ) : null}
    </details>
  )
}
