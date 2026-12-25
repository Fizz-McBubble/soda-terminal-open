import contract from '../scanner/scanFeedback.contract.json' with { type: 'json' }

const rules = contract.assetQuickRead

// Missing groups are valid on older bridges. A supplied group belongs only to
// a blocked result, never to a successful, cancelled or unrelated operation.
export function validCandidateJob(job) {
  const group = job.diagnostics?.candidateIssueGroup
  if (group === undefined) return true
  const { candidateIssueCount: count, candidateStatus } = job.diagnostics
  return (
    job.state === 'error' &&
    job.phase === 'validation' &&
    job.code === 'candidate_validation_issues' &&
    job.candidateAvailable === false &&
    candidateStatus === 'validation_failed' &&
    Number.isSafeInteger(count) &&
    count >= (group === 'multiple' ? 2 : 1) &&
    count <= rules.evidenceLimits.candidateIssueCount &&
    rules.evidenceEnums.candidateIssueGroup.includes(group)
  )
}

export function validCandidateReport({ stage, outcome, code, evidence }) {
  if (evidence.candidateIssueGroup === undefined) return true
  return (
    stage === 'result' &&
    outcome === 'failed' &&
    validCandidateJob({
      state: evidence.jobState,
      phase: evidence.jobPhase,
      candidateAvailable: evidence.candidateAvailable,
      code,
      diagnostics: evidence,
    })
  )
}
