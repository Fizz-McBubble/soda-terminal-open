import type { GoldenWorkbenchData } from './types'
import type { assessTrainingDiscs, buildGoalGaps } from '../../application/buildReadiness'

type Context = Pick<
  GoldenWorkbenchData,
  | 'agentId'
  | 'graduation'
  | 'level'
  | 'engine'
  | 'skills'
  | 'discs'
  | 'discSource'
  | 'currentPanel'
  | 'mode'
  | 'trainingSupply'
  | 'warehouseAnalysis'
  | 'activeDirection'
  | 'comparisonTarget'
  | 'panelFacts'
>
export function trainingAdvice(
  subject: Context,
  disc: ReturnType<typeof assessTrainingDiscs>,
  progress: ReturnType<typeof buildGoalGaps>,
  gap: string | null,
  ready: boolean,
  en: boolean,
  labels: { set: (id: string) => string; stat: (key: string) => string },
) {
  if (
    subject.currentPanel.refreshState ||
    subject.mode === 'saved' ||
    subject.discSource === '当前方案' ||
    subject.activeDirection ||
    subject.warehouseAnalysis.inventoryTransition
  )
    return null
  const supply = subject.trainingSupply
  const slot = (n: number) => (en ? 'Slot ' + n : n + ' 号位')
  const complete =
    subject.currentPanel.availability === 'available' &&
    !progress.unknown &&
    progress.total > 0 &&
    progress.done === progress.total
  if (
    supply &&
    disc.check.some((n) =>
      subject.graduation.discs.mainStatAlternatives?.some((alt) => Number(alt.slot) === n),
    )
  )
    return en ? 'Check alternative main stats before farming' : '先核对备选主词条的适用条件'
  if (supply?.action === 'match')
    return en
      ? `Try your spare discs for slot ${supply.slot} first`
      : `先用闲置盘搭配 ${supply.slot} 号位`
  if (disc.check.length || disc.missing.length || disc.setStatus !== 'match') {
    if (!disc.missing.length && complete)
      return en ? 'Stats met · Check set effects before farming' : '面板已够，先核对套装效果'
    if (supply?.action === 'farm') {
      const name = labels.set(supply.setId)
      const stat = supply.stat ? labels.stat(supply.stat) : ''
      const part = [name, slot(supply.slot), stat].filter(Boolean).join(' ')
      if (supply.calibrator)
        return en ? `${part} · Consider a Tuning Calibrator` : `${part}，可用调律校音器`
      return (en ? 'Farm ' : '优先刷 ') + part
    }
    if (disc.missing.length) return (en ? 'Missing slots ' : '待补盘位 ') + disc.missing.join(' / ')
    if (disc.check.length)
      return (en ? 'Check main stats in ' : '核对主词条 ') + disc.check.join(' / ')
    return en ? 'Check the set bonuses' : '核对套装效果'
  }
  if (subject.currentPanel.availability !== 'available' || progress.unknown) return null
  if (complete) {
    if (subject.discs.some((d) => d.conflicts?.length))
      return en ? 'Check shared discs before switching' : '先核对与其他方案共用的盘'
    if (subject.discSource === '仓库候选')
      return en ? 'Candidate meets your stat goals' : '这套候选已满足面板目标'
    if (subject.discSource !== '当前已装备') return null
    if (
      subject.graduation.panel.some(
        (fact) =>
          fact.semantic?.boundary === 'cap' && fact.semantic.observation === 'out_of_combat',
      )
    )
      return en ? 'Pause farming · Check caps in Conditions' : '可先停刷，上限看适用条件'
    return ready
      ? en
        ? 'Ready · Pause farming'
        : '已达标，可先停刷'
      : en
        ? 'Stat targets met · Pause farming'
        : '面板目标已满足，可先停刷'
  }
  if (!gap) return null
  const unfinished = subject.discs.filter((d) => d.slot >= 4 && d.level < 15)
  const key = progress.first?.goal.key
  const primary = unfinished.find(
    (d) =>
      d.recordedStatKeys?.[0] ===
      (
        {
          hp: 'hp_percent',
          atk: 'atk_percent',
          def: 'def_percent',
          critRate: 'crit_rate',
          critDamage: 'crit_dmg',
          impact: 'impact',
          anomalyMastery: 'anomaly_mastery',
          anomalyProficiency: 'anomaly_proficiency',
          penRatio: 'pen_ratio',
          energyRegen: 'energy_regen',
        } as Record<string, string>
      )[key ?? ''],
  )
  if (primary)
    return gap + (en ? ` · Level slot ${primary.slot} first` : `，先强化 ${primary.slot} 号位`)
  return (
    gap +
    (subject.discSource === '当前已装备'
      ? en
        ? ' · Compare your inventory first'
        : '，先比较仓库配装'
      : '')
  )
}
