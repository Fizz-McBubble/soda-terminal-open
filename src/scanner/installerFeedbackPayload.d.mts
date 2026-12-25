export interface InstallerAttempt {
  item: number
  source: 'github_raw' | 'github_contents' | 'verified_local' | 'github_archive'
  code: string
  elapsedMs: number
}

export interface InstallerFeedbackReport {
  schema: 1
  tool: 'asset_quick_read_installer' | 'screen_scanner_installer'
  reportId: string
  installerVersion: string
  stage: string
  code: string
  durationMs: number
  attempts: InstallerAttempt[]
  failure?: { operation: string; kind: string; nativeErrorCode?: number }
  download?: {
    phase: string
    bytesReceived: number
    attemptCount: number
    waitReason: string
    httpStatus?: number
    expectedRelease: { size: number; sha256: string }
  }
}

export function sanitizeInstallerFeedbackPayload(
  payload: unknown,
): { status: 400 | 413 } | { ok: true; record: InstallerFeedbackReport }
