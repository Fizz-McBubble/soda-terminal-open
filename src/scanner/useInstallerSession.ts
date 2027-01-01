import { createContext, useContext, useEffect, useState, useSyncExternalStore } from 'react'
import type { AssetQuickReadRelease } from '../assetQuickRead/distribution'
import type { InstallerRelease } from './installerRelease'
import type {
  InstallerTransferProgress,
  createInstallerDownloadFeedbackReport,
} from './installerDownload'

type Snapshot<R> = {
  state:
    | 'idle'
    | 'downloading'
    | 'saving'
    | 'mirror_requested'
    | 'save_requested'
    | 'error'
    | 'cancelled'
  bytes: number
  transfer: InstallerTransferProgress | null
  timedOut: boolean
  release: R | null
  feedbackReport: ReturnType<typeof createInstallerDownloadFeedbackReport> | null
}

export type InstallerSession<R> = ReturnType<typeof session<R>>

function session<R>() {
  let snapshot: Snapshot<R> = {
    state: 'idle',
    bytes: 0,
    transfer: null,
    timedOut: false,
    release: null,
    feedbackReport: null,
  }
  const listeners = new Set<() => void>()
  let request: AbortController | null = null
  return {
    start() {
      if (request) return null
      request = new AbortController()
      return request
    },
    owns(controller: AbortController) {
      return request === controller
    },
    finish(controller: AbortController) {
      if (request === controller) request = null
    },
    cancel() {
      request?.abort()
    },
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    getSnapshot: () => snapshot,
    update(patch: Partial<Snapshot<R>>) {
      snapshot = { ...snapshot, ...patch }
      listeners.forEach((notify) => notify())
    },
    dispose() {
      const controller = request
      request = null
      controller?.abort()
    },
  }
}

export function createSessions() {
  return {
    scanner: session<InstallerRelease>(),
    quick: session<AssetQuickReadRelease>(),
  }
}
export const Sessions = createContext<ReturnType<typeof createSessions> | null>(null)

export function useInstallerSession() {
  const owner = useContext(Sessions)
  const [sessions] = useState(() => owner ?? createSessions())
  useEffect(
    () => () => {
      if (!owner) {
        sessions.scanner.dispose()
        sessions.quick.dispose()
      }
    },
    [owner, sessions],
  )
  return sessions
}

export function useTransferSnapshot<R>(store: InstallerSession<R>) {
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)
}
