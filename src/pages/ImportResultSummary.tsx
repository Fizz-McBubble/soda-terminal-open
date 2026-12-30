import { ArrowRight, Disc3, Sparkles, Users } from 'lucide-react'

const metricIcons = { discs: Disc3, agents: Users, added: Sparkles }
type ResultMetric = {
  kind: keyof typeof metricIcons
  label: string
  count: number
  previous?: number
}

function changeLabel(change: number, isEn: boolean) {
  if (change === 0) return isEn ? 'Same count' : '数量不变'
  if (isEn) return change > 0 ? `${change} more` : `${-change} fewer`
  return change > 0 ? `比上次多 ${change} 张` : `比上次少 ${-change} 张`
}

function ResultMetricRow({
  metric,
  isEn,
  compact,
}: {
  metric: ResultMetric
  isEn: boolean
  compact: boolean
}) {
  const { kind, label, count, previous } = metric
  const Icon = metricIcons[kind]
  const unit = isEn ? '' : kind === 'agents' ? ' 位' : ' 张'
  const change = previous === undefined ? undefined : count - previous
  return (
    <div>
      <dt>
        {compact && <Icon size={18} aria-hidden="true" />}
        {label}
      </dt>
      <dd>
        {compact && previous !== undefined && previous > 0 && previous !== count && (
          <span className="import-result-previous">
            <span className="visually-hidden">{isEn ? 'Previous count ' : '上次 '}</span>
            {previous}
            <ArrowRight size={15} aria-hidden="true" />
            <span className="visually-hidden">{isEn ? 'Current count ' : '本次 '}</span>
          </span>
        )}
        <strong>
          {count}
          {unit}
        </strong>
        {compact && change !== undefined && (
          <span
            className="import-result-change"
            role="img"
            aria-label={changeLabel(change, isEn)}
            data-delta-sign={change === 0 ? 'zero' : change > 0 ? 'positive' : 'negative'}
          >
            {change === 0 ? (isEn ? 'Same' : '持平') : change > 0 ? `+${change}` : `−${-change}`}
          </span>
        )}
      </dd>
    </div>
  )
}

export function ImportResultSummary({
  isEn,
  accountName,
  region,
  metrics,
  details = [],
  compact = true,
}: {
  isEn: boolean
  accountName: string
  region?: string
  metrics: ResultMetric[]
  details?: string[]
  compact?: boolean
}) {
  return (
    <div className={compact ? 'import-result-summary' : 'import-result-summary--standalone'}>
      <p className={compact ? undefined : 'asset-quick-read__target'}>
        <span>
          {isEn ? 'Import to: ' : '导入目标：'}
          <strong>
            {accountName || (isEn ? 'No target account selected' : '尚未选择目标账户')}
          </strong>
        </span>
        {region && <span className="import-result-region">{region}</span>}
      </p>
      <dl className={compact ? undefined : 'asset-quick-read__counts'}>
        {metrics.map((metric) => (
          <ResultMetricRow key={metric.kind} metric={metric} isEn={isEn} compact={compact} />
        ))}
      </dl>
      {details.length > 0 && (
        <ul>
          {details.map((detail, index) => (
            <li key={index}>{detail}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
