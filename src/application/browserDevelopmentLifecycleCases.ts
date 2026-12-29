import { describe, expect, it, vi } from 'vitest'
import { createBrowserCalculationQueryClient } from './browserCalculationQueryClient'
import {
  browserCalculationQueryProtocolVersion,
  type BrowserCalculationQueryRequest,
} from './browserCalculationQueryProtocol'
import type { WorkerPort } from './browserCalculationQueryClient'
import { createAccountCalculationScope } from './accountCalculationScope'
import { query } from './localCalculationQueryClient.testFixture'
import { personalDevelopmentInputFingerprint } from './publicPersonalDevelopment'
import { developmentDirectoryFactsFingerprint } from './publicDevelopmentDirectoryFacts'
import { developmentWorkbenchFactsFingerprint } from './publicDevelopmentWorkbenchFacts'
import type { CurrentGameDataRuntimeSelection } from '../gameDataPacks/runtimeSelection'

type Port = WorkerPort & { requests: BrowserCalculationQueryRequest[]; terminated: boolean }

function reply(worker: Port, result: unknown, receive = worker.onmessage) {
  const request = worker.requests.at(-1)
  if (request?.kind !== 'query') throw new Error('Expected an active query')
  receive?.({
    data: {
      protocolVersion: browserCalculationQueryProtocolVersion,
      requestId: request.requestId,
      status: 'succeeded',
      result,
    },
  } as MessageEvent)
}

function fixture(accountId: string) {
  const { input, contractVersion, capturedAt } = query('synthetic')
  input.warehouse.accountId = accountId
  if (input.warehouse.account) input.warehouse.account.id = accountId
  const selection = {
    agentId: 'agent-piper',
    requestedPlanId: null,
    candidateRank: null,
    candidateLoadoutFingerprint: null,
  }
  const request = { contractVersion, input, operationId: 'same-target' }
  const directory = { ...request, kind: 'development_directory_facts' as const }
  const detail = { ...request, selection, kind: 'development_workbench_facts' as const }
  const authority = 'not_evaluated'
  const sessionId = 'session-' + accountId
  const personal = { ...request, capturedAt, sessionId, kind: 'personal_development_open' as const }
  return {
    directory,
    detail,
    personal,
    directoryResult: {
      authority,
      accountId,
      contract: 'soda-development-directory-facts/v1',
      inputFingerprint: developmentDirectoryFactsFingerprint(directory),
      decisions: [],
    },
    detailResult: {
      authority,
      accountId,
      contract: 'soda-development-workbench-facts/v1',
      inputFingerprint: developmentWorkbenchFactsFingerprint(detail),
      selection,
    },
    session: {
      accountId,
      sessionId,
      capturedAt,
      contract: 'soda-personal-development-session/v1',
      inputFingerprint: personalDevelopmentInputFingerprint(input),
    },
  }
}

export function registerDevelopmentLifecycleCases(
  Worker: new () => Port,
  runtime: CurrentGameDataRuntimeSelection,
) {
  for (const resultProjection of ['local', 'public-development'] as const) {
    describe('development task ownership ' + resultProjection, () => {
      function create() {
        vi.useFakeTimers()
        const facts: Port[] = []
        const personal: Port[] = []
        const start = (workers: Port[]) => {
          const worker = new Worker()
          workers.push(worker)
          return worker
        }
        const client = createBrowserCalculationQueryClient({
          resultProjection,
          createFactsWorker: () => start(facts),
          createPersonalWorker: () => start(personal),
          readRuntimeSelection: async () => runtime,
        })
        return { client, facts, personal }
      }

      it('cancels only the leaving account and keeps the original deadline of a queued detail', async () => {
        const { client, facts } = create()
        const old = createAccountCalculationScope(client, { accountId: 'old' })
        const leave = old.activate()
        const previous = fixture('old')
        const next = fixture('new')
        const oldDetail = old.client.queryDevelopmentWorkbenchFacts!(previous.detail)
        const cancelled = expect(oldDetail).rejects.toMatchObject({ name: 'AbortError' })
        await vi.advanceTimersByTimeAsync(1)
        const current = createAccountCalculationScope(client, { accountId: 'new' }).client
        const pending = current.queryDevelopmentWorkbenchFacts!(next.detail)
        const expired = expect(pending).rejects.toMatchObject({
          name: 'BrowserCalculationTimeoutError',
        })
        await vi.advanceTimersByTimeAsync(90_000)
        leave()
        await cancelled
        await vi.advanceTimersByTimeAsync(30_000)
        await expired
        expect(facts[1]!.terminated).toBe(true)
        old.activate()
        const retry = old.client.queryDevelopmentWorkbenchFacts!(previous.detail)
        await vi.advanceTimersByTimeAsync(0)
        reply(facts[2]!, previous.detailResult)
        expect(await retry).toEqual(previous.detailResult)
        expect(vi.getTimerCount()).toBe(0)
      })

      it.each(['abort', 'timeout', 'switch'])(
        'retains the next facts request after %s',
        async (action) => {
          const { client, facts } = create()
          const scope = createAccountCalculationScope(client, { accountId: 'old' })
          const leave = scope.activate()
          const previous = fixture('old')
          const next = fixture('new')
          const controller = new AbortController()
          const old = scope.client.queryDevelopmentDirectoryFacts!(previous.directory, {
            signal: controller.signal,
          })
          const rejected = expect(old).rejects.toMatchObject({
            name: action === 'timeout' ? 'BrowserCalculationTimeoutError' : 'AbortError',
          })
          await vi.advanceTimersByTimeAsync(1)
          const stale = facts[0]!.onmessage
          const current = createAccountCalculationScope(client, { accountId: 'new' }).client
          const detail = current.queryDevelopmentWorkbenchFacts!(next.detail).catch(
            (error) => error,
          )
          const directory = current.queryDevelopmentDirectoryFacts!(next.directory).catch(
            (error) => error,
          )
          if (action === 'switch') leave()
          else if (action === 'abort') controller.abort()
          else await vi.advanceTimersByTimeAsync(119_999)
          await vi.advanceTimersByTimeAsync(0)
          expect(facts[0]!.terminated).toBe(true)
          await rejected
          expect(facts).toHaveLength(2)
          reply(facts[0]!, previous.directoryResult, stale)
          reply(facts[1]!, next.detailResult)
          expect(await detail).toEqual(next.detailResult)
          await vi.advanceTimersByTimeAsync(0)
          reply(facts[1]!, next.directoryResult)
          expect(await directory).toEqual(next.directoryResult)
          expect(vi.getTimerCount()).toBe(0)
        },
      )

      it.each(['abort', 'timeout', 'switch'])(
        'opens a queued personal session after %s',
        async (action) => {
          const { client, personal } = create()
          const scope = createAccountCalculationScope(client, { accountId: 'old' })
          const leave = scope.activate()
          const previous = fixture('old')
          const next = fixture('new')
          const open = scope.client.openPersonalDevelopmentSession!(previous.personal)
          await vi.advanceTimersByTimeAsync(0)
          reply(personal[0]!, previous.session)
          const session = await open
          const controller = new AbortController()
          const solve = scope.client.queryPersonalDevelopmentCandidates!(
            {
              kind: 'personal_development_candidates',
              operationId: 'solve',
              contractVersion: previous.personal.contractVersion,
              sessionId: session.sessionId,
              accountId: session.accountId,
              agentId: 'agent-piper',
              inputFingerprint: session.inputFingerprint,
              mode: 'compare',
            },
            { signal: controller.signal },
          )
          const rejected = expect(solve).rejects.toMatchObject({
            name: action === 'timeout' ? 'BrowserCalculationTimeoutError' : 'AbortError',
          })
          await vi.advanceTimersByTimeAsync(1)
          const current = createAccountCalculationScope(client, { accountId: 'new' }).client
          const opening = current.openPersonalDevelopmentSession!(next.personal).catch(
            (error) => error,
          )
          const stale = personal[0]!.onmessage
          if (action === 'switch') leave()
          else if (action === 'abort') controller.abort()
          else await vi.advanceTimersByTimeAsync(119_999)
          await vi.advanceTimersByTimeAsync(0)
          await rejected
          expect(personal[0]!.terminated).toBe(true)
          expect(personal).toHaveLength(2)
          reply(personal[0]!, previous.session, stale)
          reply(personal[1]!, next.session)
          expect(await opening).toEqual(next.session)
          expect(client.hasPersonalDevelopmentSession!(session.sessionId)).toBe(false)
          expect(current.hasPersonalDevelopmentSession!(next.session.sessionId)).toBe(true)
          expect(vi.getTimerCount()).toBe(0)
        },
      )
    })
  }
}
