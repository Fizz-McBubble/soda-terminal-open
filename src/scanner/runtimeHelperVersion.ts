import { useMemo } from 'react'
import { awaitingLoopbackPermission } from './loopbackAccess'
import { withScannerRequestDeadline } from './requestDeadline'
import { initialDistributionSnapshot, scannerDistributionManifest } from './distribution'
import type { ScannerAssistantSnapshot } from './runtimeSnapshotTypes'
import {
  compareToolVersion,
  isInstallerOnlyUpgrade,
  scannerToolUpgradeNotice,
  scannerToolReleaseVersions,
  type ScannerToolVersions,
} from './toolUpgradeNotice'

function compatibilityError(message: string) {
  const error = new Error(message)
  error.name = 'ScannerHelperCompatibilityError'
  return error
}

function isCompatibleScannerHelper(version: string) {
  // Keep the established 2.3 recovery family; explicitly admit the reviewed
  // decimal-carry successors without admitting unreviewed 2.4.x/2.5.x helpers.
  return (
    version === '2.4.0' ||
    version === '2.4.1' ||
    version === '2.4.2' ||
    version === '2.4.3' ||
    version === '2.4.4' ||
    version === '2.4.5' ||
    version === '2.4.6' ||
    version === '2.4.7' ||
    version === '2.4.8' ||
    version === '2.4.9' ||
    version === '2.5.0' ||
    version === '2.5.1' ||
    version === '2.5.2' ||
    version === '2.5.3' ||
    version === '2.5.4' ||
    version === '2.5.5' ||
    version === '2.5.6' ||
    /^2\.3\.[1-9]\d*$/u.test(version)
  )
}

/** Previous direct-fork helpers remain reachable for updates and result recovery. */
export function verifyScannerHelperIdentity(value: unknown): string {
  const identity = value as Record<string, unknown> | null
  if (
    !identity ||
    identity.service !== 'soda-terminal-scanner-helper' ||
    typeof identity.version !== 'string' ||
    (identity.version !== scannerDistributionManifest.helper.version &&
      !isCompatibleScannerHelper(identity.version)) ||
    identity.protocolVersion !== 5 ||
    identity.transport !== 'direct-fork-http' ||
    identity.accountWriteEnabled !== false ||
    identity.importAccess !== false
  )
    throw compatibilityError(
      '画面扫描未就绪：扫描助手版本或连接协议不兼容，请更新扫描助手后重新连接。',
    )
  return identity.version
}

// Scanning and marking must verify the same native endpoint before pairing.
export async function readScannerHelperIdentity(
  baseUrl: string,
  fetchImpl: typeof fetch,
  signal?: AbortSignal,
) {
  signal?.throwIfAborted()
  const response = await fetchImpl(`${baseUrl}/`, signal ? { signal } : undefined)
  const identity = response.ok ? await response.json() : null
  signal?.throwIfAborted()
  return { version: verifyScannerHelperIdentity(identity), identity }
}

export async function probeScannerHelper(
  baseUrl: string,
  fetchImpl: typeof fetch,
  signal: AbortSignal | undefined,
  opening: boolean,
) {
  // Bound only the read-only identity probe while the helper is starting.
  // A stalled GET must not consume the entire connection window. Leave a
  // browser permission prompt and all authenticated operations alone.
  const read = (s?: AbortSignal) => readScannerHelperIdentity(baseUrl, fetchImpl, s)
  const { version, identity } =
    opening && !awaitingLoopbackPermission()
      ? await withScannerRequestDeadline(read, signal, 5000, () => new Error('identity_stalled'))
      : await read(signal)
  signal?.throwIfAborted()
  const installer =
    typeof identity.installerVersion === 'string' &&
    /^\d{1,3}\.\d{1,3}\.\d{1,3}$/u.test(identity.installerVersion)
      ? identity.installerVersion
      : null
  const capabilities = Array.isArray(identity.capabilities)
    ? identity.capabilities.filter((entry: unknown): entry is string => typeof entry === 'string')
    : []
  return { version, installer, capabilities }
}

export function requireCurrentScannerHelper(version: string | null) {
  const comparison = compareToolVersion(version, scannerDistributionManifest.helper.version)
  if (!version || !isCompatibleScannerHelper(version) || comparison === null || comparison < 0)
    throw compatibilityError('请更新画面扫描后再扫描。')
}

export function presentScannerHelperUpdate(
  snapshot: ScannerAssistantSnapshot,
): ScannerAssistantSnapshot {
  return {
    ...snapshot,
    distribution: {
      ...(snapshot.distribution ?? initialDistributionSnapshot),
      targetVersion: scannerDistributionManifest.runtime.version,
      state: 'update_available',
      action: 'update',
      message: '请更新画面扫描后再扫描。',
    },
  }
}

export function useScannerHelperAction(
  snapshot: ScannerAssistantSnapshot,
  issueCode: string | null,
) {
  return useMemo(
    () => (issueCode === 'helper_incompatible' ? presentScannerHelperUpdate(snapshot) : snapshot),
    [snapshot, issueCode],
  )
}

export function presentScannerHelperSnapshot(
  snapshot: ScannerAssistantSnapshot,
  helperVersion: string | null,
  connectedVersions: ScannerToolVersions = {},
  targetVersions: ScannerToolVersions = scannerToolReleaseVersions,
): ScannerAssistantSnapshot {
  const next =
    snapshot.state === 'paused'
      ? { ...snapshot, state: 'ready' as const, progress: undefined, error: undefined }
      : snapshot
  // Older helpers also used helper_incompatible for missing/corrupt payloads.
  // The observed repair state distinguishes that failure from a protocol mismatch.
  const repairedClassification =
    next.distribution?.state === 'repair_required' &&
    next.error?.diagnosticCode === 'helper_incompatible'
      ? {
          ...next,
          error: {
            ...next.error,
            diagnosticCode: 'runtime_repair_required',
            userMessage: '画面扫描组件不完整，请修复安装后重新连接。',
          },
          diagnostics: next.diagnostics
            ? { ...next.diagnostics, code: 'runtime_repair_required' }
            : next.diagnostics,
        }
      : next
  const effectiveInstalled: ScannerToolVersions = { ...connectedVersions, helper: helperVersion }
  const notice = scannerToolUpgradeNotice(effectiveInstalled, targetVersions)
  if (!notice) return repairedClassification
  if (isInstallerOnlyUpgrade(effectiveInstalled, targetVersions)) {
    const existingDistribution = repairedClassification.distribution ?? initialDistributionSnapshot
    return {
      ...repairedClassification,
      distribution: {
        ...existingDistribution,
        state: existingDistribution.state,
        installedVersion: connectedVersions.installer ?? existingDistribution.installedVersion,
        targetVersion: targetVersions.installer ?? existingDistribution.targetVersion,
        message: notice,
      },
    }
  }
  const updated = presentScannerHelperUpdate(repairedClassification)
  return { ...updated, distribution: { ...updated.distribution!, message: notice } }
}

export function presentConnectedScannerSnapshot(
  next: ScannerAssistantSnapshot,
  nativeHelperVersion: string | null,
  nativeInstallerVersion: string | null,
  nativeCapabilities: readonly string[],
): ScannerAssistantSnapshot {
  const presented = presentScannerHelperSnapshot(
    next,
    nativeHelperVersion,
    next.readiness.helperConnected
      ? {
          installer: next.connectedVersions?.installer ?? nativeInstallerVersion,
          runtime: next.connectedVersions?.runtime ?? next.distribution?.installedVersion,
          scanner: next.connectedVersions?.scanner,
        }
      : {},
  )
  // A newer Helper can still be paired with a previous scanner runtime.
  const canStopInGame =
    next.readiness.helperConnected &&
    (next.connectedVersions?.scanner === 'ZZZ-Scanner.Next-1.0.49-soda-r60' ||
      next.connectedVersions?.scanner === 'ZZZ-Scanner.Next-1.0.49-soda-r61') &&
    nativeCapabilities.includes('scan_escape')
  const capabilities = nativeCapabilities.filter((item) => item !== 'scan_escape' || canStopInGame)
  const { stopReason, ...current } = presented
  delete current.capabilities
  return {
    ...current,
    ...(canStopInGame && next.state === 'ready' && stopReason === 'escape' ? { stopReason } : {}),
    connectedVersions: {
      ...presented.connectedVersions,
      ...(nativeHelperVersion ? { helper: nativeHelperVersion, protocol: '5' } : {}),
      ...(nativeInstallerVersion ? { installer: nativeInstallerVersion } : {}),
    },
    ...(capabilities.length ? { capabilities } : {}),
  }
}
