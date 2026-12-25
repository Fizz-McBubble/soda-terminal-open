export function validCandidateJob(job: {
  state: string
  phase: string
  code?: string | null
  candidateAvailable: boolean
  diagnostics?: {
    candidateStatus?: string
    candidateIssueCount?: number
    candidateIssueGroup?: string
  } | null
}): boolean

export function validCandidateReport(report: {
  stage: string
  outcome: string
  code: string
  evidence: Record<string, unknown>
}): boolean
