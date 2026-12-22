import type { Plugin } from 'vite'

type StaticChunk = {
  imports: readonly string[]
  modules: Record<string, { renderedLength: number }>
}

// Module Workers have no document.modulepreload. Expose large transitive modules on
// the tiny dynamic entry that already loads them. Keep lazy boundaries and order.
export function additionalWorkerImports(entry: string, chunks: Record<string, StaticChunk>) {
  const graph = chunks[entry]
  if (!graph) return []
  const seen = new Set([entry, ...graph.imports])
  const queue = [...graph.imports]
  const extra: string[] = []
  for (const id of queue) {
    for (const child of chunks[id]?.imports ?? []) {
      if (seen.has(child)) continue
      seen.add(child)
      const dependency = chunks[child]
      if (!dependency) continue
      queue.push(child)
      if (child.slice(0, child.lastIndexOf('/') + 1) !== entry.slice(0, entry.lastIndexOf('/') + 1))
        continue
      const size = Object.values(dependency.modules).reduce((n, m) => n + m.renderedLength, 0)
      if (size >= 96 * 1024) extra.push(child)
    }
  }
  return extra
}

export function parallelWorkerImports(): Plugin {
  return {
    name: 'soda-parallel-worker-imports',
    apply: 'build',
    renderChunk(code, chunk, options, { chunks }) {
      if (options.format !== 'es' || !chunk.isDynamicEntry || chunk.isEntry) return null
      const extra = additionalWorkerImports(chunk.fileName, chunks)
      if (!extra.length) return null
      // Append after the original imports so the module evaluation order stays intact.
      // Rolldown resolves hash placeholders together with the rest of the chunk.
      const imports = extra.map(
        (file) => 'import ' + JSON.stringify('./' + file.slice(file.lastIndexOf('/') + 1)) + ';',
      )
      return { code: code + '\n' + imports.join('\n'), map: null }
    },
  }
}
