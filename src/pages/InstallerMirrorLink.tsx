import { ArrowUpRight } from 'lucide-react'
import { useI18n } from '../i18n'
import type { InstallerMirror } from '../scanner/installerTransferStatus'

type Props = {
  pin: InstallerMirror
  pending: boolean
  suggested: boolean
  onRequest: () => boolean
}

/** A user-initiated navigation. The browser, not the page, manages the new download. */
export function InstallerMirrorLink({ pin, pending, suggested, onRequest }: Props) {
  const en = useI18n().locale === 'en'
  const label = pending ? (en ? 'Switch mirror' : '换用国内镜像') : en ? 'China mirror' : '国内镜像'
  const detail = pending
    ? en
      ? 'Stop this transfer and download from the beginning in your browser.'
      : '停止当前下载，改由浏览器从头下载。'
    : en
      ? 'Start a new download from CNB. Use the original download button to resume.'
      : '新下载可选国内镜像，续传请用原下载按钮。'
  const name =
    pin.tool === 'quick' ? (en ? 'Quick Read' : '资产快读') : en ? 'Screen Scan' : '画面扫描'
  return (
    <a
      className={
        'button button--quiet installer-mirror' +
        (suggested || (!pending && !en) ? ' is-suggested' : '')
      }
      href={pin.url}
      target="_blank"
      rel="noopener noreferrer"
      referrerPolicy="no-referrer"
      aria-label={label + ' · ' + name}
      aria-description={detail}
      title={name + ' v' + pin.version + ' · ' + detail}
      onClick={(event) => {
        if (!event.defaultPrevented && !onRequest()) event.preventDefault()
      }}
    >
      {label}
      {!pending && !en && <small>新下载</small>}
      <ArrowUpRight aria-hidden="true" size={14} />
    </a>
  )
}
