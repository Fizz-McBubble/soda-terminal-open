import type { ReactNode } from 'react'
import { FileText } from 'lucide-react'
import { ExplanationPopover } from '../components/ExplanationPopover'
import { useI18n } from '../i18n'

export function DiagnosticEntry({
  title,
  status,
  statusRole,
  children,
  inline = false,
}: {
  title: string
  status: string
  statusRole?: 'alert' | 'status'
  children: ReactNode
  inline?: boolean
}) {
  if (inline) {
    return (
      <section
        className="scanner-diagnostic-entry scanner-diagnostic-entry--inline"
        aria-label={title}
      >
        <span className="scanner-diagnostic-entry__heading sr-only">
          <strong>{title}</strong>
        </span>
        {children}
        <span className="scanner-diagnostic-entry__status sr-only" role={statusRole}>
          {status}
        </span>
      </section>
    )
  }
  return (
    <section className="scanner-diagnostic-entry" aria-label={title}>
      <div className="scanner-diagnostic-entry__heading">
        <strong>
          <FileText size={18} aria-hidden="true" />
          {title}
        </strong>
        {children}
      </div>
      <p className="scanner-diagnostic-entry__status" title={status} role={statusRole}>
        {status}
      </p>
    </section>
  )
}

export function DiagnosticPopover({
  title,
  label,
  problem,
  nextAction,
  metadata = [],
  metadataLabel,
  receiptId,
  delivery,
  actions,
  message,
  localMessage,
  previous = false,
  variant = 'button',
}: {
  title: string
  label?: string
  problem: string
  nextAction: ReactNode
  metadata?: string[]
  metadataLabel?: string
  receiptId?: string
  delivery?: { pending?: boolean; receivedAt?: string; unconfirmed?: boolean }
  actions?: ReactNode
  message?: string
  localMessage?: string
  previous?: boolean
  variant?: 'text' | 'button'
}) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const resolvedLabel = delivery?.receivedAt
    ? isEn
      ? 'Auto-report sent · Details'
      : '已自动反馈 · 查看'
    : delivery?.pending
      ? isEn
        ? 'Sending…'
        : '反馈中…'
      : delivery?.unconfirmed
        ? receiptId
          ? isEn
            ? 'Sent · Details'
            : '已反馈 · 查看'
          : isEn
            ? 'Delivery unconfirmed · Details'
            : '反馈未确认 · 查看诊断'
        : (label ?? (isEn ? 'Diagnostics' : '查看诊断'))
  const resolvedMetaLabel = metadataLabel ?? (isEn ? 'Diagnostic summary' : '本次诊断概况')
  return (
    <ExplanationPopover
      label={resolvedLabel}
      title={title}
      align="start"
      variant={variant}
      className="scanner-guide scanner-diagnostic-feedback__details"
    >
      {previous ? <p>{isEn ? 'Previous scan issue record' : '上次扫描的问题记录'}</p> : null}
      <div className="scanner-diagnostic-feedback__guidance">
        <p>
          <strong>{isEn ? 'Issue' : '遇到的问题'}</strong>
          <span>{problem}</span>
        </p>
        <p>
          <strong>{isEn ? 'Recommended Action' : '可以这样做'}</strong>
          <span>{nextAction}</span>
        </p>
      </div>
      <div className="scanner-diagnostic-feedback__metadata" aria-label={resolvedMetaLabel}>
        {metadata.map((item) => (
          <span key={item}>{item}</span>
        ))}
      </div>
      {receiptId ? (
        <p className="scanner-diagnostic-feedback__receipt">
          <strong>{isEn ? 'Receipt ID' : '回执编号'}</strong>
          <span>{receiptId}</span>
        </p>
      ) : null}
      <div className="scanner-diagnostic-feedback__footer">
        <p className="scanner-diagnostic-feedback__privacy">
          {isEn
            ? 'Sent manually or for new failures if you enabled automatic feedback. Kept for 30 days. No accounts, paths, screenshots, snapshots or raw traffic.'
            : '手动发送，或开启自动反馈后在新任务失败时发送。保留 30 天，不含账户、路径、截图、资产快照和原始流量。'}
        </p>
        {actions ? <div className="scanner-diagnostic-feedback__actions">{actions}</div> : null}
      </div>
      {localMessage ? <p aria-live="polite">{localMessage}</p> : null}
      {message ? <p role="status">{message}</p> : null}
    </ExplanationPopover>
  )
}
