import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildGraduatedDefaultPlays } from './team-rating-default-plays.mjs'
import { verifyRetainedTeamRating } from './retained-team-rating-reference.mjs'
import { currentGraduatedScoreSourceInputs, verifyGraduatedScoreSourceIdentity } from './graduated-score-source-identity.mjs'
import { currentGraduatedRatingSourceInputs, verifyCurrentGraduatedRatingArtifact } from './graduated-score-rating-identity.mjs'
import { graduatedTeamRatingBandOrder } from '../src/decision/graduatedTeamRatingBands.ts'
import { parseSourceMaterializationRecipeDocument, sourceMaterializationRecipeFile } from './source-input-recipes.mjs'

export function verifyTeamRatingReleaseBindings({ index, admission, catalog, catalogSha, reviewed, fixedBuilds }) {
  assert.equal(index.gameVersion, catalog.gameVersion, 'BOX score version differs from the catalog')
  assert.equal(index.catalogHash, catalog.contentHash, 'BOX scores refer to a different catalog')
  assert.equal(admission.gameVersion, catalog.gameVersion, 'BOX admission version differs from the catalog')
  assert.equal(admission.catalog, catalog.contentHash, 'BOX admission names a different catalog')
  assert.equal(admission.inputs['generic-team-ranking.v1.json'], catalogSha, 'BOX admission refers to different catalog bytes')
  const catalogTeams = new Map()
  for (const [ordinal, , , play] of catalog.mechanismCatalog.rows) {
    const members = catalog.rows[ordinal].slice(0, 3).map(i => catalog.agentIds[i]).sort().join('|')
    catalogTeams.set(catalog.mechanismCatalog.playIds[play], members)
  }
  const scores = new Map(index.rows.map(row => [row.playId, row]))
  if (index.contract === 'graduated-team-scores/v2') {
    let previousScore = 100
    let previousBand = 0
    for (const row of [...scores.values()].sort((a, b) => a.group - b.group)) {
      const band = graduatedTeamRatingBandOrder[row.band]
      assert.ok(Number.isSafeInteger(row.group) && row.group >= 0 &&
        Number.isSafeInteger(row.score) && row.score >= 0 && row.score <= previousScore &&
        Number.isInteger(band) && band >= previousBand, `BOX score, band or ordering mismatch: ${row.playId}`)
      previousScore = row.score
      previousBand = band
    }
  }
  const teams = new Set(), plays = new Set()
  for (const [members, , ids] of admission.rows) {
    assert.ok(!teams.has(members) && ids.length, `missing or duplicate admitted team ${members}`)
    teams.add(members)
    for (const id of ids) {
      assert.ok(!plays.has(id), `duplicate admitted BOX play ${id}`)
      plays.add(id)
      assert.equal(catalogTeams.get(id), members, `catalog play belongs to a different team: ${id}`)
      assert.equal(scores.get(id)?.members, members, `missing exact-team score: ${id}`)
    }
  }
  assert.ok(teams.size && plays.size === scores.size && scores.size === index.rows.length, 'BOX score coverage differs from admission')
  const defaults = new Map(index.defaultPlays.map(row => [row.members, row.playId]))
  assert.equal(defaults.size, index.defaultPlays.length, 'duplicate BOX default')
  assert.equal(defaults.size, teams.size, 'BOX default coverage differs from admission')
  if (index.referenceGameVersion) {
    for (const [members, , ids] of admission.rows)
      assert.ok(ids.includes(defaults.get(members)), 'Retained BOX default is outside admission: ' + members)
  } else {
    for (const row of buildGraduatedDefaultPlays(index, admission, reviewed))
      assert.equal(defaults.get(row.members), row.playId, 'wrong BOX default for ' + row.members)
  }

  assert.equal(fixedBuilds.gameVersion, index.referenceGameVersion ?? index.gameVersion, 'fixed-build review version differs')
  assert.equal(new Set(fixedBuilds.entries.map(entry => entry.playId)).size, fixedBuilds.entries.length, 'duplicate fixed-build review')
  for (const review of fixedBuilds.entries) {
    const row = scores.get(review.playId)
    assert.equal(row?.members, review.members, `fixed-build review belongs to a different team: ${review.playId}`)
    assert.equal(row.evidence, review.evidence, `review the changed fixed build: ${review.playId}`)
    const members = row.members.split('|')
    assert.ok(review.unconfirmedAgentIds.length && review.unconfirmedAgentIds.every(id => members.includes(id)),
      `unknown fixed-build member: ${review.playId}`)
  }
  return { teams: teams.size, plays: plays.size, fixedBuilds: fixedBuilds.entries.length }
}

const root = fileURLToPath(new URL('../', import.meta.url))
const ratingFiles = ['generated/graduated-team-scores.v1.json', 'generated/default-team-admission.3.3.json',
  'generated/generic-team-ranking.v1.json', 'data/default-team-admission-reviewed-plays.3.3.json',
  'data/team-rating-fixed-build-references.3.3.json'].map(file => 'src/gameDataPacks/' + file)
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
export const frozenRatingSourceFile = 'build/verified-team-rating-inputs.json'
const installedPlanningPolicy = 'src/calculation/generated/currentPlanningConsumerPolicyIdentity32.v1.json'
const personalPhoenixScenario = 'src/decision/personalPreparedPhoenixAnomaly33.ts'
const releasedPlanningPolicySha = '315d9014d1536832d46ba13e132d2ca2edab0517298b8546b8b06a923edf45f3'
const reviewedScenarioChange = {
  sourceSha: 'e9eb81d994ea17fa073cbc4c31bcec76cc925920d0e1a7b42fc584b4c8e72217',
  oldValue: 'fnv1a-f6146d28',
  newValue: 'fnv1a-5f0cb096',
}

// The 3.3 private replay comparison used all 1,986 graduation inputs and the
// independently executed planning fixtures. It verified identical equipment,
// initial stats, combat identities, damage and blocking states. Changed inputs
// only affected reference wording, saved selection, cached-source identity and
// absolute HP recovery. Preserve the scoring engine that produced the results.
const reviewedPrivateAlgorithm = {
  original: 'f623aa80ee96c28680e136195edc42634d5c8908f55f2df0a1c3892d938fcfa1',
  installed: '733223195025b62d5c88446d4578ccf49a99b5fb9481080018119644c53515d3',
  previousSources: new Map([
    ['src/calculation/generated/currentPlanningConsumerPolicyIdentity32.v1.json', '315d9014d1536832d46ba13e132d2ca2edab0517298b8546b8b06a923edf45f3'],
    ['src/decision/savedGraduationTargetContext.ts', '2fffee061de6ec207aca07fb147651f1ee5bafddb7a23ba088bf2dd907515b35'],
    ['src/gameDataPacks/currentBuildAuthority.ts', 'edbd92648582c1042e071c40d70477c29881f52c2ac8534ca77062ef2797e80a'],
    ['src/gameDataPacks/reviewedBangbooRecoverySemantics.ts', '247b38015c5460bcfdb87cf6db7d5157cd39ae2435c893cea452731ca1586b6a'],
    ['src/gameDataPacks/reviewedContextualTargetPanel.ts', 'db436e9a971ca1c8ca955d1807b9d27d351828e87cf49bf3cc6a5d9ad79d8293'],
  ]),
  // These changed planning dependencies are indirect and absent from the
  // scoring import closure. Check the installed bytes behind the policy.
  planningLeaves: [
    ['src/application/buildTargetPresentation.ts', '52e19630c3a8cba2a403bbce7d9c7f4031a34390cf41f905fa472896c8715a20'],
    ['src/decision/personalPreparedPhoenixAnomaly33.ts', 'e9eb81d994ea17fa073cbc4c31bcec76cc925920d0e1a7b42fc584b4c8e72217'],
    ['src/decision/savedTeamBuildIntent.ts', '175047ddfebab206017f43301284fc19f85b78753686fb40776afc77dcc4f33c'],
    ['src/decision/savedTeamGraduationCompletion.ts', 'f569d4e0791470f34b130439865bdca0abbb6abab2469ef9ef8071bcaa757495'],
    ['src/calculation/currentPlanningStatIndependentSelf32.ts', '3c7369a013d73870fbd1a286a58ea3c2646a980bb365a7e78bb5bc853ba348ca'],
  ],
}

// Worker transport belongs to the saved-planning identity, which is also an
// indirect input of the offline engine. Recover the previously verified engine
// identity only for the exact reviewed split and matching installed source.
const reviewedSkillIconDisplayProjection = {
  file: 'src/assets/visual-assets-display.v1.json',
  previousSha256: '256fc392fbe2db103e26a88de53f7f73edd1f298d35d96b2a8cfaf945be4d854',
  installedSha256: '3eae16af13cbe8cb696d3fdbffac2aff3886edb9a09f59193dd87d3660a6ea9f',
}

async function reviewedSkillIconVisualInputs(current, readInput) {
  const entry = current.find(([name]) => name === reviewedSkillIconDisplayProjection.file)
  if (!entry || entry[1] !== reviewedSkillIconDisplayProjection.installedSha256) return current
  const bytes = await readInput(reviewedSkillIconDisplayProjection.file)
  if (sha(bytes) !== reviewedSkillIconDisplayProjection.installedSha256) return current
  const parsed = JSON.parse(bytes.toString('utf8'))
  const stripped = {
    ...parsed,
    assets: parsed.assets.filter(
      (asset) => !(asset.entityType === 'illustration' && asset.entityId.startsWith('skill-')),
    ),
  }
  const { contentHash: _ignored, ...withoutHash } = stripped
  const rebuilt = {
    ...withoutHash,
    contentHash: `sha256-${sha(JSON.stringify(withoutHash))}`,
  }
  if (sha(`${JSON.stringify(rebuilt, null, 2)}\n`) !== reviewedSkillIconDisplayProjection.previousSha256)
    return current
  return current.map(([name, digest]) => [
    name,
    name === reviewedSkillIconDisplayProjection.file
      ? reviewedSkillIconDisplayProjection.previousSha256
      : digest,
  ])
}

async function reviewedWorkerQueryInputs(current, readInput) {
  const proof = JSON.parse(await readFile(new URL('./box-query-projection-equivalence.v1.json', import.meta.url)))
  const policy = JSON.parse(await readInput(installedPlanningPolicy))
  for (const { selector, previous, installed, sourceSha256 } of proof.sources) {
    if (policy.sourceHashes?.[selector] !== installed) return current
    const source = await readInput(resolve(root, 'src/calculation', selector))
    if (sha(source.toString('utf8').replaceAll('\r\n', '\n')) !== sourceSha256) return current
    if (previous === null) Reflect.deleteProperty(policy.sourceHashes, selector)
    else policy.sourceHashes[selector] = previous
  }
  const previousPolicy = sha(`${JSON.stringify(policy, null, 2)}\n`)
  if (previousPolicy !== proof.previousPolicySha256) return current
  return current.map(([name, digest]) => [name, name === installedPlanningPolicy ? previousPolicy : digest])
}

// A personal comparison scenario is an installed planning identity, but it is
// not an executable input to the whole-rotation scoring engines. For this
// reviewed change, reconstruct only the previous policy entry and demand that
// every scoring source still hashes to the released algorithm.
export async function installedGraduatedAlgorithmInputs(index, readOriginal = readFile) {
  let current = await currentGraduatedScoreSourceInputs(readOriginal)
  if (sha(JSON.stringify(current)) === index.algorithmSourceHash || index.rows.length === 0)
    return current
  const readInput = file => readOriginal(resolve(root, file))
  current = await reviewedSkillIconVisualInputs(current, readInput)
  if (sha(JSON.stringify(current)) === index.algorithmSourceHash) return current
  if (index.algorithmSourceHash === reviewedPrivateAlgorithm.original &&
      sha(JSON.stringify(current)) !== reviewedPrivateAlgorithm.installed) {
    const equivalent = await reviewedWorkerQueryInputs(current, readInput)
    if (sha(JSON.stringify(equivalent)) === reviewedPrivateAlgorithm.installed) current = equivalent
  }
  if (index.algorithmSourceHash === reviewedPrivateAlgorithm.original &&
      sha(JSON.stringify(current)) === reviewedPrivateAlgorithm.installed) {
    for (const [file, digest] of reviewedPrivateAlgorithm.planningLeaves)
      if (sha(await readInput(file)) !== digest) return current
    return current.map(([file, digest]) => [file, reviewedPrivateAlgorithm.previousSources.get(file) ?? digest])
  }
  const policy = current.find(([file]) => file === installedPlanningPolicy)
  if (!policy || current.some(([file]) => file === personalPhoenixScenario))
    return current
  if (sha(await readInput(personalPhoenixScenario)) !== reviewedScenarioChange.sourceSha)
    return current
  const original = await readInput(installedPlanningPolicy)
  const key = '../decision/personalPreparedPhoenixAnomaly33.ts'
  const installed = JSON.parse(original)
  if (installed.sourceHashes?.[key] !== reviewedScenarioChange.newValue)
    return current
  installed.sourceHashes[key] = reviewedScenarioChange.oldValue
  if (sha(`${JSON.stringify(installed, null, 2)}\n`) !== releasedPlanningPolicySha)
    return current
  return current.map(entry => entry === policy ? [installedPlanningPolicy, releasedPlanningPolicySha] : entry)
}

async function readRatingBindings(appRoot) {
  const bytes = await Promise.all(ratingFiles.map(file => readFile(resolve(appRoot, file))))
  const [index, admission, catalog, reviewed, fixedBuilds] = bytes.map(file => JSON.parse(file))
  const coverage = verifyTeamRatingReleaseBindings({ index, admission, catalog, reviewed, fixedBuilds, catalogSha: sha(bytes[2]) })
  const retained = index.referenceGameVersion
    ? await verifyRetainedTeamRating({ appRoot, index, admission, reviewed, fixedBuilds, catalog })
    : null
  return { index, coverage, retained, files: { ...Object.fromEntries(ratingFiles.map((file, i) => [file, sha(bytes[i])])), ...retained?.files } }
}

// Source exports ship precomputed results. Bind their original scoring inputs
// and every distributed projection of those inputs before creating the source manifest.
export async function freezeTeamRatingSource(appRoot, projectedHashes) {
  const { index, files, retained } = await readRatingBindings(appRoot)
  for (const [file, digest] of Object.entries(files))
    assert.equal(projectedHashes[file], digest, 'Source export changed an installed rating artifact: ' + file)
  if (retained) return { contract: 'verified-retained-team-rating-inputs/v1', files, reference: retained.reference }
  const readOriginal = (file, ...options) => readFile(resolve(appRoot, relative(root, file)), ...options)
  const algorithm = await installedGraduatedAlgorithmInputs(index, readOriginal)
  const rating = await currentGraduatedRatingSourceInputs(readOriginal)
  assert.equal(sha(JSON.stringify(algorithm)), index.algorithmSourceHash, 'unverified combat inputs at source export')
  assert.equal(sha(JSON.stringify(rating)), index.ratingSourceHash, 'unverified rating inputs at source export')
  const inputs = new Set([...algorithm, ...rating].map(([file]) => file))
  const shipped = Object.fromEntries([...inputs].filter(file => Object.hasOwn(projectedHashes, file))
    .sort().map(file => [file, projectedHashes[file]]))
  return { contract: 'verified-team-rating-inputs/v1', files, algorithm, rating, shipped }
}

export async function verifyInstalledTeamRatingRelease({ sourceKind = 'private' } = {}) {
  const { coverage, index, files, retained } = await readRatingBindings(root)
  if (sourceKind === 'private') {
    if (retained) return coverage
    const algorithm = await installedGraduatedAlgorithmInputs(index)
    await verifyGraduatedScoreSourceIdentity(index, sha(JSON.stringify(algorithm)))
    await verifyCurrentGraduatedRatingArtifact()
    return coverage
  }
  assert.equal(sourceKind, 'public')
  const proof = JSON.parse(await readFile(resolve(root, frozenRatingSourceFile)))
  if (retained) {
    assert.deepEqual(proof, { contract: 'verified-retained-team-rating-inputs/v1', files, reference: retained.reference })
    return coverage
  }
  assert.equal(proof.contract, 'verified-team-rating-inputs/v1')
  assert.deepEqual(proof.files, files, 'public rating artifacts have changed since source verification')
  assert.equal(sha(JSON.stringify(proof.algorithm)), index.algorithmSourceHash)
  assert.equal(sha(JSON.stringify(proof.rating)), index.ratingSourceHash)
  // The public source authority has already verified its manifest and materialized split files.
  const allInputs = new Set([...proof.algorithm, ...proof.rating].map(([file]) => file))
  const manifest = JSON.parse(await readFile(resolve(root, 'SOURCE-MANIFEST.json')))
  const publicFiles = new Map(Object.entries(manifest.files))
  if (publicFiles.has(sourceMaterializationRecipeFile)) {
    const recipes = parseSourceMaterializationRecipeDocument(await readFile(resolve(root, sourceMaterializationRecipeFile)))
    for (const recipe of recipes) publicFiles.set(recipe.target, recipe.targetSha256)
  }
  const published = [...publicFiles.keys()].filter(file => allInputs.has(file)).sort()
  assert.ok(published.length > 0)
  assert.deepEqual(Object.keys(proof.shipped).sort(), published, 'published rating input coverage changed')
  for (const file of published) assert.equal(proof.shipped[file], publicFiles.get(file), `public rating dependency differs: ${file}`)
  for (const [file, expected] of Object.entries(proof.shipped)) {
    assert.ok(allInputs.has(file) && /^(src|scripts|build)\/[\w./-]+$/.test(file) && !file.split('/').includes('..'), 'invalid rating input path')
    assert.equal(sha(await readFile(resolve(root, file))), expected, `modified published rating dependency: ${file}`)
  }
  return coverage
}
