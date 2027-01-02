import pins from './installerMirrorPins.json'
import type { AppLocale } from '../i18n'
import type { InstallerTransferProgress } from './installerDownload'

export type InstallerMirror = { tool: keyof typeof pins; url: string; version: string }

export function verifiedInstallerMirror(
  tool: keyof typeof pins,
  release: { version: string; size: number | null; sha256: string | null },
): InstallerMirror | null {
  const pin = pins[tool]
  return release.version === pin.version &&
    release.size === pin.size &&
    release.sha256 === pin.sha256
    ? { tool, url: pin.url, version: pin.version }
    : null
}

export function installerMirrorHint(text: string, show: boolean, locale: AppLocale) {
  if (!show) return text
  return (
    text + (locale === 'en' ? ' · Switching mirrors starts over.' : ' · 换用国内镜像会从头下载。')
  )
}

export function installerConnectionHint(locale: AppLocale) {
  return locale === 'en'
    ? 'First time? Download and install, then connect. Already installed? Connect directly. To update, select Upgrade in the installer.'
    : '首次使用先下载安装，装过直接连接。更新时打开安装包，选「升级安装」。'
}

export function installerOutcomeMessage(
  state: string,
  timedOut = false,
  locale: AppLocale = 'zh-CN',
  reason?: InstallerTransferProgress['waitReason'],
) {
  if (state === 'error' && !timedOut) {
    if (reason === 'rate_limit')
      return locale === 'en'
        ? 'Too many downloads. Try again later.'
        : '下载请求过多，请稍后继续下载。'
    if (reason === 'server_busy')
      return locale === 'en'
        ? 'The download service is busy. Try again later.'
        : '下载服务繁忙，请稍后继续下载。'
    if (reason === 'network')
      return locale === 'en'
        ? 'Download interrupted. Check your connection and try again.'
        : '下载连接中断，请检查网络后继续下载。'
  }
  if (state === 'mirror_requested')
    return locale === 'en'
      ? 'Check your browser downloads. After installing, select Connect.'
      : '请在浏览器下载列表查看进度，安装后点击连接。'
  if (locale === 'en') {
    if (state === 'save_requested')
      return 'Open the installer from your browser downloads, install the tool, then select Connect.'
    if (state === 'cancelled') return 'Download cancelled. You can download the installer again.'
    if (state === 'error')
      return timedOut
        ? 'The download timed out. Try downloading again.'
        : 'The download did not finish. Try again.'
    return ''
  }
  if (state === 'save_requested') return '文件已准备，请在下载列表打开安装包，安装后点击连接。'
  if (state === 'cancelled') return '下载已取消，可重新下载。'
  if (state === 'error') return timedOut ? '下载超时，请重试下载。' : '下载未完成，请重试。'
  return ''
}

function amount(bytes: number) {
  if (!Number.isFinite(bytes) || bytes < 0) return '—'
  return bytes >= 1_000_000
    ? `${(bytes / 1_000_000).toFixed(1)} MB`
    : bytes >= 1_000
      ? `${Math.floor(bytes / 1_000)} KB`
      : `${Math.floor(bytes)} B`
}

/** Short feedback for the existing preparation status, never a second status card. */
export function installerTransferStatus(
  progress: InstallerTransferProgress,
  locale: AppLocale = 'zh-CN',
) {
  const isEn = locale === 'en'
  if (
    progress.phase === 'retrying' &&
    ['rate_limit', 'server_busy'].includes(progress.waitReason ?? '')
  ) {
    const busy = progress.waitReason === 'server_busy'
    const message = isEn
      ? busy
        ? 'Download service busy'
        : 'Too many downloads'
      : busy
        ? '下载服务繁忙'
        : '下载请求过多'
    return message + (isEn ? ' · Retrying' : '，等待重试') + ' (' + progress.retryAttempt + '/3)'
  }
  if (progress.phase === 'retrying')
    return isEn
      ? `Connection interrupted. ${progress.bytes ? 'Resuming' : 'Retrying'} (${progress.retryAttempt}/3)`
      : `连接中断，正在${progress.bytes ? '续传' : '重试'}（${progress.retryAttempt}/3）`
  const received = `${amount(progress.bytes)} / ${amount(progress.total)}`
  const speed =
    progress.bytesPerSecond > 0
      ? `${amount(progress.bytesPerSecond)}/s`
      : progress.resumedBytes > 0
        ? isEn
          ? 'Resuming download'
          : '继续下载中'
        : isEn
          ? 'Connecting'
          : '连接中'
  return `${received} · ${speed}${progress.resumedBytes > 0 ? (isEn ? ' · Resumed' : ' · 已续传') : ''}`
}
