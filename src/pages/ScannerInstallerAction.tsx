import { useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Check, Download, X } from 'lucide-react'
import { useI18n } from '../i18n'
import {
  scannerDistributionManifest,
  type ScannerDistributionSnapshot,
} from '../scanner/distribution'
import { useInstallerSession } from '../scanner/useInstallerSession'
import { useInstallerTransfer } from '../scanner/useInstallerTransfer'
import { downloadScannerInstaller } from '../scanner/installerDownload'
import {
  installerTransferStatus,
  installerOutcomeMessage,
} from '../scanner/installerTransferStatus'
import { readInstallerRelease } from '../scanner/installerRelease'
import './scanner-installer-action.css'
import { compareToolVersion } from '../scanner/toolUpgradeNotice'
import {
  autoMirrorSwitchedMessage,
  directMirrorDescription,
  directMirrorLabel,
  selectVerifiedDirectMirror,
  shouldAutoSwitchToDirectMirror,
  triggerDirectMirrorDownload,
} from '../scanner/installerDirectMirrors'
import { ScannerPreparationStatus } from './ScannerPreparationStatus'

export function ScannerInstallerAction({
  distribution,
  issueCode,
  onConnect,
  connectionBlocked = false,
  onAttentionChange,
  upgradeNotice,
}: {
  distribution: ScannerDistributionSnapshot
  issueCode?: string
  onConnect?: () => void | Promise<void>
  connectionBlocked?: boolean
  onAttentionChange?: (active: boolean) => void
  upgradeNotice?: string | null
}) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const {
    state,
    bytes,
    transfer,
    timedOut,
    feedbackReport,
    release,
    start,
    cancel,
    pending,
    downloadButton,
    cancelButton,
  } = useInstallerTransfer(useInstallerSession().scanner)
  const publishStatus = useContext(ScannerPreparationStatus)
  const [connectionFailed, setConnectionFailed] = useState(false)
  const [mirrorSwitched, setMirrorSwitched] = useState(false)
  const downloadStartedAtRef = useRef<number | null>(null)
  const autoMirrorTriggeredRef = useRef(false)
  const connectPending = useRef(false)
  const leftAfterDownload = useRef(false)
  const autoConnectAttempted = useRef(false)
  const mounted = useRef(false)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  const complete = state === 'save_requested'
  const expectedSize = release?.size ?? scannerDistributionManifest.helper.size
  const installerVersion = release?.version ?? scannerDistributionManifest.helper.installerVersion
  const versionDescription = `${isEn ? 'Screen Scan installer' : '画面扫描安装包'} v${installerVersion}`
  useEffect(() => {
    onAttentionChange?.(state !== 'idle')
    return () => onAttentionChange?.(false)
  }, [onAttentionChange, state])
  const percent = Math.min(100, Math.floor((bytes / expectedSize) * 100))
  const progressText =
    state === 'saving'
      ? isEn
        ? 'Preparing the file'
        : '正在准备文件'
      : isEn
        ? `Downloading ${percent}%`
        : `下载中 ${percent}%`
  const update = Boolean(
    distribution.state === 'update_available' ||
    compareToolVersion(distribution.installedVersion, distribution.targetVersion) === -1 ||
    upgradeNotice ||
    issueCode === 'helper_incompatible',
  )
  const repair = distribution.state === 'repair_required' || issueCode === 'runtime_repair_required'
  const connect = useCallback(async () => {
    if (connectionBlocked || connectPending.current || !onConnect) return
    connectPending.current = true
    autoConnectAttempted.current = true
    setConnectionFailed(false)
    try {
      await onConnect()
    } catch {
      if (mounted.current) setConnectionFailed(true)
    } finally {
      connectPending.current = false
    }
  }, [connectionBlocked, onConnect])

  useLayoutEffect(() => {
    if (!complete || !onConnect) return
    const left = () => {
      leftAfterDownload.current = true
    }
    const returned = () => {
      if (
        !leftAfterDownload.current ||
        connectionBlocked ||
        autoConnectAttempted.current ||
        connectPending.current
      )
        return
      autoConnectAttempted.current = true
      void connect()
    }
    const visibilityChanged = () => {
      if (document.visibilityState === 'hidden') left()
      else returned()
    }
    window.addEventListener('blur', left)
    window.addEventListener('focus', returned)
    document.addEventListener('visibilitychange', visibilityChanged)
    return () => {
      window.removeEventListener('blur', left)
      window.removeEventListener('focus', returned)
      document.removeEventListener('visibilitychange', visibilityChanged)
    }
  }, [complete, connectionBlocked, onConnect, connect])

  function download() {
    setConnectionFailed(false)
    setMirrorSwitched(false)
    downloadStartedAtRef.current = Date.now()
    autoMirrorTriggeredRef.current = false
    leftAfterDownload.current = false
    autoConnectAttempted.current = false
    const { installerVersion: version, size, sha256 } = scannerDistributionManifest.helper
    return start(
      'screen_scanner_installer',
      release ?? { version, size, sha256 },
      readInstallerRelease,
      (active, options) =>
        downloadScannerInstaller({
          ...options,
          url: active.downloadUrl,
          fileName: active.fileName,
          expectedSize: active.size,
          expectedSha256: active.sha256,
        }),
    )
  }

  const updateMessage = update && (upgradeNotice || distribution.message.includes('有新版本'))
  const message =
    (connectionFailed
      ? isEn
        ? 'Start Screen Scan, then select Connect.'
        : '启动画面扫描后点击连接'
      : '') ||
    installerOutcomeMessage(state, timedOut, locale) ||
    (updateMessage
      ? isEn
        ? 'A verified Screen Scan update is available.'
        : upgradeNotice || distribution.message
      : '')
  const hidden =
    scannerDistributionManifest.runtime.releaseState !== 'published' ||
    (distribution.state === 'ready' && !update && !pending)
  const transferText =
    state === 'downloading' && transfer ? installerTransferStatus(transfer, locale) : progressText
  const preparationMessage = hidden ? '' : pending ? transferText : message
  const feedbackHref = feedbackReport
    ? `/installer-feedback${isEn ? '?lang=en' : ''}#${encodeURIComponent(JSON.stringify(feedbackReport))}`
    : null
  const directMirror = selectVerifiedDirectMirror({
    size: expectedSize,
    sha256: release?.sha256 ?? scannerDistributionManifest.helper.sha256,
  })
  const emphasizeMirror = mirrorSwitched || state === 'error' || transfer?.phase === 'retrying'
  // Merged into the single Download button: only reveal manual mirror fallback link if auto-switch or error/retry occurs
  const showDirectMirror = Boolean(directMirror && emphasizeMirror)

  useEffect(() => {
    if (isEn || !directMirror || autoMirrorTriggeredRef.current) return
    const checkAndSwitch = () => {
      if (autoMirrorTriggeredRef.current) return
      const startedAt = downloadStartedAtRef.current
      if (!startedAt && state !== 'error') return
      const elapsedMs = startedAt ? Date.now() - startedAt : 0
      if (
        shouldAutoSwitchToDirectMirror({
          elapsedMs,
          bytes,
          expectedSize,
          state,
          hasTransfer: Boolean(transfer),
          phase: transfer?.phase,
          timedOut,
        })
      ) {
        autoMirrorTriggeredRef.current = true
        setMirrorSwitched(true)
        if (pending) cancel()
        triggerDirectMirrorDownload(directMirror)
      }
    }
    checkAndSwitch()
    if (!pending) return
    const timer = window.setInterval(checkAndSwitch, 1000)
    return () => window.clearInterval(timer)
  }, [isEn, directMirror, pending, state, bytes, expectedSize, transfer, timedOut, cancel])

  const effectivePreparationMessage =
    mirrorSwitched && directMirror
      ? autoMirrorSwitchedMessage(directMirror.provider, locale)
      : preparationMessage
  useEffect(() => {
    publishStatus?.({ text: effectivePreparationMessage, pending })
    return () => publishStatus?.({ text: '', pending: false })
  }, [publishStatus, effectivePreparationMessage, pending])
  if (hidden) return null

  return (
    <div className="scanner-installer">
      <div
        className={`scanner-installer__control${pending ? ' is-pending' : ''}${complete ? ' is-complete' : ''}`}
      >
        <button
          ref={downloadButton}
          className="button button--quiet scanner-prepare__download"
          type="button"
          onClick={() => void download()}
          disabled={pending}
          aria-description={versionDescription}
          title={versionDescription}
        >
          {complete ? (
            <Check aria-hidden="true" size={16} />
          ) : (
            <Download aria-hidden="true" size={17} />
          )}
          <span>
            {pending
              ? progressText
              : complete
                ? isEn
                  ? 'Redownload'
                  : '重新下载'
                : update
                  ? isEn
                    ? 'Update'
                    : '更新画面扫描'
                  : repair
                    ? isEn
                      ? 'Repair'
                      : '修复画面扫描'
                    : isEn
                      ? 'Download'
                      : '下载画面扫描'}
          </span>
          {!pending ? (
            <small className="scanner-installer__version" aria-hidden="true">
              v{installerVersion}
            </small>
          ) : null}
        </button>
        {pending ? (
          <>
            <progress
              className="scanner-installer__progress"
              aria-label={isEn ? 'Screen Scan download progress' : '画面扫描下载进度'}
              aria-valuetext={`${progressText} · ${transferText}`}
              value={bytes}
              max={expectedSize}
            />
            <button
              ref={cancelButton}
              className="scanner-installer__cancel"
              type="button"
              aria-label={isEn ? 'Cancel download' : '取消下载'}
              title={isEn ? 'Cancel download' : '取消下载'}
              onClick={cancel}
            >
              <X aria-hidden="true" size={15} />
            </button>
          </>
        ) : null}
      </div>
      {(feedbackHref || effectivePreparationMessage || showDirectMirror) && !publishStatus ? (
        <div className="scanner-installer__feedback" role="status">
          {effectivePreparationMessage ? (
            <span className="scanner-installer__notice">{effectivePreparationMessage}</span>
          ) : null}
          {showDirectMirror && directMirror ? (
            <a
              className={`scanner-installer__mirror${emphasizeMirror ? ' is-emphasized' : ''}`}
              href={directMirror.url}
              target="_blank"
              rel="noopener noreferrer"
              referrerPolicy="no-referrer"
              title={directMirrorDescription(directMirror, locale)}
            >
              {directMirrorLabel(directMirror.provider, locale, emphasizeMirror)}
            </a>
          ) : null}
          {feedbackHref ? (
            <a className="scanner-installer__fallback" href={feedbackHref}>
              {isEn ? 'Report a download issue' : '报告下载问题'}
            </a>
          ) : null}
        </div>
      ) : feedbackHref || showDirectMirror ? (
        <div className="scanner-installer__feedback">
          {showDirectMirror && directMirror ? (
            <a
              className={`scanner-installer__mirror${emphasizeMirror ? ' is-emphasized' : ''}`}
              href={directMirror.url}
              target="_blank"
              rel="noopener noreferrer"
              referrerPolicy="no-referrer"
              title={directMirrorDescription(directMirror, locale)}
            >
              {directMirrorLabel(directMirror.provider, locale, emphasizeMirror)}
            </a>
          ) : null}
          {feedbackHref ? (
            <a className="scanner-installer__fallback" href={feedbackHref}>
              {isEn ? 'Report a download issue' : '报告下载问题'}
            </a>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
