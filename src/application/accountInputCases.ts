import { renderHook, waitFor } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { createAccount, saveAccountPreference } from '../accounts/repository'
import { database } from '../db/database'
import { loadWorldInput } from './accountDecisionWorldModel'
import { useAccountDecisionObservation } from './useAccountDecisionObservation'

export function registerAccountInputCases() {
  it('reuses an already resolved account instead of looking up the active pointer again', async () => {
    await database.open()
    const account = await createAccount('已解析账户复用')
    const legacy = { 'agent-a': 'legacy-a' }
    await saveAccountPreference(account.id, 'development.active-agent-plan-ids', legacy)
    const settingsGet = vi.spyOn(database.settings, 'get')
    const drafts = vi.spyOn(database.accountPlanningDrafts, 'where')
    try {
      await expect(loadWorldInput(account)).resolves.toMatchObject({
        warehouse: { accountId: account.id },
        activePlanIds: legacy,
      })
      expect(settingsGet).not.toHaveBeenCalledWith('active-account-id')
      expect(drafts).toHaveBeenCalledTimes(1)
      expect(drafts).toHaveBeenCalledWith('accountId')
    } finally {
      drafts.mockRestore()
      settingsGet.mockRestore()
    }
  })

  it('never materializes legacy discs or roster for a decision without an active account', async () => {
    await database.open()
    const discs = vi.spyOn(database.driveDiscs, 'toArray')
    const settings = vi.spyOn(database.settings, 'get')
    try {
      await expect(loadWorldInput(null)).resolves.toBeNull()
      expect(settings).not.toHaveBeenCalled()
      await expect(loadWorldInput()).resolves.toBeNull()
      expect(settings).toHaveBeenCalledWith('active-account-id')
      expect(settings).not.toHaveBeenCalledWith('assault-roster-v1')
      expect(discs).not.toHaveBeenCalled()
    } finally {
      discs.mockRestore()
      settings.mockRestore()
    }
  })

  it('distinguishes a known empty account from a pending read, including on switch', async () => {
    await database.open()
    const account = await createAccount('切换测试')
    const { result, rerender } = renderHook(
      ({ active, observe }) =>
        useAccountDecisionObservation({
          accountId: active ? account.id : null,
          activeAccount: active ? account : null,
          observeInput: observe,
        }),
      { initialProps: { active: false, observe: true } },
    )
    expect(result.current.liveInput).toBeNull()
    rerender({ active: true, observe: true })
    await waitFor(() => expect(result.current.liveInput?.warehouse.accountId).toBe(account.id))
    rerender({ active: false, observe: true })
    expect(result.current.liveInput).toBeNull()
    rerender({ active: false, observe: false })
    expect(result.current.liveInput).toBeUndefined()
  })

  it('skips scoped reads without an account and rejects a failed warehouse read', async () => {
    await database.open()
    const account = await createAccount('仓库读取失败重试')
    const drafts = vi.spyOn(database.accountPlanningDrafts, 'where')
    const failure = new Error('仓库读取失败')
    const roster = vi.spyOn(database.accountRosters, 'get').mockRejectedValueOnce(failure)
    try {
      await expect(loadWorldInput(null)).resolves.toBeNull()
      expect(drafts).not.toHaveBeenCalled()
      await expect(loadWorldInput(account)).rejects.toBe(failure)
      await expect(loadWorldInput(account)).resolves.toMatchObject({
        warehouse: { accountId: account.id },
      })
    } finally {
      roster.mockRestore()
      drafts.mockRestore()
    }
  })
}
