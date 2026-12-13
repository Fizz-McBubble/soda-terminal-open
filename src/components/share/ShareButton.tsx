import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Image as Picture, X } from 'lucide-react'
import { useI18n } from '../../i18n'
import type { PortraitState } from './sharePortrait'
import type { ShareSource } from './shareFacts'
import './ShareButton.css'

/** Snapshot the active pane only when requested. No upload, tracking or extra solve. */
export function ShareButton({
  source,
  disabled = false,
}: {
  source: ShareSource
  disabled?: boolean
}) {
  const { locale } = useI18n()
  const en = locale === 'en'
  const dialog = useRef<HTMLDialogElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const [guide, setGuide] = useState(false)
  const canSwitch = source.kind === 'agent' && source.agent.discs.length > 0
  const attempt = useRef<AbortController | null>(null)
  const [open, setOpen] = useState(false)
  const [file, setFile] = useState<{ url: string; blob: Blob; state: PortraitState } | null>(null)
  const [note, setNote] = useState('')
  const label = en ? 'Share card' : '分享图'
  useEffect(() => {
    if (!open) return
    const panel = dialog.current
    panel?.showModal()
    return () => panel?.close()
  }, [open])
  useEffect(
    () => () => {
      if (file) URL.revokeObjectURL(file.url)
    },
    [file],
  )
  useEffect(
    () => () => {
      attempt.current?.abort()
    },
    [],
  )
  function close() {
    attempt.current?.abort()
    setOpen(false)
    setFile(null)
    setNote('')
  }
  async function preview(button: HTMLButtonElement, asGuide = source.kind === 'agent') {
    setGuide(asGuide)
    setFile(null)
    attempt.current?.abort()
    const ticket = new AbortController()
    attempt.current = ticket
    const scope = button.closest('.workbench, .top10, .f5v-box-team-preview, .team-execution')
    setNote('')
    setOpen(true)
    try {
      const { renderShareCard } = await import('./renderShareCard')
      if (ticket.signal.aborted) return
      if (!scope?.isConnected || !scope.contains(button)) throw new Error('inactive')
      await renderShareCard(scope, source, locale, asGuide, ticket.signal, (blob, state) => {
        setFile({ blob, state, url: URL.createObjectURL(blob) })
        setNote('')
      })
    } catch {
      if (!ticket.signal.aborted) {
        setFile(null)
        setNote(
          en
            ? 'Could not make the image. Reopen the build and try again.'
            : '未能生成图片，请重新打开方案再试。',
        )
      }
    }
  }
  async function copy() {
    const ticket = attempt.current
    if (!file || !ticket || ticket.signal.aborted) return
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': file.blob })])
      if (!ticket.signal.aborted)
        setNote(en ? 'Copied. Paste it into your chat.' : '图片已复制，可以粘贴到聊天窗口。')
    } catch {
      if (ticket.signal.aborted) return
      setNote(
        en ? 'Clipboard unavailable. Save the PNG instead.' : '无法访问剪贴板，可以保存图片。',
      )
    }
  }
  const message =
    file?.state === 'loading'
      ? en
        ? 'Loading portraits…'
        : '正在补齐头像…'
      : file?.state === 'slow'
        ? en
          ? 'Still loading portraits. You can save this preview now.'
          : '头像仍在加载，可以先保存当前预览。'
        : file?.state === 'partial'
          ? en
            ? 'Initials stand in for unavailable portraits.'
            : '未加载的头像已用首字代替。'
          : en
            ? 'Created on this device. No account name or UID.'
            : '本机生成，不含账户名和 UID。'
  return (
    <>
      <button
        ref={trigger}
        className="button button--quiet soda-share"
        type="button"
        aria-haspopup="dialog"
        aria-label={label}
        title={label}
        disabled={disabled}
        onClick={(e) => void preview(e.currentTarget)}
      >
        <Picture size={15} aria-hidden="true" />
        <span>{en ? 'Share' : '分享图'}</span>
      </button>
      {open &&
        createPortal(
          <dialog
            className="soda-share-dialog"
            ref={dialog}
            aria-label={label}
            onCancel={close}
            onClick={(e) => {
              if (e.target === e.currentTarget) close()
            }}
          >
            <div className="soda-share-shell">
              <header>
                <strong>{label}</strong>
                <small>PNG · 1080 × 1350</small>
                <button
                  type="button"
                  aria-label={en ? 'Close' : '关闭'}
                  className="soda-share-close"
                  onClick={close}
                >
                  <X size={18} />
                </button>
              </header>
              {canSwitch && (
                <div
                  className="soda-share-types"
                  role="group"
                  aria-label={en ? 'Card type' : '分享内容'}
                >
                  {[true, false].map((isGuide) => (
                    <button
                      type="button"
                      key={String(isGuide)}
                      aria-pressed={guide === isGuide}
                      onClick={() => {
                        if (guide !== isGuide && trigger.current)
                          void preview(trigger.current, isGuide)
                      }}
                    >
                      {isGuide ? (en ? 'Build guide' : '养成建议') : en ? 'Loadout' : '六盘配装'}
                    </button>
                  ))}
                </div>
              )}
              {file ? (
                <img src={file.url} alt={en ? 'Share card preview' : '分享图预览'} />
              ) : (
                <p role="status">{note || (en ? 'Creating image…' : '生成图片中…')}</p>
              )}
              {file && (
                <>
                  <small role="status">{note || message}</small>
                  {file.state !== 'loading' && (
                    <footer>
                      {typeof ClipboardItem !== 'undefined' &&
                        typeof navigator.clipboard?.write === 'function' && (
                          <button
                            type="button"
                            className="button button--quiet"
                            onClick={() => void copy()}
                          >
                            {en ? 'Copy image' : '复制图片'}
                          </button>
                        )}
                      <a
                        className="button button--primary"
                        href={file.url}
                        download={'Soda-Terminal-' + source.kind + '.png'}
                      >
                        {en ? 'Save PNG' : '保存图片'}
                      </a>
                    </footer>
                  )}
                </>
              )}
            </div>
          </dialog>,
          document.body,
        )}
    </>
  )
}
