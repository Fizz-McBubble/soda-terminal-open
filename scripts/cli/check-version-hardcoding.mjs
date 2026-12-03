import { existsSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

// Matches 3.4+, 4.x+ version suffixes in TypeScript/JavaScript source filenames (e.g. foo34.ts, bar.3.4.ts).
const forbiddenFutureVersionFilePattern =
  /(?:(?<![0-9])(?:3\.?[4-9]|[4-9]\.?[0-9])(?:\.[0-9]+)?(?:\.(?:ts|tsx|mjs|js)|[A-Z]))/u

const legacyVersionFilePattern = /(?:(?:2\.?0|3\.?[0-3])(?:\.[0-9]+)?)/u

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    if (['node_modules', 'dist', 'generated'].includes(entry)) continue
    const full = path.join(dir, entry)
    const stats = statSync(full)
    if (stats.isDirectory()) walk(full, out)
    else if (/\.(?:ts|tsx|mjs|js)$/u.test(entry) && !entry.includes('.test.')) out.push(full)
  }
  return out
}

export function auditVersionHardcoding(root = appRoot) {
  const srcRoot = path.join(root, 'src')
  const dataScriptsRoot = path.join(root, 'scripts', 'data-upstream')
  const scanned = walk(srcRoot)
  if (existsSync(dataScriptsRoot)) walk(dataScriptsRoot, scanned)
  const files = scanned.map((file) => path.relative(root, file).replaceAll('\\', '/'))
  const forbiddenFutureVersionFiles = []
  const legacyVersionSuffixedFiles = []

  for (const rel of files) {
    const base = path.basename(rel)
    if (forbiddenFutureVersionFilePattern.test(base)) {
      forbiddenFutureVersionFiles.push(rel)
    } else if (legacyVersionFilePattern.test(base)) {
      legacyVersionSuffixedFiles.push(rel)
    }
  }

  return {
    ok: forbiddenFutureVersionFiles.length === 0,
    policy:
      'Version-suffixed source filenames for 3.4 and later are prohibited in src/ and scripts/data-upstream/. Register data in src/gameDataPacks/active/.',
    forbiddenFutureVersionFiles,
    legacyVersionSuffixedCount: legacyVersionSuffixedFiles.length,
    totalScannedFiles: files.length,
  }
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  const report = auditVersionHardcoding()
  console.log(JSON.stringify(report, null, 2))
  if (!report.ok) process.exitCode = 1
}
