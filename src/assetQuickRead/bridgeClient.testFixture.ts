import { vi } from 'vitest'

export const jobId = '1e80b26d-39fa-41a5-afbf-fca374acb6ee'
export const health = {
  service: 'soda-asset-quick-read',
  version: '1.0.0',
  protocolVersion: 1,
  capabilities: ['asset_snapshot', 'explicit_uac_start', 'cancel'],
  state: 'idle',
}
export const job = {
  jobId,
  targetAccountId: 'account-synthetic',
  state: 'starting',
  phase: 'awaiting_elevation',
  code: null,
  startedAt: '2026-10-10T00:00:00Z',
  readyAt: null,
  deadline: null,
  remainingSeconds: null,
  counts: { discs: 0, engines: 0, agents: 0 },
  candidateAvailable: false,
}
export function transport(responses: Array<{ status?: number; body: unknown }>) {
  return vi.fn<typeof fetch>().mockImplementation(async () => {
    const item = responses.shift()
    if (!item) throw new Error('Unexpected request')
    return new Response(JSON.stringify(item.body), { status: item.status ?? 200 })
  })
}
export function liveSessionExpiry() {
  return new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString()
}
export const session = {
  token: ['synthetic', 'session', 'value', '000000000000000000000'].join('-'),
  version: '1.0.0',
  expiresAt: liveSessionExpiry(),
}
