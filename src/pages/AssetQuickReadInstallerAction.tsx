import { useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Download, X } from 'lucide-react'
import { useI18n } from '../i18n'
import {
  assetQuickReadDownloadAvailable,
  assetQuickReadRelease,
  type AssetQuickReadRelease,
} from '../assetQuickRead/distribution'
import {
  downloadAssetQuickReadInstaller,
  readAssetQuickReadInstallerRelease,
} from '../assetQuickRead/installerDownload'
import { useInstallerSession } from '../scanner/useInstallerSession'
import { useInstallerTransfer } from '../scanner/useInstallerTransfer'
import {
  installerTransferStatus,
  installerOutcomeMessage,
} from '../scanner/installerTransferStatus'
import './scanner-installer-action.css'
import './AssetQuickReadInstallerAction.css'
import { assetQuickReadUpgradeNotice } from '../assetQuickRead/upgradeNotice'
import {
  autoMirrorSwitchedMessage,
  directMirrorDescription,
  directMirrorLabel,
  selectVerifiedDirectMirror,
  shouldAutoSwitchToDirectMirror,
  triggerDirectMirrorDownload,
} from '../scanner/installerDirectMirrors'
import { ScannerPreparationStatus } from './ScannerPreparationStatus'

export function AssetQuickReadInstallerAction({
  connected = false,
  blocked = false,
  release = assetQuickReadRelease,
  onConnect,
  onReturnConnect,
  onBusyChange,
  toolVersion,
}: {
  connected?: boolean
  blocked?: boolean
  release?: AssetQuickReadRelease
  onConnect?: () => void | Promise<void>
  onReturnConnect?: () => void | Promise<void>
  onBusyChange?: (busy: boolean) => void
  toolVersion?: string | null
}) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const {
    state,
    bytes,
    transfer,
    timedOut,
    feedbackReport,
    release: resolvedRelease,
    start,
    cancel,
    pending,
    downloadButton,
    cancelButton,
  } = useInstallerTransfer(useInstallerSession().quick)
  const publishStatus = useContext(ScannerPreparationStatus)
  const [notice, setNotice] = useState<'' | 'connection'>('')
  const [mirrorSwitched, setMirrorSwitched] = useState(false)
  const downloadStartedAtRef = useRef<number | null>(null)
  const autoMirrorTriggeredRef = useRef(false)
  const [connecting, setConnecting] = useState(false)
  const mounted = useRef(false)
  const left = useRef(false)
  const attempted = useRef(false)
  const connectPending = useRef(false)
  const activeRelease = resolvedRelease ?? release
  const available = assetQuickReadDownloadAvailable(activeRelease)
  const upgradeNotice = connected
    ? assetQuickReadUpgradeNotice(toolVersion, activeRelease.bridgeVersion ?? activeRelease.version)
    : null
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  useEffect(() => {
    onBusyChange?.(pending)
    return () => onBusyChange?.(false)
  }, [pending, onBusyChange])
  const connect = useCallback(
    async (automatic: boolean) => {
      const callback = automatic ? onReturnConnect : onConnect
      if (blocked || connectPending.current || !callback) return
      connectPending.current = true
      attempted.current = true
      setConnecting(true)
      setNotice('')
      try {
        await callback()
      } catch {
        if (mounted.current) setNotice('connection')
      } finally {
        connectPending.current = false
        if (mounted.current) setConnecting(false)
      }
    },
    [blocked, onConnect, onReturnConnect],
  )
  useLayoutEffect(() => {
    if (state !== 'save_requested' || !onReturnConnect) return
    const depart = () => {
      left.current = true
    }
    const returned = () => {
      if (left.current && !attempted.current && !blocked) void connect(true)
    }
    const changed = () => {
      if (document.visibilityState === 'hidden') depart()
      else returned()
    }
    window.addEventListener('blur', depart)
    window.addEventListener('focus', returned)
    document.addEventListener('visibilitychange', changed)
    return () => {
      window.removeEventListener('blur', depart)
      window.removeEventListener('focus', returned)
      document.removeEventListener('visibilitychange', changed)
    }
  }, [state, onReturnConnect, blocked, connect])
  function download() {
    if (!available || blocked || pending || connectPending.current) return
    left.current = false
    attempted.current = false
    setNotice('')
    setMirrorSwitched(false)
    downloadStartedAtRef.current = Date.now()
    autoMirrorTriggeredRef.current = false
    return start(
      'asset_quick_read_installer',
      activeRelease,
      readAssetQuickReadInstallerRelease,
      (resolved, options) => downloadAssetQuickReadInstaller({ ...options, release: resolved }),
    )
  }
  const progress =
    state === 'saving'
      ? isEn
        ? 'Preparing the file'
        : '正在准备文件'
      : `${isEn ? 'Downloading' : '下载中'} ${Math.min(100, Math.floor((bytes / (activeRelease.size ?? 1)) * 100))}%`
  const outcomeText =
    notice === 'connection'
      ? isEn
        ? 'Quick Read could not connect. Try connecting again.'
        : '资产快读连接未完成，请重试连接。'
      : installerOutcomeMessage(state, timedOut, locale)
  const showOutcome = state === 'error' || state === 'cancelled' || Boolean(notice)
  const feedback = pending
    ? state === 'downloading' && transfer
      ? installerTransferStatus(transfer, locale)
      : progress
    : showOutcome
      ? outcomeText
      : connected
        ? (upgradeNotice && isEn
            ? 'A Quick Read update is available. Update the tool to continue.'
            : upgradeNotice) || ''
        : outcomeText
  const feedbackHref = feedbackReport
    ? `/installer-feedback${isEn ? '?lang=en' : ''}#${encodeURIComponent(JSON.stringify(feedbackReport))}`
    : null
  const directMirror = available
    ? selectVerifiedDirectMirror({
        size: activeRelease.size,
        sha256: activeRelease.sha256,
      })
    : null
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
          expectedSize: activeRelease.size ?? 0,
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
  }, [
    isEn,
    directMirror,
    pending,
    state,
    bytes,
    activeRelease.size,
    transfer,
    timedOut,
    cancel,
  ])

  const effectiveFeedback =
    mirrorSwitched && directMirror
      ? autoMirrorSwitchedMessage(directMirror.provider, locale)
      : feedback
  useEffect(() => {
    publishStatus?.({ text: effectiveFeedback, pending })
    return () => publishStatus?.({ text: '', pending: false })
  }, [publishStatus, effectiveFeedback, pending])
  if (connected && !upgradeNotice && !pending && !showOutcome && !feedbackReport && !mirrorSwitched)
    return null
  return (
    <div className="scanner-installer asset-quick-read-installer">
      <div className={`scanner-installer__control${pending ? ' is-pending' : ''}`}>
        <button
          ref={downloadButton}
          className="button button--quiet scanner-prepare__download asset-quick-read-installer__download"
          type="button"
          title={
            !available
              ? isEn
                ? 'The Quick Read installer is currently unavailable.'
                : '资产快读安装包尚未发布，当前不能下载。'
              : `${isEn ? 'Quick Read installer' : '资产快读安装包'} v${activeRelease.version}`
          }
          disabled={!available || blocked || pending || connecting}
          onClick={() => void download()}
        >
          <Download size={17} aria-hidden="true" />
          {pending
            ? progress
            : state === 'save_requested'
              ? isEn
                ? 'Redownload'
                : '重新下载'
              : upgradeNotice
                ? isEn
                  ? 'Update Tool'
                  : '更新资产快读'
                : isEn
                  ? 'Download Tool'
                  : '下载资产快读'}
          {!pending && available && (
            <small className="asset-quick-read-installer__version" aria-hidden="true">
              v{activeRelease.version}
            </small>
          )}
        </button>
        {pending && (
          <>
            <progress
              className="scanner-installer__progress"
              aria-label={isEn ? 'Quick Read download progress' : '资产快读下载进度'}
              aria-valuetext={`${progress} · ${feedback}`}
              value={bytes}
              max={activeRelease.size ?? 1}
            />
            <button
              ref={cancelButton}
              className="scanner-installer__cancel"
              type="button"
              aria-label={isEn ? 'Cancel Quick Read download' : '取消资产快读下载'}
              onClick={cancel}
            >
              <X size={16} aria-hidden="true" />
            </button>
          </>
        )}
      </div>
      {(effectiveFeedback || showDirectMirror) && !publishStatus && (
        <div className="asset-quick-read-installer__feedback" role="status">
          {effectiveFeedback}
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
              {isEn ? 'Report download issue' : '报告下载问题'}
            </a>
          ) : null}
        </div>
      )}
      {(feedbackHref || showDirectMirror) && publishStatus ? (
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
              {isEn ? 'Report download issue' : '报告下载问题'}
            </a>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
