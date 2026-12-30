import { useEffect, useRef, useState } from 'react'
import {
  beginFeedbackAttempt,
  holdScanDelivery,
  queueFailureFeedback,
  type FeedbackAttempt,
} from '../scanner/automaticFeedback'
import { isReportId, type ScanDiagnosticReport } from '../scanner/diagnostics'
import type { ScannerAssistantSnapshot } from '../scanner/runtime'

import {
  scannerActionIssueCode,
  scannerActionErrorMessage,
} from './scannerAssistantStatePresentation'

import { beginUsageOperation } from '../usageStatistics/client'

import { useI18n } from '../i18n'
export function useScannerActions(locale: ReturnType<typeof useI18n>['locale']) {
  const [actionFeedback, setActionFeedback] = useState<string | null>(null)
  const [actionIssueCode, setActionIssueCode] = useState<string | null>(null)
  const [actionPending, setActionPending] = useState(false)
  const actionPendingRef = useRef(false)
  const stageFocusRequestedRef = useRef(false)
  const activeScanRef = useRef<FeedbackAttempt | null>(null)
  const [failedCommand, setFailedCommand] = useState<FeedbackAttempt | null>(null)
  async function runScannerAction(
    action: () => void | Promise<void>,
    issueCode = 'scanner_failure',
    attempt: FeedbackAttempt | null = null,
  ) {
    activeScanRef.current = issueCode === 'scanner_failure' ? attempt : null
    setFailedCommand(null)
    stageFocusRequestedRef.current = true
    setActionFeedback(null)
    setActionIssueCode(null)
    try {
      await action()
    } catch (error) {
      activeScanRef.current = null
      if (!(error instanceof Error && error.name === 'AbortError')) setFailedCommand(attempt)
      setActionIssueCode(scannerActionIssueCode(error, issueCode))
      setActionFeedback(scannerActionErrorMessage(error, locale))
    }
  }

  async function connectScanner(action: () => void | Promise<void>) {
    if (actionPendingRef.current) return
    actionPendingRef.current = true
    setActionPending(true)
    const finishUsage = beginUsageOperation('scanner_connection')
    try {
      await runScannerAction(
        async () => {
          try {
            await action()
            finishUsage('success')
          } catch (error) {
            finishUsage('failure')
            throw error
          }
        },
        'helper_unavailable',
        beginFeedbackAttempt(),
      )
    } finally {
      actionPendingRef.current = false
      setActionPending(false)
    }
  }
  return {
    activeScanRef,
    failedCommand,
    actionFeedback,
    actionIssueCode,
    actionPending,
    runScannerAction,
    connectScanner,
    stageFocusRequestedRef,
  }
}

// A reconnected Helper may replay an old terminal snapshot. Only follow an observed
// live scan after a new start command, or the explicit command's own rejection.
export function useScannerFailureDelivery(
  activeScanRef: { current: FeedbackAttempt | null },
  failedCommand: FeedbackAttempt | null,
  snapshot: ScannerAssistantSnapshot,
  report: ScanDiagnosticReport | null,
  account: string,
  blocked: boolean,
) {
  const observed = useRef<{
    attempt: FeedbackAttempt
    reportId?: string
    connectionId?: string
    until?: number
  } | null>(null)
  const state = snapshot.state
  const hasDiagnostics = Boolean(snapshot.diagnostics)
  const reportId = snapshot.diagnostics?.reportId
  const liveId = isReportId(reportId) ? reportId : undefined
  useEffect(() => {
    observed.current = null
    activeScanRef.current = null
  }, [account, activeScanRef])
  useEffect(() => {
    if (blocked) {
      observed.current = activeScanRef.current = null
      return
    }
    if (failedCommand && report) {
      // Never attach a previous native scan to a failed attempt to start a new one.
      if (!hasDiagnostics || report.stage === 'connection')
        queueFailureFeedback(failedCommand, report)
      return
    }
    const attempt = activeScanRef.current
    if (state === 'scanning' || state === 'checking' || state === 'awaiting_elevation') {
      const prior = observed.current?.attempt === attempt ? observed.current : null
      if (
        prior &&
        ((prior.reportId && liveId && prior.reportId !== liveId) ||
          (prior.connectionId && (!prior.reportId || !liveId)))
      ) {
        observed.current = activeScanRef.current = null
        return
      }
      observed.current = attempt ? { attempt, reportId: liveId ?? prior?.reportId } : null
    } else if (state === 'connection_failed' && report) {
      const current = observed.current
      if (!attempt || current?.attempt !== attempt) return
      // The events connection has its own ID. Its failure is provisional. Only a
      // known live scan may replace it with native details after a reconnect.
      const connection =
        report.stage === 'connection' && report.evidence.diagnosticSource === 'browser_connection'
      const wrongAttempt = connection
        ? current.connectionId && current.connectionId !== report.reportId
        : (current.reportId || current.connectionId) && current.reportId !== report.reportId
      if (wrongAttempt || report.outcome !== 'failed') {
        observed.current = activeScanRef.current = null
        return
      }
      const deliver = () => {
        if (attempt !== activeScanRef.current) return
        observed.current = activeScanRef.current = null
        queueFailureFeedback(attempt, report)
      }
      // Allow two 250 ms Helper reconnect intervals, without delaying the UI
      // or extending the deadline when the same failure is observed again.
      if (hasDiagnostics && report.evidence.diagnosticSource !== 'terminal_details') {
        const release = holdScanDelivery(attempt, report)
        if (!release) {
          observed.current = activeScanRef.current = null
          return
        }
        if (connection) current.connectionId = report.reportId
        else current.reportId = report.reportId
        current.until ??= performance.now() + 500
        const timer = window.setTimeout(
          () => {
            release()
            deliver()
          },
          Math.max(0, current.until - performance.now()),
        )
        return () => {
          window.clearTimeout(timer)
          release()
        }
      }
      deliver()
    } else if (state === 'ready' || state === 'completed' || state === 'paused') {
      observed.current = activeScanRef.current = null
    }
  }, [activeScanRef, failedCommand, state, hasDiagnostics, liveId, report, blocked, account])
}
