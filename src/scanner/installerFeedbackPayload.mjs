import baseContract from './scanFeedback.contract.json' with { type: 'json' }

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const REQUIRED_INSTALLER_KEYS = [
  'schema',
  'tool',
  'reportId',
  'installerVersion',
  'stage',
  'code',
  'durationMs',
  'attempts',
]

export function sanitizeInstallerFeedbackPayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { status: 400 }
  }

  const installerRules =
    payload.tool === 'screen_scanner_installer'
      ? baseContract.screenScannerInstaller
      : baseContract.assetQuickReadInstaller
  if (
    REQUIRED_INSTALLER_KEYS.some((key) => !Object.hasOwn(payload, key)) ||
    Object.keys(payload).some(
      (key) => !REQUIRED_INSTALLER_KEYS.includes(key) && key !== 'failure' && key !== 'download',
    )
  ) {
    return { status: 400 }
  }

  const downloadRules = baseContract.installerDownload

  if (
    payload.schema !== 1 ||
    !['asset_quick_read_installer', 'screen_scanner_installer'].includes(payload.tool)
  ) {
    return { status: 400 }
  }

  if (typeof payload.reportId !== 'string' || !UUID_PATTERN.test(payload.reportId)) {
    return { status: 400 }
  }

  // Browser download identity follows the manifest, independently of native installer releases.
  const versionRx = new RegExp(
    payload.tool === 'asset_quick_read_installer' && Object.hasOwn(payload, 'download')
      ? downloadRules.versionPattern
      : installerRules.versionPattern,
    'u',
  )
  if (typeof payload.installerVersion !== 'string' || !versionRx.test(payload.installerVersion)) {
    return { status: 400 }
  }

  if (typeof payload.stage !== 'string' || !installerRules.stages.includes(payload.stage)) {
    return { status: 400 }
  }

  if (typeof payload.code !== 'string' || !installerRules.codes.includes(payload.code)) {
    return { status: 400 }
  }

  if (
    typeof payload.durationMs !== 'number' ||
    !Number.isInteger(payload.durationMs) ||
    payload.durationMs < 0 ||
    payload.durationMs > installerRules.durationMaxMs
  ) {
    return { status: 400 }
  }

  if (!Array.isArray(payload.attempts) || payload.attempts.length > installerRules.maxAttempts) {
    return { status: 400 }
  }

  const sanitizedAttempts = []
  const attemptKeys = ['item', 'source', 'code', 'elapsedMs']
  for (const attempt of payload.attempts) {
    if (!attempt || typeof attempt !== 'object' || Array.isArray(attempt)) {
      return { status: 400 }
    }
    const aKeys = Object.keys(attempt)
    if (aKeys.length !== attemptKeys.length || aKeys.some((k) => !attemptKeys.includes(k))) {
      return { status: 400 }
    }
    for (const k of attemptKeys) {
      if (!Object.hasOwn(attempt, k)) {
        return { status: 400 }
      }
    }
    if (
      typeof attempt.item !== 'number' ||
      !Number.isInteger(attempt.item) ||
      attempt.item < 0 ||
      attempt.item > installerRules.maxItemIndex
    ) {
      return { status: 400 }
    }
    if (
      typeof attempt.source !== 'string' ||
      !installerRules.attemptSources.includes(attempt.source)
    ) {
      return { status: 400 }
    }
    if (typeof attempt.code !== 'string' || !installerRules.attemptCodes.includes(attempt.code)) {
      return { status: 400 }
    }
    if (
      typeof attempt.elapsedMs !== 'number' ||
      !Number.isInteger(attempt.elapsedMs) ||
      attempt.elapsedMs < 0 ||
      attempt.elapsedMs > installerRules.durationMaxMs
    ) {
      return { status: 400 }
    }
    sanitizedAttempts.push({
      item: attempt.item,
      source: attempt.source,
      code: attempt.code,
      elapsedMs: attempt.elapsedMs,
    })
  }

  if (payload.code.startsWith('installer_download_') && !Object.hasOwn(payload, 'download'))
    return { status: 400 }
  let failure
  if (Object.hasOwn(payload, 'failure')) {
    const value = payload.failure
    if (
      payload.tool !== 'asset_quick_read_installer' ||
      !value ||
      typeof value !== 'object' ||
      Array.isArray(value) ||
      Object.keys(value).some((key) => !['operation', 'kind', 'nativeErrorCode'].includes(key)) ||
      !Object.hasOwn(value, 'operation') ||
      !Object.hasOwn(value, 'kind') ||
      !installerRules.failureOperations.includes(value.operation) ||
      !installerRules.failureKinds.includes(value.kind) ||
      (Object.hasOwn(value, 'nativeErrorCode') &&
        (!Number.isInteger(value.nativeErrorCode) ||
          value.nativeErrorCode < 0 ||
          value.nativeErrorCode > 65535))
    )
      return { status: 400 }
    failure = {
      operation: value.operation,
      kind: value.kind,
      ...(Object.hasOwn(value, 'nativeErrorCode')
        ? { nativeErrorCode: value.nativeErrorCode }
        : {}),
    }
  }

  let download
  if (Object.hasOwn(payload, 'download')) {
    const value = payload.download
    const downloadKeys = ['phase', 'bytesReceived', 'attemptCount', 'waitReason', 'expectedRelease']
    if (
      payload.stage !== 'prepare' ||
      !payload.code.startsWith('installer_download_') ||
      payload.attempts.length !== 0 ||
      Object.hasOwn(payload, 'failure') ||
      !value ||
      typeof value !== 'object' ||
      Array.isArray(value) ||
      Object.keys(value).some((key) => !downloadKeys.includes(key) && key !== 'httpStatus') ||
      downloadKeys.some((key) => !Object.hasOwn(value, key)) ||
      !downloadRules.phases.includes(value.phase) ||
      !downloadRules.waitReasons.includes(value.waitReason) ||
      !Number.isInteger(value.bytesReceived) ||
      value.bytesReceived < 0 ||
      value.bytesReceived > downloadRules.maxBytes ||
      !Number.isInteger(value.attemptCount) ||
      value.attemptCount < 0 ||
      value.attemptCount > downloadRules.maxAttempts ||
      (Object.hasOwn(value, 'httpStatus') &&
        !downloadRules.httpStatuses.includes(value.httpStatus)) ||
      !value.expectedRelease ||
      typeof value.expectedRelease !== 'object' ||
      Array.isArray(value.expectedRelease) ||
      Object.keys(value.expectedRelease).length !== 2 ||
      !Object.hasOwn(value.expectedRelease, 'size') ||
      !Object.hasOwn(value.expectedRelease, 'sha256') ||
      !Number.isInteger(value.expectedRelease.size) ||
      value.expectedRelease.size < 2 ||
      value.expectedRelease.size > downloadRules.maxBytes ||
      typeof value.expectedRelease.sha256 !== 'string' ||
      !/^[a-f0-9]{64}$/u.test(value.expectedRelease.sha256)
    )
      return { status: 400 }
    download = {
      phase: value.phase,
      bytesReceived: value.bytesReceived,
      attemptCount: value.attemptCount,
      waitReason: value.waitReason,
      ...(Object.hasOwn(value, 'httpStatus') ? { httpStatus: value.httpStatus } : {}),
      expectedRelease: {
        size: value.expectedRelease.size,
        sha256: value.expectedRelease.sha256,
      },
    }
  }

  const record = {
    schema: 1,
    tool: payload.tool,
    reportId: payload.reportId,
    installerVersion: payload.installerVersion,
    stage: payload.stage,
    code: payload.code,
    durationMs: payload.durationMs,
    attempts: sanitizedAttempts,
    ...(failure ? { failure } : {}),
    ...(download ? { download } : {}),
  }

  const serialized = JSON.stringify(record)
  const bytes = new TextEncoder().encode(serialized)
  if (bytes.length > baseContract.maxBytes) {
    return { status: 413 }
  }

  return { ok: true, record }
}
