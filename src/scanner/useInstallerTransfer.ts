import { useEffect, useRef } from 'react'
import { useTransferSnapshot, type InstallerSession } from './useInstallerSession'
import {
  createInstallerDownloadFeedbackReport,
  installerDownloadFailureDetails,
  type downloadScannerInstaller,
} from './installerDownload'

type Identity = { version: string; size: number | null; sha256: string | null }
type Options = Pick<
  Parameters<typeof downloadScannerInstaller>[0],
  'signal' | 'onProgress' | 'onTransfer' | 'onSaving'
>

export function useInstallerTransfer<R extends Identity>(session: InstallerSession<R>) {
  const snapshot = useTransferSnapshot(session)
  const pending = snapshot.state === 'downloading' || snapshot.state === 'saving'
  const downloadButton = useRef<HTMLButtonElement>(null)
  const cancelButton = useRef<HTMLButtonElement>(null)
  const restoreFocus = useRef(false)
  const { update } = session

  useEffect(
    () =>
      session.subscribe(() => {
        const { state } = session.getSnapshot()
        if (
          state !== 'downloading' &&
          state !== 'saving' &&
          cancelButton.current === document.activeElement
        )
          restoreFocus.current = true
      }),
    [session],
  )
  useEffect(() => {
    if (!pending && restoreFocus.current) {
      restoreFocus.current = false
      downloadButton.current?.focus({ preventScroll: true })
    }
  }, [pending])
  function cancel() {
    restoreFocus.current = document.activeElement === cancelButton.current
    session.cancel()
  }

  async function start(
    tool: 'screen_scanner_installer' | 'asset_quick_read_installer',
    fallback: Identity,
    read: (signal: AbortSignal) => Promise<R>,
    download: (release: R, options: Options) => ReturnType<typeof downloadScannerInstaller>,
  ) {
    const controller = session.start()
    if (!controller) return
    const { signal } = controller
    const current = () => session.owns(controller)
    const startedAt = performance.now()
    const options: Options = {
      signal,
      onProgress: (bytes) => {
        if (current()) update({ bytes })
      },
      onTransfer: (transfer) => {
        if (current()) update({ transfer })
      },
      onSaving: () => {
        if (current()) update({ state: 'saving' })
      },
    }
    const readRelease = async () => {
      const deadline = setTimeout(
        () => controller.abort(new DOMException('download_timeout', 'TimeoutError')),
        60_000,
      )
      try {
        const release = await read(signal)
        signal.throwIfAborted()
        return release
      } finally {
        clearTimeout(deadline)
      }
    }
    update({
      state: 'downloading',
      bytes: 0,
      transfer: null,
      timedOut: false,
      feedbackReport: null,
    })
    let expected: Identity = fallback
    try {
      let release = await readRelease()
      for (let recovery = 0; ; recovery++) {
        if (!current()) return
        expected = release
        update({ release, bytes: 0, transfer: null })
        try {
          const result = await download(release, options)
          if (current()) update({ state: result })
          break
        } catch (error) {
          if (
            recovery > 0 ||
            signal.aborted ||
            installerDownloadFailureDetails(error)?.code !== 'installer_download_release_changed'
          )
            throw error
          const next = await readRelease()
          if (
            next.version === release.version &&
            next.size === release.size &&
            next.sha256 === release.sha256
          )
            throw error
          release = next
        }
      }
    } catch (error) {
      if (!current()) return
      const timedOut =
        installerDownloadFailureDetails(error)?.code === 'installer_download_timeout' ||
        (error instanceof DOMException && error.name === 'TimeoutError') ||
        signal.reason?.name === 'TimeoutError'
      const cancelled =
        !timedOut &&
        (signal.aborted || (error instanceof DOMException && error.name === 'AbortError'))
      update({
        state: cancelled ? 'cancelled' : 'error',
        timedOut,
        feedbackReport: cancelled
          ? null
          : createInstallerDownloadFeedbackReport({
              tool,
              installerVersion: expected.version,
              expectedSize: expected.size ?? 0,
              expectedSha256: expected.sha256 ?? '',
              durationMs: performance.now() - startedAt,
              error,
            }),
      })
    } finally {
      session.finish(controller)
    }
  }
  return { ...snapshot, pending, downloadButton, cancelButton, cancel, start }
}
