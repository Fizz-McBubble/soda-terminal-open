import { calculationQueryContractVersion } from './calculationQueryContract'
import type { BrowserCalculationQueryRequest } from './browserCalculationQueryProtocol'

type Query = Extract<BrowserCalculationQueryRequest, { kind: 'query' }>
type FactsQuery = Extract<
  Query['query'],
  { kind: 'development_directory_facts' | 'development_workbench_facts' }
>

/** Both transports read the same facts and use the same public projection. */
export async function projectBrowserDevelopmentFacts(
  query: FactsQuery,
  resultProjection: Query['resultProjection'],
) {
  if (resultProjection !== 'local' && resultProjection !== 'public-development')
    throw new Error('当前构建不支持个人事实结果。')
  if (query.contractVersion !== calculationQueryContractVersion || !query.operationId)
    throw new Error('个人事实请求格式无效。')
  // Resolve the wire projection concurrently with the requested producer. Do not load
  // the workbench producer for a directory-only visit or the public transport for local reads.
  const transport =
    resultProjection === 'public-development'
      ? import('./publicPersonalDevelopmentTransport')
      : undefined
  if (query.kind === 'development_directory_facts') {
    const [{ projectDevelopmentDirectoryFacts }, wire] = await Promise.all([
      import('./developmentDirectoryFactsProjection'),
      transport,
    ])
    const result = projectDevelopmentDirectoryFacts(query)
    return wire ? wire.projectPublicDirectoryFacts(result) : result
  }
  const [{ projectDevelopmentWorkbenchFacts }, wire] = await Promise.all([
    import('./developmentWorkbenchFactsProjection'),
    transport,
  ])
  const result = projectDevelopmentWorkbenchFacts(query)
  return wire ? wire.projectPublicDevelopmentFacts(result) : result
}
