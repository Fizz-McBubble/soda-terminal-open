import type { CalculationQueryClient } from '../../application/calculationQueryContract'
import { canonicalJson } from '../../application/contentHash'

function sharePendingRead<Query, Result>(send: (query: Query) => Promise<Result>) {
  const pending = new Map<string, Promise<Result>>()
  return (query: Query): Promise<Result> => {
    const key = canonicalJson(query)
    const existing = pending.get(key)
    if (existing) return existing
    const request = Promise.resolve().then(() => send(query))
    pending.set(key, request)
    const release = () => {
      if (pending.get(key) === request) pending.delete(key)
    }
    void request.then(release, release)
    return request
  }
}

/** Share identical in-flight reads within the saved-plan page. */
export function savedPlanReplayQueryClient(client: CalculationQueryClient): CalculationQueryClient {
  return {
    ...client,
    querySavedTeamSolutionComponents: sharePendingRead((query) =>
      client.querySavedTeamSolutionComponents(query),
    ),
    querySavedTeamPlanReplay: sharePendingRead((query) => client.querySavedTeamPlanReplay(query)),
    queryTeamRoutePresentation: sharePendingRead((query) =>
      client.queryTeamRoutePresentation(query),
    ),
    ...(typeof client.queryTeamOverviewPresentation === 'function'
      ? {
          queryTeamOverviewPresentation: sharePendingRead(
            client.queryTeamOverviewPresentation.bind(client),
          ),
        }
      : {}),
  }
}
