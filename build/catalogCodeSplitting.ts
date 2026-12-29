import { readFileSync } from 'node:fs'
import { basename, dirname, resolve } from 'node:path'
import ts from 'typescript'
import type { Plugin } from 'vite'

const intrinsicFile = 'generated/current31-team-intrinsic-index.v1.json'
const rankingFile = 'generated/generic-team-ranking.v1.json'

// Numeric rows dominate both ranking manifests. Encode each tuple length and each
// (value + 1) as unsigned varints. Unsupported layouts keep their normal JSON form.
// This is build transport only: the consumer still checks the original object hash.
function packRows(rows: unknown) {
  if (!Array.isArray(rows) || !rows.length) return null
  const bytes: number[] = []
  for (const row of rows) {
    if (!Array.isArray(row) || row.length > 255) return null
    bytes.push(row.length)
    for (const value of row) {
      if (!Number.isInteger(value) || value < -1 || value >= 0x7fffffff) return null
      let remaining = value + 1
      while (remaining >= 128) {
        bytes.push(128 | (remaining & 127))
        remaining >>>= 7
      }
      bytes.push(remaining)
    }
  }
  return Buffer.from(bytes).toString('base64')
}

const readRows = `function unpack(input) {
  const data = atob(input), rows = [];
  let cursor = 0;
  while (cursor < data.length) {
    const count = data.charCodeAt(cursor++);
    const row = new Array(count);
    for (let n = 0; n < count; n++) {
      let value = 0, shift = 0, byte;
      do {
        byte = data.charCodeAt(cursor++);
        value |= (byte & 127) << shift;
        shift += 7;
      } while (byte & 128);
      row[n] = value - 1;
    }
    rows.push(row);
  }
  return rows;
}`

// Keep the heavy stable payload independent of the frequently updated rows and
// source fingerprints. A worker still checks the original hashes on the full
// objects. No new fetch protocol, async initialization or alternate data path.
export function rankingModules(value: Record<string, unknown>, intrinsic: boolean) {
  const modules = new Map<string, string>()
  const name = intrinsic ? 'team-intrinsic-index' : 'generic-team-ranking'
  const entry = prefix + name + '.js'
  const part = prefix + (intrinsic ? 'team-details' : 'team-evidence') + '.js'
  const metadata = { ...value }
  const restore: string[] = []
  for (const key of ['rows', 'proofs']) {
    const table = packRows(metadata[key])
    if (!table) continue
    metadata[key] = null
    restore.push('catalog.' + key + ' = unpack(' + JSON.stringify(table) + ');')
  }
  if (!intrinsic && Array.isArray(value.agentIds) && Array.isArray(value.playIdentities)) {
    const indices = new Map(value.agentIds.map((agent, index) => [agent, index]))
    const plays: string[] = []
    for (const id of value.playIdentities) {
      if (typeof id !== 'string') break
      const [members, fingerprint] = id.split('#fnv1a-')
      const positions = members?.split('|').map((member: string) => indices.get(member))
      if (
        !fingerprint ||
        !/^[0-9a-f]+$/u.test(fingerprint) ||
        id !== members + '#fnv1a-' + fingerprint ||
        positions.length !== 3 ||
        positions.includes(undefined)
      )
        break
      plays.push(positions.join('.') + '.' + fingerprint)
    }
    if (plays.length === value.playIdentities.length) {
      metadata.playIdentities = null
      restore.push(
        'catalog.playIdentities = ' +
          JSON.stringify(plays) +
          '.map(function(p){const [a,b,c,h] = p.split("."), ids = catalog.agentIds; return ids[a]+"|"+ids[b]+"|"+ids[c]+"#fnv1a-"+h;});',
      )
    }
  }
  let assignment: string
  if (intrinsic) {
    const details = value.details as { data: string }
    if (typeof details?.data !== 'string') throw new Error('Missing intrinsic details')
    // The LZ payload is already base64. Give each slice a stable URL so a
    // dropped transfer only retries its slice, never the whole 19 MB string.
    const sliceSize = 4 * 1024 * 1024
    const imports: string[] = []
    const values: string[] = []
    for (let offset = 0; offset < details.data.length; offset += sliceSize) {
      const id = prefix + 'team-details-' + values.length + '.js'
      const local = 'part' + values.length
      const slice = details.data.slice(offset, offset + sliceSize)
      modules.set(id, 'export default ' + JSON.stringify(slice) + ';')
      imports.push('import ' + local + ' from ' + JSON.stringify(id) + ';')
      values.push(local)
    }
    modules.set(part, imports.join('\n') + '\nexport default [' + values.join(',') + '].join("");')
    metadata.details = { ...details, data: '' }
    assignment = 'catalog.details.data = payload'
  } else {
    // Every JSON string (including keys) becomes a reference. Only punctuation,
    // numbers and literal keywords remain, so markers inside strings are inert.
    const tokens = new Map<string, number>()
    const pattern = JSON.stringify(value.evidence).replace(/"(?:[^"\\]|\\.)*"/gu, (token) => {
      if (!tokens.has(token)) tokens.set(token, tokens.size)
      return '@' + tokens.get(token)
    })
    modules.set(
      part,
      [
        'const words = ' + serialize([...tokens.keys()]) + ';',
        'const pattern = ' + JSON.stringify(pattern) + ';',
        'export default JSON.parse(pattern.replace(/@(\\d+)/g, (_, i) => words[i]));',
      ].join('\n'),
    )
    metadata.evidence = null
    assignment = 'catalog.evidence = payload'
  }
  modules.set(
    entry,
    [
      'import payload from ' + JSON.stringify(part) + ';',
      ...(restore.length ? [readRows] : []),
      'const catalog = ' + serialize(metadata) + ';',
      ...restore,
      assignment + ';',
      'export default catalog;',
    ].join('\n'),
  )
  return { modules, entry }
}

const catalogNames = [
  'generated/current-agent-decision-mechanic-catalog.v1.json',
  'generated/current-agent-mechanic-catalog.v1.json',
  'data/reviewed-team-image-directions.3.1.json',
  'data/reviewed-team-nested-directions.3.1.json',
] as const
const evidenceFilePattern =
  /[\\/]src[\\/]gameDataPacks[\\/]generated[\\/]l3-[a-f0-9]+[\\/]agentDevelopmentEvidence\.ts$/u
const encyclopediaFile = 'src/gameDataPacks/data/current-encyclopedia-display.3.3.json'
const planningEventSetFile = 'src/gameDataPacks/data/reviewed-planning-event-set32.v1.json'
const prefix = '\0soda-catalog:'
const workerSlimPrefix = '\0soda-worker-slim:'
const serialize = (value: unknown) => `JSON.parse(${JSON.stringify(JSON.stringify(value))})`

const workerEncyclopediaPinAgentIds = new Set([
  'agent-lycaon',
  'agent-cissia',
  'agent-astra',
  'agent-rina',
  'agent-seed',
])

const workerEncyclopediaPinImporters = new Set([
  'reviewedLycaonDamageTaken32.ts',
  'reviewedCissiaEventEffects32.ts',
  'reviewedAstraCoreAttack32.ts',
  'reviewedRinaCleanupWindow32.ts',
  'reviewedSeedVanguard32.ts',
])

/**
 * Project the 3.39 MB encyclopedia down to the exact fields read by the 5 reviewed
 * calculation pin guards inside Worker bundles, live-extracted at build time so zero drift
 * is possible while keeping calculation source files byte-identical for hash gates.
 */
export function slimWorkerEncyclopediaPayload(raw: Record<string, unknown>) {
  const agents = Array.isArray(raw.agents) ? raw.agents : []
  return {
    agents: agents
      .filter(
        (row): row is Record<string, unknown> =>
          Boolean(row) &&
          typeof row === 'object' &&
          typeof (row as { stableId?: unknown }).stableId === 'string' &&
          workerEncyclopediaPinAgentIds.has((row as { stableId: string }).stableId),
      )
      .map((row) => {
        const stableId = row.stableId as string
        const source = row.source as Record<string, unknown> | undefined
        if (stableId !== 'agent-astra') {
          return { stableId, source: { sha256: source?.sha256 } }
        }
        const core = Array.isArray(row.core)
          ? row.core
              .filter(
                (entry): entry is Record<string, unknown> =>
                  Boolean(entry) &&
                  typeof entry === 'object' &&
                  (entry as { level?: unknown }).level === 7,
              )
              .map((entry) => ({
                level: entry.level,
                effects: Array.isArray(entry.effects)
                  ? entry.effects.slice(0, 1).map((e: Record<string, unknown>) => ({
                      description: e?.description ?? '',
                    }))
                  : [],
              }))
          : []
        const skills = Array.isArray(row.skills)
          ? row.skills
              .map((skill: Record<string, unknown>) => ({
                effects: Array.isArray(skill?.effects)
                  ? skill.effects
                      .filter(
                        (effect: Record<string, unknown>) =>
                          effect?.name === '和弦' || effect?.name === '普通攻击：终曲',
                      )
                      .map((effect: Record<string, unknown>) => ({
                        name: effect.name,
                        description: effect.description ?? '',
                      }))
                  : [],
              }))
              .filter((skill) => skill.effects.length > 0)
          : []
        return {
          stableId,
          source: { sha256: source?.sha256 },
          core,
          skills,
        }
      }),
  }
}

/**
 * Project the 2.31 MB planning event qualification JSON down to only the fields hashed by
 * reviewedPlanningEventSetIdentity32.ts, live-extracted at build time with zero hash drift.
 */
export function slimWorkerPlanningEventSetIdentityPayload(raw: Record<string, unknown>) {
  return {
    qualificationId: raw.qualificationId,
    gameVersion: raw.gameVersion,
    semanticIdentityHash: raw.semanticIdentityHash,
    scope: raw.scope,
    regression: raw.regression,
  }
}

/**
 * Project the 2.31 MB planning event qualification JSON down to the exact capsuleSchema fields
 * validated by reviewedPlanningEventSet32.ts (drops ~99.4% unused calibration/source blobs).
 */
export function slimWorkerPlanningEventSetQualificationPayload(raw: Record<string, unknown>) {
  const records = Array.isArray(raw.records) ? raw.records : []
  return {
    schema: raw.schema,
    gameVersion: raw.gameVersion,
    upstreamCommit: raw.upstreamCommit,
    qualificationId: raw.qualificationId,
    semanticIdentityHash: raw.semanticIdentityHash,
    ready: raw.ready,
    scope: raw.scope,
    records: records.map((entry: Record<string, unknown>) => {
      const record = (entry?.record ?? {}) as Record<string, unknown>
      const verification = (entry?.verification ?? {}) as Record<string, unknown>
      return {
        record: {
          entity_id: record.entity_id,
          event_id: record.event_id,
          formula_family: record.formula_family,
          capability: record.capability,
        },
        verification: {
          ready: verification.ready,
        },
      }
    }),
  }
}

/**
 * Build plugin that avoids bundling multi-megabyte full JSON payloads into
 * calculation/identity/qualification guards that only inspect a handful of fields.
 */
export function workerRuntimePayloadSlimming(): Plugin {
  const virtualModules = new Map<string, string>()
  let root = ''
  return {
    name: 'soda-worker-runtime-payload-slimming',
    apply: 'build',
    enforce: 'pre',
    configResolved(config) {
      root = config.root
    },
    buildStart() {
      virtualModules.clear()
    },
    resolveId(source, importer) {
      if (source.startsWith(workerSlimPrefix)) return source
      if (!importer) return null
      const cleanImporter = importer.split('?', 1)[0]
      const importerBase = basename(cleanImporter)
      if (source.includes('?') || !source.endsWith('.json')) return null
      const resolvedFile = resolve(dirname(cleanImporter), source)
      if (
        resolvedFile === resolve(root, encyclopediaFile) &&
        workerEncyclopediaPinImporters.has(importerBase)
      ) {
        const id = `${workerSlimPrefix}encyclopedia-pins.js`
        if (!virtualModules.has(id)) {
          const parsed = JSON.parse(readFileSync(resolvedFile, 'utf8')) as Record<string, unknown>
          virtualModules.set(
            id,
            `export default ${serialize(slimWorkerEncyclopediaPayload(parsed))};`,
          )
        }
        this.addWatchFile(resolvedFile)
        return id
      }
      if (
        resolvedFile === resolve(root, planningEventSetFile) &&
        importerBase === 'reviewedPlanningEventSetIdentity32.ts'
      ) {
        const id = `${workerSlimPrefix}planning-event-set-identity.js`
        if (!virtualModules.has(id)) {
          const parsed = JSON.parse(readFileSync(resolvedFile, 'utf8')) as Record<string, unknown>
          virtualModules.set(
            id,
            `export default ${serialize(slimWorkerPlanningEventSetIdentityPayload(parsed))};`,
          )
        }
        this.addWatchFile(resolvedFile)
        return id
      }
      if (
        resolvedFile === resolve(root, planningEventSetFile) &&
        importerBase === 'reviewedPlanningEventSet32.ts'
      ) {
        const id = `${workerSlimPrefix}planning-event-set-qualification.js`
        if (!virtualModules.has(id)) {
          const parsed = JSON.parse(readFileSync(resolvedFile, 'utf8')) as Record<string, unknown>
          virtualModules.set(
            id,
            `export default ${serialize(slimWorkerPlanningEventSetQualificationPayload(parsed))};`,
          )
        }
        this.addWatchFile(resolvedFile)
        return id
      }
      return null
    },
    load(id) {
      return virtualModules.get(id) ?? null
    },
  }
}

/** Preserve JSON values and order while giving the bundler independently cacheable modules. */
export function catalogModules(value: Record<string, unknown>, identity: string) {
  const modules = new Map<string, string>()
  const metadata = { ...value }
  const imports: string[] = []
  const assignments: string[] = []
  for (const [key, items] of Object.entries(value)) {
    if (!Array.isArray(items) || items.length === 0) continue
    metadata[key] = []
    const groups: unknown[][] = []
    let group: unknown[] = []
    let bytes = 0
    for (const item of items) {
      const size = Buffer.byteLength(JSON.stringify(item))
      if (group.length && bytes + size > 160_000) {
        groups.push(group)
        group = []
        bytes = 0
      }
      group.push(item)
      bytes += size
    }
    if (group.length) groups.push(group)
    const bindings = groups.map((items, index) => {
      const id = `${prefix}${identity}:${key}-${index}.js`
      const binding = `part${imports.length}`
      modules.set(id, `export default ${serialize(items)};`)
      imports.push(`import ${binding} from ${JSON.stringify(id)};`)
      return binding
    })
    assignments.push(`catalog[${JSON.stringify(key)}] = [].concat(${bindings.join(',')});`)
  }
  const entry = `${prefix}${identity}:catalog.js`
  modules.set(
    entry,
    `${imports.join('\n')}\nconst catalog = ${serialize(metadata)};\n${assignments.join('\n')}\nexport default catalog;`,
  )
  return { entry, modules }
}

/** Extract only the generated JSON payload; retain the module's typed public API. */
export function evidenceModules(source: string) {
  const ast = ts.createSourceFile('evidence.ts', source, ts.ScriptTarget.Latest, true)
  const payload = ast.statements.find(
    (statement): statement is ts.VariableStatement =>
      ts.isVariableStatement(statement) &&
      statement.declarationList.declarations.some(
        (declaration) => declaration.name.getText(ast) === 'l3AgentDevelopmentEvidencePayload',
      ),
  )
  const initializer = payload?.declarationList.declarations[0]?.initializer
  if (!payload || !initializer || !ts.isStringLiteral(initializer)) {
    throw new Error('Generated evidence payload structure changed')
  }
  const generated = catalogModules(JSON.parse(initializer.text), 'agent-development-evidence')
  const expression = 'JSON.parse(l3AgentDevelopmentEvidencePayload)'
  const withoutPayload = source.slice(0, payload.getStart(ast)) + source.slice(payload.end)
  if (withoutPayload.split(expression).length !== 2) {
    throw new Error('Generated evidence consumer structure changed')
  }
  return {
    ...generated,
    code: `import catalogPayload from ${JSON.stringify(generated.entry)};\n${withoutPayload.replace(expression, 'catalogPayload')}`,
  }
}

const startupManifestFile = 'generated/bundledInitializationManifests.json'

// Version, source and note strings repeat across packs. Only index scalar
// columns that shrink by at least half. Objects must stay independent per row.
function startupColumn(values: unknown[], index: number) {
  const column = `columns[${index}]`
  if (values.every((value) => value === null || typeof value === 'string')) {
    const dictionary = [...new Set(values)]
    const ids = new Map(dictionary.map((value, i) => [value, i]))
    const packed = [dictionary, values.map((value) => ids.get(value))]
    if (JSON.stringify(packed).length * 2 <= JSON.stringify(values).length)
      return { data: packed, read: `${column}[0][${column}[1][position]]` }
  }
  return { data: values, read: `${column}[position]` }
}

// Group like fields for HTTP compression. Reconstruct the original rows, including
// key order and independent object identities, before normal manifest validation.
export function startupManifestModule(input: Record<string, unknown>) {
  const columns: unknown[][] = []
  let keys: string[] | undefined
  function count(rows: Record<string, unknown>[]) {
    for (const row of rows) {
      const fields = Object.keys(row)
      keys ??= fields
      if (fields.length !== keys.length || fields.some((field, i) => field !== keys![i]))
        throw new Error('Inconsistent initialization manifest fields')
      fields.forEach((field, i) => (columns[i] ??= []).push(row[field]))
    }
    return rows.length
  }
  type Pack = Record<'coverage' | 'missing', Record<string, unknown>[]>
  const packs = (input.packs as Pack[]).map((pack) => ({
    ...pack,
    coverage: count(pack.coverage),
    missing: count(pack.missing),
  }))
  const encoded = columns.map(startupColumn)
  const payload = JSON.stringify([{ ...input, packs }, encoded.map((column) => column.data)])
  // Emit one fixed row shape instead of allocating a key/value array per field.
  const fields = (keys ?? []).map((key, i) => `[${JSON.stringify(key)}]: ${encoded[i]!.read}`)
  return `const [data, columns] = JSON.parse(${JSON.stringify(payload)});
let index = 0;
function read(count) {
  const rows = new Array(count);
  for (let i = 0; i < count; i++) {
    const position = index++;
    rows[i] = { ${fields.join(', ')} };
  }
  return rows;
}
for (const pack of data.packs) {
  pack.coverage = read(pack.coverage);
  pack.missing = read(pack.missing);
}
export default data;`
}

const teamScoreFile = 'generated/graduated-team-scores.v1.json'

// The verified release retains the settlement archive. Browser consumers need the
// rating rows, evidence, identities and exact default order, not the offline receipt.
export function teamScoreRuntimeModule(input: Record<string, unknown>) {
  const runtime = { ...input }
  delete runtime.reviewedSettlement
  const fallback = () => `export default ${serialize(runtime)};`
  if (!Array.isArray(runtime.rows) || !Array.isArray(runtime.defaultPlays)) return fallback()
  const rows = runtime.rows
  const positions = new Map(rows.map((row, index) => [row.playId, index]))
  const defaults: number[] = []
  for (const item of runtime.defaultPlays) {
    const index = positions.get(item.playId)
    if (index === undefined || rows[index].members !== item.members || Object.keys(item).length !== 2)
      return fallback()
    defaults.push(index)
  }
  runtime.defaultPlays = []
  const code = [
    `const scores = ${serialize(runtime)};`,
    `scores.defaultPlays = ${serialize(defaults)}.map(i => {`,
    '  const {members, playId} = scores.rows[i]; return {members, playId};',
    '}); export default scores;',
  ].join('\n')
  return code
}

export function catalogCodeSplitting(
  projectSource?: (source: string, file: string) => string,
): Plugin {
  const modules = new Map<string, string>()
  const entries = new Map<string, string>()
  const names = projectSource
    ? [...catalogNames, intrinsicFile, rankingFile, teamScoreFile, startupManifestFile]
    : catalogNames
  let root = ''
  return {
    name: 'soda-catalog-code-splitting',
    apply: 'build',
    enforce: 'pre',
    configResolved(config) {
      root = config.root
    },
    buildStart() {
      modules.clear()
      entries.clear()
    },
    resolveId(source, importer) {
      if (source.startsWith(prefix)) return source
      if (!importer || source.includes('?') || !source.endsWith('.json')) return null
      const file = resolve(dirname(importer), source)
      const name = names.find((name) => file === resolve(root, 'src/gameDataPacks', name))
      if (!name) return null
      let entry = entries.get(file)
      if (!entry) {
        const source = readFileSync(file, 'utf8')
        const data = JSON.parse(projectSource ? projectSource(source, file) : source)
        if (name === teamScoreFile || name === startupManifestFile) {
          const startup = name === startupManifestFile
          entry = prefix + (startup ? 'initialization.js' : 'team-scores:runtime.js')
          modules.set(entry, startup ? startupManifestModule(data) : teamScoreRuntimeModule(data))
          entries.set(file, entry)
          this.addWatchFile(file)
          return entry
        }
        const generated =
          name === intrinsicFile || name === rankingFile
            ? rankingModules(data, name === intrinsicFile)
            : catalogModules(data, basename(name))
        entry = generated.entry
        entries.set(file, entry)
        for (const [id, code] of generated.modules) modules.set(id, code)
      }
      this.addWatchFile(file)
      return entry
    },
    load(id) {
      return modules.get(id) ?? null
    },
    transform(code, id) {
      const normalized = resolve(id)
      // The snapshot contract only reads this re-export. Skip the effective-crit solver
      // on read-only pages, retaining the original version binding and normal solver imports.
      if (normalized === resolve(root, 'src/decision/buildIntent.ts')) {
        const binding = "import { candidatePanelObjectiveVersion } from '../optimizer/optimizeBuild'"
        if (!code.includes(binding)) return null
        const barrel = resolve(root, 'src/optimizer/optimizeBuild.ts')
        this.addWatchFile(barrel)
        if (
          !/export\s*\{[^}]*\bcandidatePanelObjectiveVersion\s*,[^}]*\}\s*from ['"]\.\/candidatePanelObjective['"]/u.test(
            readFileSync(barrel, 'utf8'),
          )
        ) return null
        return {
          code: code.replace(binding, binding.replace('/optimizeBuild', '/candidatePanelObjective')),
          map: null,
        }
      }
      if (!normalized.startsWith(resolve(root)) || !evidenceFilePattern.test(normalized))
        return null
      const generated = evidenceModules(projectSource ? projectSource(code, id) : code)
      for (const [moduleId, source] of generated.modules) modules.set(moduleId, source)
      this.addWatchFile(id)
      return { code: generated.code, map: null }
    },
  }
}
