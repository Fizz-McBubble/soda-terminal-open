import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

export const retainedRatingPinFile = 'build/retained-box-rating-reference.json'
const equalResultsFile = 'src/gameDataPacks/data/team-rating-reviewed-equal-results.3.3.json'
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const digest = value => sha(JSON.stringify(value))

/** Retain the released observations verbatim while adopting a newer catalogue. */
export async function verifyRetainedTeamRating({ appRoot, index, admission, reviewed, fixedBuilds, catalog }) {
  assert.equal(index.referenceGameVersion, '3.3')
  assert.equal(catalog.gameVersion, '3.4')
  const [pinBytes, equalBytes] = await Promise.all([retainedRatingPinFile, equalResultsFile].map(file => readFile(resolve(appRoot, file))))
  assert.equal(sha(pinBytes), '4a14ff098401f59caf77f2b89dc12051eedb4e316692f7295354331261aae49c', 'Retained public source pin changed')
  const pin = JSON.parse(pinBytes)
  assert.equal(pin.gameVersion, index.referenceGameVersion)
  assert.equal(pin.commit, '3a39fa51fad4b825bb58d299ba7b3159fe543829')
  const { referenceGameVersion, ...originalScore } = index
  originalScore.gameVersion = referenceGameVersion
  originalScore.catalogHash = pin.catalog
  const originalAdmission = {
    ...admission,
    gameVersion: referenceGameVersion,
    catalog: pin.catalog,
    inputs: {
      ...admission.inputs,
      'generic-team-ranking.v1.json': pin.catalogInputs[0],
      'current31-team-intrinsic-index.v1.json': pin.catalogInputs[1],
    },
  }
  const original = { score: originalScore, admission: originalAdmission, selection: reviewed, fixed: fixedBuilds, equal: JSON.parse(equalBytes) }
  for (const [key, value] of Object.entries(original))
    assert.equal(digest(value), pin[key], 'Retained rating differs from the published 3.3 source: ' + key)
  return { reference: { commit: pin.commit, gameVersion: pin.gameVersion },
    files: { [retainedRatingPinFile]: sha(pinBytes), [equalResultsFile]: sha(equalBytes) } }
}
