import assert from 'node:assert/strict'
import { dirname, resolve } from 'node:path'
import { build, normalizePath, type Plugin, type ResolvedConfig } from 'vite'

const modules = {
  authority: 'decision/accountDecisionStaticAuthority',
  history: 'decision/boxHistoricalTeamFacts',
  ranking: 'decision/boxRankingStaticIdentity',
  guide: 'decision/boxGuidePreferenceFacts',
  slots: 'pages/teamSourceSlots',
  profiles: 'decision/boxDecisionProfileTemplates',
  roster: 'gameDataPacks/currentAssetProjection',
  engine: 'teamEngine/current31D1Pack',
} as const
type ModuleKey = keyof typeof modules

function dataExport(name: string, value: unknown) {
  const json = JSON.stringify(value)
  assert.deepStrictEqual(JSON.parse(json), value, 'Non-JSON BOX authority: ' + name)
  const expression = 'JSON.parse(' + JSON.stringify(json) + ')'
  return (
    'export const ' +
    name +
    ' = ' +
    (Object.isFrozen(value) ? 'Object.freeze(' + expression + ')' : expression)
  )
}

/** Compile the pure data once per browser build. The page and its Worker
 * must use the same decision facts when fingerprinting a snapshot. */
export function boxStaticAuthority(sourcePlugins: () => Plugin[]) {
  let config: ResolvedConfig
  let compiled: ReturnType<typeof compile> | undefined
  const file = (key: ModuleKey) => normalizePath(resolve(config.root, 'src', modules[key] + '.ts'))

  async function compile() {
    const entry = 'virtual:soda-box-compilation-input'
    const entryPlugin: Plugin = {
      name: 'soda-box-compilation-input',
      resolveId(id) {
        return id === entry ? '\0' + entry : null
      },
      load(id) {
        if (id !== '\0' + entry) return
        return (Object.keys(modules) as ModuleKey[])
          .map((key) => 'export * as ' + key + ' from ' + JSON.stringify(file(key)))
          .join('\n')
      },
    }
    const result = await build({
      configFile: false,
      root: config.root,
      mode: config.mode,
      publicDir: false,
      resolve: { alias: config.resolve.alias },
      plugins: [entryPlugin, ...sourcePlugins()],
      logLevel: 'silent',
      build: {
        write: false,
        minify: true,
        target: 'esnext',
        lib: { entry, formats: ['es'] },
        rolldownOptions: { input: entry, output: { codeSplitting: false } },
      },
    })
    const output = Array.isArray(result) ? result[0] : result
    if (!('output' in output)) throw new Error('BOX authority build did not return a bundle')
    const chunk = output.output.find((item) => item.type === 'chunk' && item.isEntry)
    if (chunk?.type !== 'chunk' || chunk.imports.length || chunk.dynamicImports.length)
      throw new Error('BOX authority must be computed from a single self-contained module')

    const facts = await import(
      `data:text/javascript;base64,${Buffer.from(chunk.code).toString('base64')}`
    )
    const { entries, agents, wEngines, bangboos, driveDiscSets, ...metadata } =
      facts.roster.currentAssetProjection
    for (const [domain, subset] of Object.entries({
      agent: agents,
      wengine: wEngines,
      bangboo: bangboos,
      drive_disc_set: driveDiscSets,
    })) {
      assert.deepStrictEqual(
        entries.filter((item: { domain: string }) => item.domain === domain),
        subset,
      )
    }
    const code = {
      ranking: dataExport(
        'teamStrengthMechanicDataFingerprint',
        facts.ranking.teamStrengthMechanicDataFingerprint,
      ),
      slots: dataExport('reviewedTeamSourceSlots', facts.slots.reviewedTeamSourceSlots),
      guide: dataExport('boxGuidePreferenceFacts', facts.guide.boxGuidePreferenceFacts),
      profiles: dataExport(
        'boxDecisionProfileTemplates',
        facts.profiles.boxDecisionProfileTemplates,
      ),
      history: dataExport('boxHistoricalTeamFacts', facts.history.boxHistoricalTeamFacts),
      authority: Object.entries(facts.authority)
        .map(([name, value]) => dataExport(name, value))
        .join('\n'),
      roster:
        'const entries = ' +
        JSON.stringify(entries) +
        '\nexport const currentAssetProjection = { ...' +
        JSON.stringify(metadata) +
        ', entries, agents: entries.filter(x=>x.domain==="agent"), ' +
        'wEngines: entries.filter(x=>x.domain==="wengine"), bangboos: entries.filter(x=>x.domain==="bangboo"), ' +
        'driveDiscSets: entries.filter(x=>x.domain==="drive_disc_set") }',
      engine:
        dataExport('current31TeamEngineD1Pack', facts.engine.current31TeamEngineD1Pack) +
        '\nexport { resolveReviewedBelionActivation, resolveReviewedBiggestFanActivation } from "./current31D1EvidenceRefs"',
    }
    return {
      code,
      sources: chunk.moduleIds.filter((id) => !id.includes('\0') && !id.includes('?')),
    }
  }

  return (target: 'page' | 'worker'): Plugin => ({
    name: 'soda-box-' + target + '-static-authority',
    enforce: 'pre',
    apply: 'build',
    configResolved(resolved) {
      if (target === 'page') config = resolved
    },
    buildStart() {
      if (target === 'page') compiled = undefined
    },
    resolveId(source, importer) {
      if (target === 'page' || !importer) return
      if (
        source === 'lz-string' &&
        normalizePath(importer) ===
          normalizePath(resolve(config.root, 'src/decision/teamIndexPayload.ts'))
      )
        return normalizePath(resolve(config.root, 'src/application/workerTeamIndexCodec.ts'))
      if (!source.endsWith('/boxDirectEvaluation')) return
      const direct = resolve(config.root, 'src/decision/boxDirectEvaluation')
      if (normalizePath(resolve(dirname(importer), source)) !== normalizePath(direct)) return
      const deferred = direct + 'Deferred.ts'
      return normalizePath(importer) === normalizePath(deferred) ? direct + '.ts' : deferred
    },
    async load(id) {
      const key = (Object.keys(modules) as ModuleKey[]).find(
        (key) => normalizePath(id) === file(key),
      )
      // The browser only needs the fingerprint constants. Keep every other
      // dependency (especially direct evaluation) on its normal page path.
      if (!key || (target === 'page' && key !== 'authority')) return
      const facts = await (compiled ??= compile())
      for (const path of facts.sources) this.addWatchFile(path)
      return facts.code[key]
    },
  })
}
