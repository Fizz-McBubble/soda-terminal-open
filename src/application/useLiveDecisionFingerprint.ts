import { useMemo } from 'react'
import type {
  AccountDecisionQueryInput,
  AccountDecisionRun,
  CalculationQueryClient,
} from './calculationQueryContract'

/** Compare change-detection identities in one domain, then retain the issued core identity. */
export function useLiveDecisionFingerprint(
  client: CalculationQueryClient,
  run: AccountDecisionRun | null,
  input: AccountDecisionQueryInput | null | undefined,
) {
  const observed = useMemo(
    () => (input?.warehouse.accountId ? client.fingerprintAccountDecisionInput(input) : null),
    [client, input],
  )
  const separateCapture = run?.input !== input ? run?.input : null
  const captured = useMemo(
    () => (separateCapture ? client.fingerprintAccountDecisionInput(separateCapture) : null),
    [client, separateCapture],
  )
  if (run && observed !== null && (!separateCapture || observed === captured))
    return run.inputFingerprint
  return observed
}
