#!/usr/bin/env node
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { communityTests } from './community-test-manifest.mjs'
import { communityTestShardCount, planCommunityTestShards } from './community-test-shards.mjs'
import { runAlgorithmQualityTests } from './run-algorithm-quality-tests.mjs'
import {
  resolveBuildStorage,
  prepareDerivedTemporaryEnvironment,
  enterDerivedTemporaryEnvironment,
} from './derived-build-storage.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

/** Use the exported candidate's exact configuration before spending a remote CI run. */
export function runCommunityPreflight({
  candidate = root,
  tests = [],
  execute = spawnSync,
  exists = existsSync,
  environment = prepareDerivedTemporaryEnvironment,
} = {}) {
  if (!exists(resolve(candidate, 'SOURCE-MANIFEST.json')))
    throw new Error('community_preflight_requires_exported_candidate')
  const selected = [
    ...new Set(tests.length ? [...tests, 'src/scanner/versionConsistencyAudit.test.ts'] : []),
  ]
  if (selected.some((file) => !communityTests.includes(file)))
    throw new Error('community_preflight_requires_named_community_tests')
  const env = {
    ...environment('community-preflight', candidate),
    VITE_SODA_PUBLIC_BUILD: 'false',
    VITE_SODA_COMMUNITY_BUILD: 'true',
  }
  const steps = [
    ['scripts/source-manifest.mjs', '--check'],
    ['scripts/cli/check-version-hardcoding.mjs'],
    ['scripts/generate-box-startup-indexes.mjs', '--check'],
    ['scripts/test-community.mjs', '--runtime-check'],
    ['node_modules/typescript/bin/tsc', '--noEmit', '--project', 'tsconfig.json'],
    ...(selected.length
      ? [['node_modules/vitest/vitest.mjs', 'run', '--config', 'vite.config.ts', ...selected]]
      : []),
  ]
  for (const args of steps) {
    const result = execute(process.execPath, args, {
      cwd: candidate,
      env,
      stdio: 'inherit',
      windowsHide: true,
    })
    if (result.status !== 0) return result.status ?? 1
  }
  console.log(
    JSON.stringify({ scope: 'community-preflight', namedTests: selected, releaseGate: false }),
  )
  return 0
}

/** Check the installed generated consumers before spending a full remote test run. */
export async function checkCommunityRuntime(
  candidate = root,
  { loadModule = null, createServer: customCreateServer = null } = {},
) {
  let server = null
  const resolveModule = async (specifier) => {
    if (loadModule) return loadModule(specifier)
    if (!server) {
      const { createServer } = customCreateServer
        ? { createServer: customCreateServer }
        : await import('vite')
      server = await createServer({
        root: candidate,
        server: { middlewareMode: true, hmr: false, watch: null },
        appType: 'custom',
      })
    }
    return server.ssrLoadModule(specifier)
  }
  try {
    const { current31TeamIntrinsicIndexStatus: index, lookupCurrent31TeamIntrinsicSummary } =
      await resolveModule('/src/decision/current31TeamIntrinsicIndex.ts')
    if (index.status !== 'ready')
      throw new Error(`community_runtime_index_not_ready: ${index.reason}`)
    const namedIndex = lookupCurrent31TeamIntrinsicSummary?.([
      'agent-jane',
      'agent-burnice',
      'agent-caesar',
    ])
    if (!namedIndex || namedIndex.ratingStatus !== 'rated')
      throw new Error('community_runtime_index_not_ready: named team unrated')

    // The legacy regression model is purely diagnostic and must never be treated as production authority.
    const { teamStrengthModelPolicy } = await resolveModule('/src/decision/teamStrengthModel.ts')
    if (!teamStrengthModelPolicy || !teamStrengthModelPolicy.diagnosticOnly)
      throw new Error('community_runtime_diagnostic_model_escaped')

    // Production ranking authority must come from the designated production ranking consumer.
    // Generic recommendations require the adopted coarse/condition method and intact artifact identity.
    const {
      currentGenericTeamRankingStatus: ranking,
      lookupCurrentGenericTeamRanking: lookupCurrentTeamSystemRanking,
    } = await resolveModule('/src/decision/teamGenericRanking.ts')
    const { teamGenericRankingPolicy: method } = await resolveModule(
      '/src/decision/teamGenericRankingMethod.ts',
    )
    if (
      method?.contract !== 'soda-generic-team-ranking/v1' ||
      method.fullTimelineRequired !== false
    )
      throw new Error('community_runtime_team_system_ranking_not_production_eligible')
    if (ranking.status !== 'ready')
      throw new Error(`community_runtime_team_system_ranking_not_ready: ${ranking.reason}`)

    const named = lookupCurrentTeamSystemRanking?.(['agent-jane', 'agent-burnice', 'agent-caesar'])
    if (!named || named.status !== 'ranked' || named.genericOrder?.status !== 'recommended')
      throw new Error('community_runtime_team_system_ranking_unranked')

    console.log(
      JSON.stringify({
        scope: 'community-runtime-preflight',
        index: 'ready',
        ranking: ranking.status,
        namedRank: named.genericOrder.band,
      }),
    )
  } finally {
    if (server) await server.close()
  }
}

function runCommunityTests({ nodeOnly = false, shard } = {}) {
  const storage = resolveBuildStorage(root)
  const testEnvironment = prepareDerivedTemporaryEnvironment('community-test', root)
  let algorithmStatus = 0
  if (!shard) {
    const restoreAlgorithmTemporary = enterDerivedTemporaryEnvironment('community-test')
    try {
      algorithmStatus = runAlgorithmQualityTests()
    } finally {
      restoreAlgorithmTemporary()
    }
    const projectionTests = spawnSync(
      process.execPath,
      [
        '--test',
        resolve(root, 'build/communitySourceProjection.node-test.mjs'),
        resolve(root, 'scripts/source-manifest.test.mjs'),
        resolve(root, 'scripts/public-ci-proof.test.mjs'),
        resolve(root, 'scripts/current-agent-effect-compiler.test.mjs'),
        resolve(root, 'deploy/cloudflare/edge.test.mjs'),
        resolve(root, 'deploy/cloudflare/scan-feedback.test.mjs'),
        resolve(root, 'deploy/cloudflare/asset-feedback.test.mjs'),
        resolve(root, 'deploy/cloudflare/installer-feedback.test.mjs'),
        resolve(root, 'deploy/cloudflare/scanner-installer.test.mjs'),
        resolve(root, 'deploy/cloudflare/asset-quick-read-installer.test.mjs'),
        resolve(root, 'deploy/cloudflare/prepare.test.mjs'),
      ],
      {
        cwd: root,
        env: testEnvironment,
        stdio: 'inherit',
      },
    )
    if (projectionTests.status !== 0) process.exit(projectionTests.status ?? 1)
  }
  if (nodeOnly) process.exit(algorithmStatus)
  const shardMatch = shard ? /^(\d+)\/(\d+)$/u.exec(shard) : null
  const shardFiles = shardMatch
    ? planCommunityTestShards(undefined, undefined, Number(shardMatch[2]))[
        Number(shardMatch[1]) - 1
      ]
    : null
  if (shardFiles) {
    if (shardFiles.length === 0) throw new Error(`Community shard ${shard} is empty`)
    for (const file of shardFiles)
      if (!existsSync(resolve(root, file))) throw new Error(`Missing community test file: ${file}`)
  }
  const result = spawnSync(
    process.execPath,
    [
      resolve(root, 'node_modules/vitest/vitest.mjs'),
      'run',
      '--config',
      'vite.config.ts',
      '--pool',
      'threads',
      '--maxWorkers',
      '1',
      ...(shardFiles ? ['--isolate'] : [...communityTests]),
    ],
    {
      cwd: root,
      env: {
        ...testEnvironment,
        VITE_SODA_PUBLIC_BUILD: 'false',
        VITE_SODA_COMMUNITY_BUILD: 'true',
        SODA_COMMUNITY_VITEST_INCLUDE: shardFiles ? JSON.stringify(shardFiles) : '',
        SODA_DERIVED_ROOT: storage.derivedRoot,
      },
      stdio: 'inherit',
    },
  )
  process.exit((result.status ?? 1) || algorithmStatus)
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const args = process.argv.slice(2)
  if (args[0] === '--preflight') process.exitCode = runCommunityPreflight({ tests: args.slice(1) })
  else if (args.length === 1 && args[0] === '--runtime-check') await checkCommunityRuntime()
  else if (args.length === 1 && args[0] === '--node-only') runCommunityTests({ nodeOnly: true })
  else if (
    args.length === 2 &&
    args[0] === '--vitest-shard' &&
    new RegExp(`^[1-${communityTestShardCount}]\\/${communityTestShardCount}$`, 'u').test(args[1])
  )
    runCommunityTests({ shard: args[1] })
  else if (args.length) throw new Error('unknown_community_test_arguments')
  else runCommunityTests()
}
