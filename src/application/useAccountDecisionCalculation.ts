import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { isStaleChunkError } from '../utils/staleChunkRecovery'
import { getAppLocale } from '../i18n/locale'
import type { AccountDecisionRun, CalculationQueryClient } from './calculationQueryContract'
import {
  createAccountDecisionRun,
  loadWorldInput,
  readableCalculationError,
  type AccountDecisionWorldContextValue,
  type AccountDecisionWorldInput,
  type RuntimeSelectionObservation,
  type RuntimeSelectionReader,
} from './accountDecisionWorldModel'

type PendingCalculation = {
  runId: string
  generation: number
  initial: boolean
  result?: Promise<AccountDecisionRun | null>
  fingerprint: string | null
  startedAt: number
  cancelWait?: () => void
}

type AnalysisError = {
  kind: 'calculation_failed' | 'resources_unavailable'
  message: string
}

// Only a visible request may resume. Do not hold a worker, poll the server or
// reconnect in the background when the player has left the analysis.
function waitForNetwork(task: PendingCalculation) {
  return new Promise<boolean>((resolve) => {
    function finish(connected: boolean) {
      window.removeEventListener('online', resume)
      document.removeEventListener('visibilitychange', resume)
      task.cancelWait = undefined
      resolve(connected)
    }
    function resume() {
      if (navigator.onLine && document.visibilityState === 'visible') finish(true)
    }
    task.cancelWait = () => finish(false)
    window.addEventListener('online', resume)
    document.addEventListener('visibilitychange', resume)
    resume()
  })
}

/** The account owns the request; changing the visible route does not discard it. */
export function useAccountDecisionCalculation({
  accountId,
  liveInput,
  client,
  runtimeObservation,
  runtimeSelectionReader,
  autoCalculate,
  networkWaitRoute,
  reviewRuntime,
}: {
  accountId: string | null
  liveInput: AccountDecisionWorldInput | null | undefined
  client: CalculationQueryClient
  runtimeObservation: RuntimeSelectionObservation | undefined
  runtimeSelectionReader: RuntimeSelectionReader
  autoCalculate: boolean
  networkWaitRoute?: string
  reviewRuntime: () => void
}) {
  const [run, setRun] = useState<AccountDecisionRun | null>(null)
  const runRef = useRef<AccountDecisionRun | null>(null)
  const [error, setError] = useState<AnalysisError | null>(null)
  const [calculation, setCalculation] =
    useState<AccountDecisionWorldContextValue['calculation']>(null)
  const [cancelled, setCancelled] = useState(false)
  const [previousClient, setPreviousClient] = useState(client)
  if (previousClient !== client) {
    setPreviousClient(client)
    setRun(null)
    setError(null)
    setCalculation(null)
    setCancelled(false)
  }
  const cancelledRef = useRef(false)
  const active = useRef(true)
  const generation = useRef(0)
  const pending = useRef<PendingCalculation | null>(null)
  const currentPage = useRef(networkWaitRoute)
  useLayoutEffect(() => {
    currentPage.current = networkWaitRoute
    pending.current?.cancelWait?.()
  }, [networkWaitRoute])

  const isCurrent = useCallback(
    (task: PendingCalculation) => active.current && generation.current === task.generation,
    [],
  )
  const discardPending = useCallback(() => {
    generation.current += 1
    const task = pending.current
    pending.current = null
    task?.cancelWait?.()
    if (task) client.releaseAccountDecisionRun?.(task.runId)
  }, [client])

  useLayoutEffect(() => {
    active.current = true
    runRef.current = null
    cancelledRef.current = false
    return () => {
      active.current = false
      discardPending()
      if (runRef.current) client.releaseAccountDecisionRun?.(runRef.current.runId)
      runRef.current = null
    }
  }, [accountId, client, discardPending])

  const begin = useCallback(
    (capturedInput?: AccountDecisionWorldInput) => {
      discardPending()
      const page = currentPage.current
      const task: PendingCalculation = {
        runId: crypto.randomUUID(),
        generation: generation.current,
        initial: capturedInput !== undefined,
        fingerprint: capturedInput ? client.fingerprintAccountDecisionInput(capturedInput) : null,
        startedAt: Date.now(),
      }
      pending.current = task
      cancelledRef.current = false
      // Defer subscription updates, while reserving the request synchronously to prevent duplicates.
      task.result = Promise.resolve().then(async () => {
        if (!isCurrent(task)) return null
        setCancelled(false)
        setError(null)
        setCalculation({
          phase: capturedInput ? 'preparing_rules' : 'reading_account',
          startedAt: task.startedAt,
        })
        let next: AccountDecisionRun | null = null
        try {
          // A save may have committed before liveQuery updates; explicit refresh reads the source.
          const input = capturedInput ?? (await loadWorldInput())
          if (!isCurrent(task) || input?.warehouse.accountId !== accountId || !input) return null
          // An initial capture was already fingerprinted synchronously when the
          // request was reserved. A manually refreshed input is read only here.
          task.fingerprint ??= client.fingerprintAccountDecisionInput(input)
          setCalculation({ phase: 'preparing_rules', startedAt: task.startedAt })
          const runtime = await runtimeSelectionReader()
          if (!isCurrent(task)) return null
          if (runtime.status === 'unbound') throw new Error(runtime.message)
          setCalculation({ phase: 'analyzing', startedAt: task.startedAt })
          try {
            next = await createAccountDecisionRun(input, { client, runId: task.runId })
          } catch (cause) {
            if (!isCurrent(task)) return null
            if (!isStaleChunkError(cause) || navigator.onLine !== false || !page) throw cause
            if (page !== currentPage.current) return null
            setCalculation({ phase: 'waiting_for_network', startedAt: null })
            if (!(await waitForNetwork(task)) || !isCurrent(task) || page !== currentPage.current)
              return null

            // A long offline wait may span inventory edits, an account switch or a
            // runtime upgrade. Check before fetching, as well as before publishing.
            const [latest, selection] = await Promise.all([
              loadWorldInput(),
              runtimeSelectionReader(),
            ])
            if (!isCurrent(task) || page !== currentPage.current) return null
            if (
              !latest ||
              latest.warehouse.accountId !== accountId ||
              client.fingerprintAccountDecisionInput(latest) !== task.fingerprint
            )
              throw new Error('账户资料已变化，请重新分析。', { cause })
            if (selection.status === 'unbound') throw new Error(selection.message, { cause })
            if (
              selection.packageId !== runtime.packageId ||
              selection.packageVersion !== runtime.packageVersion ||
              selection.gameVersion !== runtime.gameVersion
            )
              throw new Error('游戏资料已变化，请重新分析。', { cause })
            setCalculation({ phase: 'analyzing', startedAt: Date.now() })
            next = await createAccountDecisionRun(latest, { client, runId: task.runId })
          }
          // Do not scan a large warehouse for a result that has already been cancelled.
          if (!isCurrent(task)) {
            client.releaseAccountDecisionRun?.(next.runId)
            return null
          }
          const latestInput = await loadWorldInput()
          if (
            !isCurrent(task) ||
            latestInput?.warehouse.accountId !== accountId ||
            client.fingerprintAccountDecisionInput(latestInput) !== task.fingerprint
          ) {
            client.releaseAccountDecisionRun?.(next.runId)
            return null
          }
          if (runRef.current && runRef.current.runId !== next.runId)
            client.releaseAccountDecisionRun?.(runRef.current.runId)
          runRef.current = next
          setRun(next)
          return next
        } catch (cause) {
          if (next && runRef.current?.runId !== next.runId)
            client.releaseAccountDecisionRun?.(next.runId)
          if (isCurrent(task)) {
            setError(
              isStaleChunkError(cause)
                ? {
                    kind: 'resources_unavailable',
                    message:
                      getAppLocale() === 'en'
                        ? 'Analysis data could not be downloaded. Check your connection and try again.'
                        : '分析资料未能下载，请检查网络后重试。',
                  }
                : { kind: 'calculation_failed', message: readableCalculationError(cause) },
            )
          }
          return null
        } finally {
          if (isCurrent(task)) {
            pending.current = null
            setCalculation(null)
            reviewRuntime()
          }
        }
      })
      return task.result
    },
    [accountId, client, discardPending, isCurrent, runtimeSelectionReader, reviewRuntime],
  )

  useEffect(() => {
    if (liveInput === undefined || runtimeObservation === undefined) return
    if (!liveInput) {
      // Explicit retry validates the runtime again; a cached failed observation must not cancel it.
      if (!liveInput || pending.current?.initial !== false) discardPending()
      if (runRef.current) client.releaseAccountDecisionRun?.(runRef.current.runId)
      runRef.current = null
      queueMicrotask(() => {
        if (!active.current) return
        setRun(null)
        if (!pending.current) setCalculation(null)
      })
      return
    }
    if (
      runtimeObservation.status === 'error' ||
      runtimeObservation.selection.status === 'unbound'
    ) {
      // Failed rule reads do not invalidate the last captured result for this account.
      // A retry still validates the runtime before creating any replacement result.
      if (pending.current?.initial !== false) discardPending()
      if (!pending.current)
        queueMicrotask(() => {
          if (active.current) setCalculation(null)
        })
      return
    }
    const task = pending.current
    if (task) {
      // Account edits supersede an initial capture. Merely leaving the route keeps it alive.
      if (!task.initial || task.fingerprint === client.fingerprintAccountDecisionInput(liveInput))
        return
      discardPending()
    }
    if (runRef.current || !autoCalculate || error || cancelledRef.current) return
    void begin(liveInput)
  }, [autoCalculate, begin, client, discardPending, error, liveInput, runtimeObservation])

  const refresh = useCallback(
    (options?: { reuseInitial?: boolean }) => {
      // Joining still goes through the final live-input and generation checks in begin().
      const task = pending.current
      if (
        options?.reuseInitial &&
        task?.initial &&
        task.result &&
        isCurrent(task) &&
        liveInput?.warehouse.accountId === accountId &&
        liveInput &&
        task.fingerprint === client.fingerprintAccountDecisionInput(liveInput)
      )
        return task.result
      // First entry from the team picker already has an observed warehouse. Use
      // it once, then check a fresh read before publishing as for auto-start.
      // Rematches, edits, retries and explicit refreshes still read at both ends.
      if (
        options?.reuseInitial &&
        !task &&
        !runRef.current &&
        !cancelledRef.current &&
        !error &&
        liveInput &&
        liveInput.warehouse.accountId === accountId
      )
        return begin(liveInput)
      return begin()
    },
    [accountId, begin, client, error, isCurrent, liveInput],
  )
  const cancelCalculation = useCallback(() => {
    if (!pending.current) return
    discardPending()
    cancelledRef.current = true
    setCancelled(true)
    setCalculation(null)
    setError(null)
  }, [discardPending])

  return { run, error, calculation, cancelled, refresh, cancelCalculation }
}
