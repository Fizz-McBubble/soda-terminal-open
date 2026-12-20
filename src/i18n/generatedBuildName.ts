// A stored name can be user text. Recognize only entire system-generated
// patterns whose members actually belong to this build. Never translate substrings.
export function generatedBuildName(name: string, aliases: readonly (readonly string[])[]) {
  if (aliases.length === 1) {
    return aliases[0]!.some((label) =>
      ['方案', ' · 养成方案', ' · 当前单人方案', ' · 当前单人参考方案'].some(
        (s) => name === label + s,
      ),
    )
  }
  if (aliases.length !== 3 || !name.endsWith('方案')) return false
  const title = name.slice(0, -2)
  const core =
    /(?:命破失衡|命破支援|命破|帷幕强攻|帷幕|三异常|前台异常|冰异常极性|异常|完整|强攻失衡|狡兔屋直伤|冰失衡|物火紊乱|连携爆发|失衡弹药)核心$/u
  const body = title.replace(core, '').trim()
  // A middle dot can be part of a name. Match complete roster names first.
  const matches = (rest: string, pool: typeof aliases): boolean =>
    pool.some((labels, i) =>
      labels.some((label) => {
        if (!label || !rest.startsWith(label)) return false
        if (rest === label) return pool.length === 1 || (pool.length === 2 && core.test(title))
        const tail = rest.slice(label.length).trimStart()
        return (
          tail.startsWith('·') &&
          matches(
            tail.slice(1).trimStart(),
            pool.filter((_, j) => i !== j),
          )
        )
      }),
    )
  return matches(body, aliases)
}
