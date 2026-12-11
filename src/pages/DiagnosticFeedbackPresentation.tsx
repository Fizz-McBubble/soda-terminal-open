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
  actions,
  message,
  localMessage,
  previous = false,
  variant = 'button',
  showIndicator = false,
}: {
  title: string
  label?: string
  problem: string
  nextAction: string
  metadata?: string[]
  metadataLabel?: string
  receiptId?: string
  actions?: ReactNode
  message?: string
  localMessage?: string
  previous?: boolean
  variant?: 'text' | 'button'
  showIndicator?: boolean
}) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const resolvedLabel = label ?? (isEn ? 'Diagnostics' : '查看诊断')
  const resolvedMetaLabel = metadataLabel ?? (isEn ? 'Diagnostic summary' : '本次诊断概况')
  return (
    <ExplanationPopover
      label={resolvedLabel}
      title={title}
      align="start"
      variant={variant}
      showIndicator={showIndicator}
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
            ? 'Sent only when you click submit and retained for 30 days. Never includes accounts, file paths, snapshots, or raw traffic.'
            : '仅在点击时发送问题信息，保留 30 天。不含账户、路径、资产快照和原始流量。'}
        </p>
        {actions ? <div className="scanner-diagnostic-feedback__actions">{actions}</div> : null}
      </div>
      {localMessage ? <p aria-live="polite">{localMessage}</p> : null}
      {message ? <p role="status">{message}</p> : null}
    </ExplanationPopover>
  )
}
