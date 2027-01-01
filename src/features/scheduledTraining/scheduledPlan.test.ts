import { previousPreviews, resolvePreviewDefaults, trialPresets } from './previewValues'
import { describe, it, expect } from 'vitest'
import { createAccount, setActiveAccount } from '../../accounts/repository'
import { createAccountBackup, restoreAccountBackupIndependently } from '../../accounts/backup'
import { SodaDatabase } from '../../db/databaseCore'
import { phaseOneAgents } from './phaseOne.fixture'
import {
  blankPlan,
  loadPreview,
  savePreview,
  readPreview,
  previewKey,
  previewRevision,
} from './scheduledPlan'

const agent = phaseOneAgents({ query: 'kafka' })[0]!
function example() {
  const plan = blankPlan(agent)
  plan.stock = { '10': '10001' }
  plan.targets.cap = 40
  plan.team.members[0].engine = { engineId: 'wengine-14165', copyId: 'trial-engine' }
  plan.team.members[1] = {
    agentId: 'agent-vivian',
    preference: {
      sets: ['set-chaos-jazz'],
      secondarySetIds: ['set-swing-jazz', 'set-moonlight-lullaby'],
      mainStats: { 5: ['ether_dmg'] },
    },
  }
  plan.team.members[2] = { agentId: 'agent-yuzuha' }
  const rows = plan.team.members.flatMap(({ agentId }) =>
    Array.from({ length: 6 }, (_, i) => ({
      agentId,
      slot: i + 1,
      id: agentId + i,
      facts: 'synthetic',
      level: 0,
    })),
  )
  return { plan, rows }
}
describe('upcoming plan protection', () => {
  it('round trips only as a preference including a restored backup under another account id', async () => {
    const db = new SodaDatabase('test-preview-' + crypto.randomUUID()),
      other = new SodaDatabase('test-plan-copy-' + crypto.randomUUID())
    try {
      const { id } = await createAccount('Preview', db, { makeDefault: true })
      const originalRoster = await db.accountRosters.get(id)
      const before = await createAccountBackup(id, db)
      expect(readPreview(agent, before.data.preferences)).toBeNull()
      const { plan, rows } = example()
      const value = await savePreview(id, agent, null, plan, rows, db)
      expect(value.plan.team.members[0].preference).toEqual(trialPresets(agent)[0])
      expect(plan.team.members[0].preference).toBeUndefined()
      expect(resolvePreviewDefaults({ ...value, plan })).toEqual(value.plan)
      expect(
        resolvePreviewDefaults({ ...value, plan, source: 'changed' }).team.members[0].preference,
      ).toEqual({})
      const cleared = structuredClone(plan)
      cleared.team.members[0].preference = {}
      expect(resolvePreviewDefaults({ ...value, plan: cleared })).toBe(cleared)
      expect(await loadPreview(id, agent, db)).toEqual(value)
      const after = await createAccountBackup(id, db)
      expect(await db.accountRosters.get(id)).toEqual(originalRoster)
      expect(after.data).toEqual({
        ...before.data,
        roster: before.data.roster
          ? { ...before.data.roster, exportedAt: expect.any(String) }
          : null,
        preferences: [
          ...before.data.preferences,
          expect.objectContaining({ key: previewKey(agent) }),
        ],
      })
      expect(after.counts.planningDrafts).toBe(before.counts.planningDrafts)
      const json = JSON.parse(JSON.stringify(after))
      expect(readPreview(agent, json.data.preferences)).toEqual(value)
      const { account } = await restoreAccountBackupIndependently(json, {}, other)
      expect(account.id).not.toEqual(id)
      expect(await loadPreview(account.id, agent, other)).toEqual(value)
      expect(await loadPreview(id, agent, other)).toBeNull()
    } finally {
      await db.delete()
      await other.delete()
    }
  })
  it('rejects concurrent edits, switched accounts and obsolete data without modifying the last save', async () => {
    const db = new SodaDatabase('test-preview-scope-' + crypto.randomUUID())
    try {
      const { id } = await createAccount('First', db, { makeDefault: true })
      const { plan, rows } = example()
      const first = await savePreview(id, agent, null, plan, rows, db)
      const next = { ...plan, stock: { '10': '810000' } }
      const saved = await savePreview(id, agent, first, next, rows, db)
      await expect(savePreview(id, agent, first, plan, rows, db)).rejects.toThrow('preview_changed')
      await expect(
        savePreview(id, { ...agent, rawSha256: 'changed' }, saved, next, rows, db),
      ).rejects.toThrow('preview_not_available')
      await db.settings.put({ key: 'active-account-id', value: 'account-invalid-reference' })
      await expect(savePreview(id, agent, saved, plan, rows, db)).rejects.toThrow(
        'preview_account_changed',
      )
      await setActiveAccount(id, db)
      const second = await createAccount('Second', db)
      await setActiveAccount(second.id, db)
      await expect(savePreview(id, agent, saved, plan, rows, db)).rejects.toThrow(
        'preview_account_changed',
      )
      expect(await loadPreview(second.id, agent, db)).toBeNull()
      expect(await loadPreview(id, agent, db)).toEqual(saved)
    } finally {
      await db.delete()
    }
  })
  it('detects foreign and corrupt rows before offering to update a plan', () => {
    const { plan, rows } = example()
    const value = {
      schema: 1,
      revision: 1,
      agentId: agent.stableId,
      version: agent.version,
      phase: agent.phase,
      source: 'old',
      plan,
      placements: rows,
    }
    const row = { key: previewKey(agent), value }
    expect(value.source).not.toBe(previewRevision(agent))
    expect(readPreview(agent, [row])).toEqual(value)
    expect(readPreview(agent, [row, row])).toBe('invalid')
    for (const delta of [
      { version: 'unrelated' },
      { agentId: 'agent-vivian' },
      { placements: rows.slice(0, 17) },
      { placements: [...rows.slice(1), rows[1]] },
      { plan: { ...plan, stock: { '10': '-1' } } },
      {
        plan: {
          ...plan,
          team: {
            ...plan.team,
            members: [plan.team.members[0], plan.team.members[1], plan.team.members[1]],
          },
        },
      },
    ])
      expect(readPreview(agent, [{ ...row, value: { ...value, ...delta } }])).toBe('invalid')
  })
})

it('keeps older previews readable by exact identity without reviving a released or withdrawn agent', () => {
  function fixture(id: string, version: string) {
    const plan = blankPlan(agent)
    plan.team.members[0].agentId = id
    plan.targets.cap = 40
    plan.stock = { '10': '123' }
    return {
      key: previewKey({ stableId: id, version, phase: agent.phase }),
      value: {
        schema: 1,
        agentId: id,
        version,
        phase: agent.phase,
        revision: 1,
        source: 'prior',
        plan,
        placements: [],
      },
    }
  }
  const active = fixture(agent.stableId, agent.version)
  const changed = fixture(agent.stableId, '3.3')
  const released = fixture('agent-vivian', '1.7')
  const removed = fixture('agent-previous', '3.1')
  const saved = [active, changed, released, removed]
  const before = structuredClone(saved)
  expect(previousPreviews(saved)).toEqual([
    active.value,
    changed.value,
    removed.value,
    released.value,
  ])
  expect(previousPreviews([changed, changed])).toEqual([])
  expect(
    previousPreviews([
      { ...removed, value: released.value },
      { ...changed, value: { ...changed.value, revision: 0 } },
      { ...released, key: released.key.replace(':cn:', ':other:') },
      fixture('agent-bad', '1:3'),
    ]),
  ).toEqual([])
  expect(readPreview(agent, saved)).toEqual(active.value)
  expect(saved).toEqual(before)
})
