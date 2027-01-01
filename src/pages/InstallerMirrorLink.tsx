import { ArrowUpRight } from 'lucide-react'
import { useI18n } from '../i18n'
import pins from '../scanner/installerMirrorPins.json'

type Props = {
  tool: keyof typeof pins
  release: { version: string; size: number | null; sha256: string | null }
  pending: boolean
  suggested: boolean
  onRequest: () => boolean
}

/** A user-initiated navigation. The browser, not the page, manages the new download. */
export function InstallerMirrorLink({ tool, release, pending, suggested, onRequest }: Props) {
  const en = useI18n().locale === 'en'
  const pin = pins[tool]
  if (release.version !== pin.version || release.size !== pin.size || release.sha256 !== pin.sha256)
    return null
  const label = pending ? (en ? 'Switch to CNB' : '切换国内直连') : en ? 'China mirror' : '国内直连'
  const detail = pending
    ? en
      ? 'Stop this transfer and download from the beginning in your browser.'
      : '停止当前下载，改由浏览器从头下载。'
    : en
      ? 'Download from CNB in your browser.'
      : '由浏览器从 CNB 下载。'
  const name = tool === 'quick' ? (en ? 'Quick Read' : '资产快读') : en ? 'Screen Scan' : '画面扫描'
  return (
    <a
      className={suggested ? 'installer-mirror is-suggested' : 'installer-mirror'}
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
      <ArrowUpRight aria-hidden="true" size={14} />
    </a>
  )
}
