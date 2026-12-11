import { useSecondarySurfaceCopy } from './secondarySurfaceCopy'
export function SavedPlanExecutionRefreshStatus({
  state,
  onRetry,
  detail,
}: {
  state: 'loading' | 'mismatch' | 'error'
  onRetry?: () => void
  detail?: string
}) {
  const copy = useSecondarySurfaceCopy()
  return (
    <section className="panel status-card" role="status" aria-label={copy('已保存盘面评分')}>
      <p>
        {state === 'loading'
          ? copy('正在更新配装评分…')
          : state === 'mismatch'
            ? copy('重新匹配后可查看新评分。')
            : copy('评分暂时无法加载。')}
      </p>
      {detail ? <p>{detail}</p> : null}
      {state !== 'loading' && onRetry ? (
        <button className="button button--secondary" type="button" onClick={onRetry}>
          {copy('重试读取当前评分')}
        </button>
      ) : null}
    </section>
  )
}
