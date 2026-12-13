import type { AssetBridgeJob } from './bridgeClient'

export const present = (value: number) => ({ presence: 'present' as const, value })
export const omitted = () => ({ presence: 'omitted' as const, value: null })
export const stat = (key: number, base: number, add = 1) => ({
  key: present(key),
  base_value: present(base),
  add_value: present(add),
})

/** Entirely synthetic entities; never copies a player's account or physical UID. */
export function syntheticAssetSnapshot() {
  return {
    schema: 'soda-asset-snapshot-probe/v1',
    status: 'response_semantics_unverified',
    source: {
      upstream_commit: '4853f07c8fb5322c12b9b580d6364b577c2ac96a',
      protocol_version: '3.2',
      requested_game_region: 'CN',
      mode: 'live_copy_only_client_cn_configuration_candidate',
      capture_started_unix_seconds: 1791564061,
    },
    coverage: { disc_load_received: true, engine_load_received: true, agent_load_received: true },
    counts: {
      discs: 1,
      s_discs: 1,
      a_discs: 0,
      b_discs: 0,
      unknown_rarity_discs: 0,
      engines: 1,
      agents: 1,
    },
    counters: { decoded_messages: 3 },
    response_observations: (['discs', 'engines', 'agents'] as const).map((kind) => ({
      kind,
      command_id: { discs: 3933, engines: 1382, agents: 2470 }[kind],
      status_field: kind === 'agents' ? 8 : 12,
      status_value: null as number | null,
      status_presence: 'omitted',
      assessment: 'omitted_semantics_unverified',
      status_semantics_verified: false,
    })),
    issues: [] as { code: string; asset: string; field: string }[],
    independent_inventory_total_verified: false,
    full_inventory_verified: false,
    ready_for_account_import: false,
    account_write_enabled: false,
    raw_traffic_saved: false,
    response_status_semantics_verified: false,
    assets: {
      discs: [
        {
          uid: present(990001),
          catalog_id: present(31041),
          level: present(15),
          main_stat: stat(11103, 550),
          substats: [stat(13102, 480, 3), stat(20103, 240), stat(12102, 300), stat(21103, 480, 3)],
        },
      ],
      engines: [
        {
          uid: present(990101),
          catalog_id: present(14110),
          level: present(60),
          phase: present(1),
          modification: present(5),
        },
      ],
      agents: [
        {
          catalog_id: present(1101),
          level: present(60),
          promotion: present(6),
          mindscape: omitted() as ReturnType<typeof present> | ReturnType<typeof omitted>,
          weapon_uid: present(990101) as ReturnType<typeof present> | ReturnType<typeof omitted>,
          skills: [6, 5, 3, 2, 1, 0].map((type) => ({
            skill_type: type === 0 ? omitted() : present(type),
            level: present(type === 5 ? 7 : 11),
          })),
          dressed_equips: [{ uid: present(990001), slot: present(1) }],
        },
      ],
    },
  }
}

/** 3.3 native report shape; identities are independently specified from the adapter map. */
export function syntheticAssetSnapshot33() {
  const snapshot = syntheticAssetSnapshot()
  snapshot.source.protocol_version = '3.3'
  snapshot.source.upstream_commit = '444d2ccf3bae448d6a205e5d35107e85d462875a'
  snapshot.response_observations = snapshot.response_observations.map((response) => ({
    ...response,
    command_id: { discs: 1744, engines: 8256, agents: 7398 }[response.kind],
    status_field: { discs: 6, engines: 3, agents: 2 }[response.kind],
  }))
  return snapshot
}

/** 3.4 native report shape; identities are independently specified from the adapter map. */
export function syntheticAssetSnapshot34() {
  const snapshot = syntheticAssetSnapshot()
  snapshot.source.protocol_version = '3.4'
  snapshot.source.upstream_commit = 'f86c1876ae03b2ffe6ccd4b043a944d11c8dfb8d'
  snapshot.response_observations = snapshot.response_observations.map((response) => ({
    ...response,
    command_id: { discs: 1336, engines: 5358, agents: 3943 }[response.kind],
    status_field: { discs: 9, engines: 1, agents: 3 }[response.kind],
  }))
  return snapshot
}

export const failedNativeJob: AssetBridgeJob = {
  jobId: '1e80b26d-39fa-41a5-afbf-fca374acb6ee',
  targetAccountId: 'private-account',
  state: 'error',
  phase: 'driver',
  code: 'capture_open_failed',
  startedAt: '2026-10-16T00:00:00Z',
  readyAt: null,
  deadline: null,
  remainingSeconds: null,
  counts: { agents: 0, discs: 0, engines: 0 },
  candidateAvailable: false,
  diagnostics: {
    nativeErrorCode: 1450,
    childExitCode: 3221225477,
    candidateStatus: 'validation_failed',
    candidateIssueCount: 7,
  },
}
