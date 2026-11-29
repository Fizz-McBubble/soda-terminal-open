import { describe, expect, it, vi } from 'vitest'
import { BoxDirectEvaluationRequired, withBoxDirectEvaluation } from './boxDirectEvaluationRequired'

describe('deferred BOX calculation', () => {
  it('reads the indexed result once and loads the original implementation only on a miss', async () => {
    const guard = vi.fn()
    const indexed = vi.fn(() => 73)
    expect(await withBoxDirectEvaluation(indexed, guard)).toBe(73)
    expect(indexed).toHaveBeenCalledTimes(1)
    expect(guard).not.toHaveBeenCalled()
    let loaded = false
    const load = vi.fn(async () => {
      loaded = true
    })
    const read = vi.fn(() => {
      if (!loaded) throw new BoxDirectEvaluationRequired(load)
      return 183
    })
    expect(await withBoxDirectEvaluation(read, guard)).toBe(183)
    expect(load).toHaveBeenCalledTimes(1)
    expect(read).toHaveBeenCalledTimes(2)
  })

  it('does not replay a read after the account is released during import', async () => {
    const controller = new AbortController()
    const read = vi.fn(() => {
      throw new BoxDirectEvaluationRequired(async () => controller.abort())
    })
    await expect(
      withBoxDirectEvaluation(read, () => controller.signal.throwIfAborted()),
    ).rejects.toThrow()
    expect(read).toHaveBeenCalledTimes(1)
  })

  it('propagates import errors and calculation errors', async () => {
    const read = () => {
      throw new BoxDirectEvaluationRequired(async () => {
        throw Error('offline')
      })
    }
    await expect(withBoxDirectEvaluation(read, () => {})).rejects.toThrow('offline')
    await expect(
      withBoxDirectEvaluation(
        () => {
          throw Error('invalid account')
        },
        () => {},
      ),
    ).rejects.toThrow('invalid account')
  })
})
