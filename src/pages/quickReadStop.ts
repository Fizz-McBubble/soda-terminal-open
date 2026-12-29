import type { AssetBridgeJob } from '../assetQuickRead/bridgeClient'
import { AssetQuickReadRequestError } from '../assetQuickRead/diagnostics'
import { assetQuickReadJobActive, type Bridge } from './assetQuickReadControllerContract'

export class ForeignStopResponse extends AssetQuickReadRequestError {}

// A cancellation can race with completion or with a late worker exit.
// Never request results here, even when the service has a candidate.
export async function confirmQuickReadStop(
  client: Pick<Bridge, 'cancel' | 'status'>,
  owned: AssetBridgeJob,
  current: () => boolean,
) {
  let reply = await client.cancel(owned.jobId).catch((failure: unknown) => {
    if (
      failure instanceof AssetQuickReadRequestError &&
      failure.diagnosticCode === 'cancel_pending'
    )
      return null
    throw failure
  })
  for (let attempt = 0; current(); attempt++) {
    if (reply) {
      if (reply.jobId !== owned.jobId || reply.targetAccountId !== owned.targetAccountId)
        throw new ForeignStopResponse('cancel_handler_unavailable', 'Mismatched stop response')
      if (!assetQuickReadJobActive(reply)) return reply
    }
    if (attempt === 4) throw new AssetQuickReadRequestError('cancel_pending', 'Stop unconfirmed')
    await new Promise((resolve) => setTimeout(resolve, 500))
    if (!current()) return null
    reply = await client.status(owned.jobId)
  }
  return null
}

export function stoppedReadView(reply: AssetBridgeJob, isEn: boolean) {
  if (reply.state === 'received')
    return {
      state: 'idle' as const,
      message: isEn
        ? 'The read finished before it could be stopped. Nothing was imported.'
        : '读取在停止前已完成，本次结果未导入。',
    }
  return {
    state: reply.state,
    message:
      reply.state === 'error'
        ? isEn
          ? 'The tool ended this read with an error. Nothing was imported.'
          : '工具已结束本次读取，发生错误，未导入。'
        : '',
  }
}
