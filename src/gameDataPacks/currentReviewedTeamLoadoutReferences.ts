import reviews from './data/reviewed-team-loadout-references.3.4.json'
import scores from './generated/graduated-team-scores.v1.json'

const evidenceByPlay = new Map(scores.rows.map((row) => [row.playId, row]))
const defaultPlayByTeam = new Map((scores.defaultPlays ?? []).map((row) => [row.members, row.playId]))
const referencesByPlay = new Map(
  reviews.entries
    .filter((entry) => {
      const rated = evidenceByPlay.get(entry.playId)
      return (
        reviews.gameVersion === scores.gameVersion &&
        rated?.members === entry.members &&
        rated.evidence === entry.evidence
      )
    })
    .map((entry) => [entry.playId, entry]),
)

export function findReviewedTeamLoadoutReference(
  memberIds: readonly string[],
  playId?: string | null,
) {
  const team = [...memberIds].sort().join('|')
  const resolvedPlayId = playId === undefined ? defaultPlayByTeam.get(team) : playId
  const entry = resolvedPlayId ? referencesByPlay.get(resolvedPlayId) : undefined
  return entry?.members === team ? entry : undefined
}
