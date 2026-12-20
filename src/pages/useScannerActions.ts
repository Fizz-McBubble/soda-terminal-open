import { useRef, useState } from 'react'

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
  async function runScannerAction(
    action: () => void | Promise<void>,
    issueCode = 'scanner_failure',
  ) {
    stageFocusRequestedRef.current = true
    setActionFeedback(null)
    setActionIssueCode(null)
    try {
      await action()
    } catch (error) {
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
      await runScannerAction(async () => {
        try {
          await action()
          finishUsage('success')
        } catch (error) {
          finishUsage('failure')
          throw error
        }
      }, 'helper_unavailable')
    } finally {
      actionPendingRef.current = false
      setActionPending(false)
    }
  }
  return {
    actionFeedback,
    actionIssueCode,
    actionPending,
    runScannerAction,
    connectScanner,
    stageFocusRequestedRef,
  }
}
