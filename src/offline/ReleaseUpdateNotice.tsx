import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useAppLocale } from '../i18n/useAppLocale'
import { browserRelease } from './browserRelease'
import { canReload, waitForIdleHome } from './idleRelease'
import {
  reserveReload,
  retryReleaseEvent,
  watchReleaseUpdates,
  type ReleaseUpdate,
} from './releaseUpdate'

export function ReleaseUpdateNotice({ home }: { home: boolean }) {
  const en = useAppLocale() === 'en'
  const dialog = useRef<HTMLDialogElement>(null)
  const [update, setUpdate] = useState<ReleaseUpdate>()
  const [checking, setChecking] = useState(false)
  const blocked = Boolean(update)
  const ready = update && 'worker' in update ? update : undefined

  useEffect(() => {
    const pageRelease = browserRelease()
    if (pageRelease) return watchReleaseUpdates(pageRelease, setUpdate)
  }, [])
  useLayoutEffect(() => {
    const modal = dialog.current
    if (!blocked || !modal) return
    modal.showModal()
    return () => modal.close()
  }, [blocked])
  useEffect(() => {
    if (!home || !ready || checking) return
    return waitForIdleHome(ready, () => {
      setUpdate((current) =>
        current === ready ? { releaseId: ready.releaseId, phase: 'failed' } : current,
      )
    })
  }, [home, ready, checking])

  if (!update) return null
  const failed = 'phase' in update && update.phase === 'failed'
  async function apply() {
    if (!ready || checking) return
    setChecking(true)
    if (await canReload(ready)) {
      // A deliberate click can recover even when session storage is blocked.
      reserveReload(ready.releaseId)
      window.location.reload()
      return
    }
    setChecking(false)
    setUpdate((current) =>
      current === ready ? { releaseId: ready.releaseId, phase: 'failed' } : current,
    )
  }
  const title = failed
    ? en
      ? 'Update incomplete'
      : '网页更新未完成'
    : ready
      ? en
        ? 'Update required'
        : '请更新网页'
      : en
        ? 'Updating'
        : '正在更新网页'
  const message = failed
    ? en
      ? 'The update could not be verified. Check your connection and retry.'
      : '新版文件校验失败或网络中断。请联网后重试。'
    : !ready
      ? en
        ? 'Verifying the new files. Stay online.'
        : '正在校验新版文件，请保持联网。'
      : home
        ? en
          ? 'This page will refresh when idle.'
          : '新版已就绪，首页空闲后自动更新。'
        : en
          ? 'This page is disabled. Updating will reload the page and discard unsaved input.'
          : '当前页已停用。更新会刷新页面，未提交的输入不会自动保存。'
  // A native modal uses the top layer and still inherits the shell's button styles.
  return (
    <dialog
      ref={dialog}
      data-release-update=""
      className="soda-release-update"
      aria-labelledby="release-title"
      aria-describedby="release-message"
      onCancel={(event) => event.preventDefault()}
      onKeyDown={(event) => event.stopPropagation()}
    >
      <h2 id="release-title">{title}</h2>
      <p id="release-message" role="status">
        {message}
      </p>
      {failed && (
        <button
          type="button"
          className="button button--primary"
          onClick={() => window.dispatchEvent(new Event(retryReleaseEvent))}
        >
          {en ? 'Retry update' : '重试更新'}
        </button>
      )}
      {ready && (
        <button
          type="button"
          className="button button--primary"
          disabled={checking}
          onClick={apply}
        >
          {en ? 'Update page' : '更新网页'}
        </button>
      )}
    </dialog>
  )
}
