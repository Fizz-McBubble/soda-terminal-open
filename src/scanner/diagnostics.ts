import { browserRelease } from '../offline/browserRelease'
import contract from './scanFeedback.contract.json'
import type { ScannerAssistantSnapshot } from './runtime'

export type ScanDiagnosticReport = {
  schema: 1
  reportId: string
  release: string
  outcome: string
  stage: string
  code: string
  versions: Record<string, string>
  counts: Record<string, number | null>
  durationMs: number | null
  environment: Record<string, number | string>
  evidence: Record<string, number | boolean | string>
}
export type MarkDiagnosticReport = ScanDiagnosticReport & { tool: 'disc_marking' }
export type ScannerAttemptDiagnostics = Omit<
  ScanDiagnosticReport,
  'schema' | 'release' | 'outcome'
> & {
  outcome: 'failed' | 'cancelled' | 'completed' | 'unknown'
}
const object = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {}
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
export const isReportId = (value: unknown): value is string =>
  typeof value === 'string' && uuidPattern.test(value)
const integer = (value: unknown, max: number): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= max
const choice = (value: unknown, allowed: string[], fallback: string) =>
  typeof value === 'string' && allowed.includes(value) ? value : fallback

export function isMarkDiagnosticReport(
  report: ScanDiagnosticReport,
): report is MarkDiagnosticReport {
  return 'tool' in report && report.tool === 'disc_marking'
}

function markFacts(value: unknown) {
  const { phase, total, locked, discarded, visited, issue } = object(value)
  const rules = contract.discMarking
  if (
    typeof phase !== 'string' ||
    !rules.evidenceEnums.markTerminal.includes(phase) ||
    !integer(total, rules.countLimits.total) ||
    total < 1 ||
    !integer(locked, rules.evidenceLimits.verifiedLocked) ||
    !integer(discarded, rules.evidenceLimits.verifiedDiscarded)
  )
    return null
  const processed = locked + discarded
  if (
    processed > total ||
    (phase === 'changed' && processed === total) ||
    (issue !== undefined &&
      (phase !== 'changed' ||
        typeof issue !== 'string' ||
        !rules.evidenceEnums.markIssue.includes(issue))) ||
    (visited !== undefined &&
      (!integer(visited, rules.evidenceLimits.checkedTargets) ||
        visited < processed ||
        visited > total ||
        (phase === 'done' && visited !== total) ||
        (issue === 'readback_uncertain' && visited === total)))
  )
    return null

  // Only the successful native readbacks are counted as writes. A completed
  // job can skip targets, while a stopped job cannot prove what it did not read back.
  const result =
    phase === 'done' && processed === total
      ? { code: 'mark_success', outcome: 'completed' }
      : phase === 'done' && processed === 0
        ? { code: 'mark_not_executed', outcome: 'cancelled' }
        : processed > 0
          ? { code: 'mark_partial', outcome: 'failed' }
          : issue === 'readback_uncertain'
            ? { code: 'mark_executed_unverified', outcome: 'unknown' }
            : { code: 'mark_failed', outcome: 'failed' }
  return {
    ...result,
    counts: { processed, total },
    evidence: {
      markTerminal: phase,
      verifiedLocked: locked,
      verifiedDiscarded: discarded,
      ...(visited !== undefined ? { checkedTargets: visited } : {}),
      ...(typeof issue === 'string' ? { markIssue: issue } : {}),
    },
  }
}

function markVersions(helperVersion: unknown): Record<string, string> {
  return typeof helperVersion === 'string' &&
    new RegExp(contract.versionPatterns.helper).test(helperVersion)
    ? { helper: helperVersion }
    : {}
}

export function diagnosticFromMarkReceipt(
  receipt: unknown,
  helperVersion?: string,
): MarkDiagnosticReport | null {
  const facts = markFacts(receipt)
  if (!facts) return null
  return {
    schema: 1,
    tool: 'disc_marking',
    reportId: crypto.randomUUID(),
    release: browserRelease() || 'local-development',
    stage: 'marking',
    versions: markVersions(helperVersion),
    durationMs: null,
    environment: {},
    ...facts,
  }
}

export function sanitizeMarkDiagnostic(value: unknown): MarkDiagnosticReport | null {
  const { schema, tool, reportId, release, stage, code, outcome, counts, versions, evidence } =
    object(value)
  if (
    schema !== 1 ||
    tool !== 'disc_marking' ||
    stage !== 'marking' ||
    !isReportId(reportId) ||
    typeof release !== 'string' ||
    !new RegExp(contract.releasePattern).test(release)
  )
    return null
  const safeCounts = object(counts)
  const mark = object(evidence)
  const facts = markFacts({
    phase: mark.markTerminal,
    total: safeCounts.total,
    locked: mark.verifiedLocked,
    discarded: mark.verifiedDiscarded,
    visited: mark.checkedTargets,
    issue: mark.markIssue,
  })
  if (
    !facts ||
    facts.counts.processed !== safeCounts.processed ||
    facts.code !== code ||
    facts.outcome !== outcome
  )
    return null
  return {
    schema: 1,
    tool,
    reportId,
    release,
    stage,
    versions: markVersions(object(versions).helper),
    durationMs: null,
    environment: {},
    ...facts,
  }
}

/** Reconstruct every field; never retain an untrusted object, error message, path or identifier. */
export function sanitizeScanDiagnostic(value: unknown): ScanDiagnosticReport | null {
  const source = object(value)
  if (source.tool === 'disc_marking') return sanitizeMarkDiagnostic(source)
  if (source.schema !== 1 || !isReportId(source.reportId)) return null
  const versions: Record<string, string> = {}
  const rawVersions = object(source.versions)
  for (const [key, pattern] of Object.entries(contract.versionPatterns)) {
    const version = rawVersions[key]
    if (typeof version === 'string' && new RegExp(pattern).test(version)) versions[key] = version
  }
  const rawCounts = object(source.counts)
  const counts: Record<string, number | null> = { processed: null, total: null }
  for (const [key, max] of Object.entries(contract.countLimits)) {
    if (integer(rawCounts[key], max)) counts[key] = rawCounts[key]
    else if (rawCounts[key] === null) counts[key] = null
  }
  const environment: Record<string, number | string> = {}
  const rawEnvironment = object(source.environment)
  for (const [key, max] of Object.entries(contract.environmentLimits)) {
    if (integer(rawEnvironment[key], max) && rawEnvironment[key] > 0)
      environment[key] = rawEnvironment[key]
  }
  environment.captureMode = choice(rawEnvironment.captureMode, contract.captureModes, 'unknown')
  environment.browser = choice(rawEnvironment.browser, contract.browsers, 'unknown')
  const evidence: Record<string, number | boolean | string> = {}
  const rawEvidence = object(source.evidence)
  for (const [key, max] of Object.entries(contract.evidenceLimits)) {
    if (integer(rawEvidence[key], max)) evidence[key] = rawEvidence[key]
  }
  for (const key of contract.evidenceBooleans) {
    if (typeof rawEvidence[key] === 'boolean') evidence[key] = rawEvidence[key]
  }
  for (const [key, allowed] of Object.entries(contract.evidenceEnums)) {
    if (typeof rawEvidence[key] === 'string' && allowed.includes(rawEvidence[key]))
      evidence[key] = rawEvidence[key]
  }
  if (
    typeof rawEvidence.targetVerificationKind === 'string' &&
    contract.targetVerificationKinds.includes(rawEvidence.targetVerificationKind)
  )
    evidence.targetVerificationKind = rawEvidence.targetVerificationKind
  if (
    typeof rawEvidence.firstMissingRoi === 'string' &&
    contract.missingRois.includes(rawEvidence.firstMissingRoi)
  )
    evidence.firstMissingRoi = rawEvidence.firstMissingRoi
  const report: ScanDiagnosticReport = {
    schema: 1,
    reportId: source.reportId,
    release:
      typeof source.release === 'string' && new RegExp(contract.releasePattern).test(source.release)
        ? source.release
        : 'local-development',
    outcome: choice(source.outcome, contract.outcomes, 'unknown'),
    stage: choice(source.stage, contract.stages, 'unknown'),
    code: choice(source.code, contract.codes, 'unknown'),
    versions,
    counts,
    durationMs: integer(source.durationMs, contract.durationMaxMs) ? source.durationMs : null,
    environment,
    evidence,
  }
  return new TextEncoder().encode(JSON.stringify(report)).length <= contract.maxBytes
    ? report
    : null
}

export function browserDiagnostic(userAgent: string) {
  for (const [browser, pattern] of [
    ['edge', /Edg\/(\d+)/],
    ['chrome', /Chrome\/(\d+)/],
    ['firefox', /Firefox\/(\d+)/],
    ['safari', /Version\/(\d+).*Safari/],
  ] as const) {
    const match = userAgent.match(pattern)
    if (match) return { browser, browserMajor: Number(match[1]) }
  }
  return { browser: 'unknown' }
}
const stages: Record<string, string> = {
  scanner_start_failed: 'preflight',
  helper_unavailable: 'connection',
  helper_incompatible: 'connection',
  runtime_repair_required: 'connection',
  helper_pairing_denied: 'connection',
  permission_denied: 'permission',
  elevation_cancelled: 'permission',
  game_process_not_found: 'preflight',
  game_window_ambiguous: 'preflight',
  inventory_count_ocr_failed: 'preflight',
  scan_no_importable_s_discs: 'result',
  panel_capture_timeout: 'capture',
  input_position_failed: 'capture',
  duplicate_guard: 'ocr',
  scan_navigation_failed: 'scroll',
  visual_preflight_failed: 'preflight',
  ocr_worker_failed: 'ocr',
  direct_fork_result_missing: 'result',
  direct_fork_partial: 'result',
  scan_result_timeout: 'result',
  scan_result_read_failed: 'result',
  scan_import_handoff_failed: 'import',
  scan_import_failed: 'import',
  scan_file_invalid: 'import',
  scanner_workspace_failed: 'preflight',
}
export function diagnosticFromSnapshot(
  snapshot: ScannerAssistantSnapshot,
  attemptId: string,
  issueCode?: string | null,
): ScanDiagnosticReport {
  const raw = object((snapshot as ScannerAssistantSnapshot & { diagnostics?: unknown }).diagnostics)
  const candidates = [issueCode, raw.code, snapshot.error?.diagnosticCode]
  const code =
    candidates.find(
      (value) =>
        typeof value === 'string' &&
        contract.codes.includes(value) &&
        !['scanner_failure', 'scanner_exit', 'unknown', 'none'].includes(value),
    ) ?? candidates.find((value) => typeof value === 'string' && contract.codes.includes(value))
  const unverifiedIdentity =
    object(raw.evidence).diagnosticSource === 'browser_connection' &&
    object(raw.evidence).connectionStep === 'identity'
  const connectionIssue = Boolean(
    issueCode &&
    (issueCode === 'scanner_workspace_failed' ||
      (stages[issueCode] === 'connection' &&
        object(raw.evidence).diagnosticSource !== 'browser_connection')),
  )
  return sanitizeScanDiagnostic({
    ...raw,
    schema: 1,
    reportId: !issueCode && isReportId(raw.reportId) ? raw.reportId : attemptId,
    release: browserRelease() || 'local-development',
    outcome: connectionIssue
      ? 'failed'
      : (raw.outcome ?? (snapshot.state === 'completed' ? 'completed' : 'failed')),
    stage: stages[String(code)] ?? raw.stage ?? 'unknown',
    code,
    versions: unverifiedIdentity ? {} : { ...snapshot.connectedVersions, ...object(raw.versions) },
    counts: connectionIssue
      ? {}
      : (raw.counts ?? {
          processed: snapshot.progress?.processed ?? null,
          total: snapshot.progress?.total ?? null,
        }),
    durationMs: connectionIssue ? null : (raw.durationMs ?? null),
    environment: {
      ...(unverifiedIdentity ? {} : snapshot.prepare?.geometry?.client),
      ...object(raw.environment),
      ...browserDiagnostic(navigator.userAgent),
    },
    evidence: connectionIssue ? {} : raw.evidence,
  })!
}
export function diagnosticJson(report: ScanDiagnosticReport) {
  const safe = sanitizeScanDiagnostic(report)
  if (!safe) throw new Error('invalid-diagnostic')
  return JSON.stringify(safe, null, 2)
}
