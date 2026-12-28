import { checkLoopbackAccess, observeLoopbackAccess } from '../scanner/loopbackAccess'
import { isDiscPositionIssue, type DiscPositionIssue } from './discPositionIssue'
import type { DriveDisc } from '../domain/schemas'
import { compareToolVersion } from '../scanner/toolUpgradeNotice'
import { readScannerHelperIdentity } from '../scanner/runtimeHelperVersion'
import { resolveScannerHelperSessionToken } from '../scanner/scannerSessionToken'

type Phase = 'scanning' | 'matching' | 'applying' | 'done' | 'changed' | 'stopped'
export type MarkProgress = {
  phase: Phase
  issue?: DiscPositionIssue
  topRow?: number
  visited?: number
  locked: number
  discarded: number
  total: number
}
export type MarkSelection = { keep: DriveDisc[]; cleanup: DriveDisc[] }
const markVersion = 4
const baseUrl = 'http://127.0.0.1:43127'

async function digest(value: string) {
  const data = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return Array.from(new Uint8Array(data), (n) => n.toString(16).padStart(2, '0')).join('')
}

function panelKey(disc: DriveDisc) {
  const subs = disc.subStats
    .map((s) => [s.stat, Math.round(s.value * 1000), s.upgrades].join(':'))
    .sort()
  return [disc.setId, disc.slot, disc.level, disc.mainStat, subs.join(',')].join('|')
}

export function discMarkKey(disc: DriveDisc) {
  return digest(panelKey(disc))
}

// Hash the verified game ordering once. No UID, account, panel details,
// coordinates or actions other than the two selected marks leave the browser.
export async function createMarkRequest(
  discs: readonly DriveDisc[],
  selected: MarkSelection,
  warehouseTotal = discs.length,
) {
  // Cache by the exact panel, never by a mutable local ID. Keep duplicate
  // positions in the order so ambiguous selections still fail the count check.
  const digests = new Map<string, Promise<string>>()
  function sharedDigest(disc: DriveDisc) {
    const panel = panelKey(disc)
    const known = digests.get(panel)
    if (known) return known
    const value = digest(panel)
    digests.set(panel, value)
    return value
  }
  const hashes = await Promise.all(discs.filter((d) => d.rarity === 'S').map(sharedDigest))
  const lock = await Promise.all(selected.keep.map(sharedDigest))
  const discard = await Promise.all(selected.cleanup.map(sharedDigest))
  const keys = [...lock, ...discard]
  const counts = new Map<string, number>()
  for (const hash of hashes) counts.set(hash, (counts.get(hash) ?? 0) + 1)
  if (
    !keys.length ||
    discs.length > 3000 ||
    !Number.isSafeInteger(warehouseTotal) ||
    warehouseTotal < hashes.length ||
    warehouseTotal > 3000 ||
    [...selected.keep, ...selected.cleanup].some((d) => d.rarity !== 'S') ||
    keys.length > 3000 ||
    new Set(keys).size !== keys.length ||
    keys.some((k) => counts.get(k) !== 1)
  )
    throw Error('changed')
  return {
    schema: `soda-disc-marks/${markVersion}`,
    total: warehouseTotal,
    order: hashes,
    id: crypto.randomUUID(),
    confirmed: true,
    inventory: await digest(hashes.toSorted().join('\n')),
    lock,
    discard,
  }
}

type Request = Awaited<ReturnType<typeof createMarkRequest>>
export function readMarkReceipt(
  snapshot: unknown,
  request: Request,
  checkedTargets = true,
): MarkProgress {
  const { discMarks: r, state } = snapshot as {
    discMarks?: MarkProgress & { id: string }
    state?: string
  }
  if (
    !r ||
    r.id !== request.id ||
    r.total !== request.lock.length + request.discard.length ||
    !Number.isSafeInteger(r.locked) ||
    r.locked < 0 ||
    r.locked > request.lock.length ||
    !Number.isSafeInteger(r.discarded) ||
    r.discarded < 0 ||
    r.discarded > request.discard.length ||
    (checkedTargets && r.phase === 'done' && r.visited !== r.total) ||
    !['scanning', 'matching', 'applying', 'done', 'changed', 'stopped'].includes(r.phase)
  )
    throw Error('stopped')
  return {
    ...(r.phase === 'changed' && isDiscPositionIssue(r.issue) ? { issue: r.issue } : {}),
    ...(r.phase === 'applying' &&
    state !== 'connection_failed' &&
    typeof r.topRow === 'number' &&
    Number.isSafeInteger(r.topRow) &&
    r.topRow > 0 &&
    r.topRow <= Math.ceil(request.total / 9)
      ? { topRow: r.topRow }
      : {}),
    ...(checkedTargets &&
    typeof r.visited === 'number' &&
    Number.isSafeInteger(r.visited) &&
    r.visited >= r.locked + r.discarded &&
    r.visited <= r.total
      ? { visited: r.visited }
      : {}),
    locked: r.locked,
    discarded: r.discarded,
    total: r.total,
    phase: state === 'connection_failed' ? 'stopped' : r.phase,
  }
}

export async function runMarkTask(
  selected: MarkSelection,
  verify: () => Promise<
    readonly DriveDisc[] | { discs: readonly DriveDisc[]; warehouseTotal: number } | undefined
  >,
  progress: (value: MarkProgress) => void,
  signal: AbortSignal,
): Promise<{ version: string; receipt: MarkProgress } | void> {
  signal.throwIfAborted()
  void observeLoopbackAccess()
  checkLoopbackAccess()
  const connect = AbortSignal.any([signal, AbortSignal.timeout(4500)])
  const { version } = await readScannerHelperIdentity(baseUrl, fetch, connect).catch((error) => {
    signal.throwIfAborted()
    checkLoopbackAccess()
    throw Error(
      error instanceof Error && error.name === 'ScannerHelperCompatibilityError'
        ? 'update'
        : 'offline',
    )
  })
  // Helper 2.5.4 supports v4 but counts scrolls in visited. Keep verified
  // writes and positions, without presenting row movements as checked discs.
  const revision = compareToolVersion(version, '2.5.4')
  if (revision === null || revision < 0) throw Error('update')
  const checkedTargets = revision > 0
  checkLoopbackAccess()
  const token = await resolveScannerHelperSessionToken({
    baseUrl,
    origin: location.origin,
    initialToken: '',
    fetchImpl: fetch,
    fallbackErrorCode: 'offline',
    signal: connect,
  }).catch(() => {
    signal.throwIfAborted()
    checkLoopbackAccess()
    throw Error('offline')
  })
  const headers = { 'X-Soda-Scanner-Token': token, 'Content-Type': 'application/json' }
  const get = (name: string) => {
    checkLoopbackAccess()
    return fetch(baseUrl + '/api/' + name, {
      headers,
      signal: AbortSignal.any([signal, AbortSignal.timeout(6000)]),
      cache: 'no-store',
    })
  }
  // A single dropped loopback poll must not cancel an otherwise healthy
  // native task. Never replay /marks, retry a stale receipt or ignore abort.
  const interrupted = (error: unknown) =>
    error instanceof TypeError || (error instanceof DOMException && error.name === 'TimeoutError')
  const poll = async () => {
    try {
      const current = await get('snapshot')
      if (![502, 503, 504].includes(current.status)) return current
    } catch (error) {
      if (!interrupted(error)) throw error
    }
    signal.throwIfAborted()
    await new Promise((resolve) => setTimeout(resolve, 250))
    signal.throwIfAborted()
    return get('snapshot')
  }
  const health = await get('health')
  const capabilities = health.ok ? await health.json() : null
  // v3 only checks membership. Older helpers can still scan and import.
  if (capabilities?.discMarkVersion !== markVersion) throw Error('update')
  checkLoopbackAccess()
  const ordered = await verify()
  if (!ordered) throw Error('changed')
  const request =
    'discs' in ordered
      ? await createMarkRequest(ordered.discs, selected, ordered.warehouseTotal)
      : await createMarkRequest(ordered, selected)
  signal.throwIfAborted()
  // Re-read permission after the inventory review and asynchronous panel hashes,
  // before registering a stop handler or submitting anything to the helper.
  checkLoopbackAccess()
  // Only the explicit confirmation invokes this POST. Never retry a write
  // on timeout, stale receipt, remount or transport failure.
  const stop = () => {
    void fetch(baseUrl + '/api/marks/stop/' + request.id, {
      method: 'POST',
      headers,
      keepalive: true,
    }).catch(() => {})
  }
  signal.addEventListener('abort', stop, { once: true })
  window.addEventListener('pagehide', stop, { once: true })
  try {
    let response = await fetch(baseUrl + '/api/marks', {
      headers,
      method: 'POST',
      body: JSON.stringify(request),
      signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]),
    }).catch((error: unknown) => {
      signal.throwIfAborted()
      // The helper may already own this request. Only read its receipt. The
      // request ID check below rejects a snapshot from any other marking job.
      if (interrupted(error)) return poll()
      throw error
    })
    if (response.status === 409) throw Error('occupied')
    let previous: MarkProgress | undefined
    for (;;) {
      if (!response.ok) throw Error('stopped')
      const status = readMarkReceipt(await response.json(), request, checkedTargets)
      signal.throwIfAborted()
      if (
        previous &&
        (status.locked < previous.locked ||
          status.discarded < previous.discarded ||
          (status.visited !== undefined &&
            previous.visited !== undefined &&
            status.visited < previous.visited))
      )
        throw Error('stopped')
      // A receipt also arrives on every scroll. Only changes visible to the
      // player need to update the confirmation dialog.
      if (
        previous?.phase !== status.phase ||
        previous.topRow !== status.topRow ||
        previous.visited !== status.visited ||
        previous.locked !== status.locked ||
        previous.discarded !== status.discarded
      ) {
        progress(status)
        previous = status
      }
      if (['done', 'stopped', 'changed'].includes(status.phase)) return { version, receipt: status }
      await new Promise((resolve) => setTimeout(resolve, 1000))
      signal.throwIfAborted()
      response = await poll()
    }
  } catch (error) {
    if (!signal.aborted) stop()
    throw error
  } finally {
    signal.removeEventListener('abort', stop)
    window.removeEventListener('pagehide', stop)
  }
}
