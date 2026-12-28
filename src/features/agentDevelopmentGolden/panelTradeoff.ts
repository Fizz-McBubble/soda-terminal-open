import { formatCharacterPanelValue } from '../../application/characterPanelFields'
import { resolveDisplayStatLabel } from '../../i18n'
import { minimumText } from './personalFitFeedback'
import type { GoldenTop10Data, LoadoutRow } from './types'

// Summarize only comparable displayed panel values. A reference target is
// conditional guide text, never a numeric filter or a universal pass line.
export function panelTradeoff(
  data: GoldenTop10Data,
  row: LoadoutRow | undefined,
  baseline: string | null,
  en: boolean,
) {
  if (!row || row.rank <= 0 || data.snapshot?.stale) return
  const floor = row.panelMinimum
  const panel = data.statPresentation === 'static_panel'
  const parts = []
  if (floor) {
    const value = row.finalStats[floor.stat]
    const label = minimumText(floor, en)
    const status =
      !panel || value === undefined || !Number.isFinite(value)
        ? en
          ? 'Unverified'
          : '待核实'
        : value + 1e-8 >= floor.value
          ? en
            ? 'Met'
            : '已满足'
          : en
            ? 'Below minimum'
            : '未达到'
    parts.push(en ? `${status} · ${label}` : `${status}${label}`)
  }
  if (panel && baseline) {
    const changes = data.allStats
      .flatMap((stat) => {
        if (stat.key !== floor?.stat && !stat.highlight && !stat.target) return []
        const oldValue = Number.parseFloat(
          formatCharacterPanelValue(stat, data.baseline.finalStats[stat.key]),
        )
        const newValue = Number.parseFloat(
          formatCharacterPanelValue(stat, row.finalStats[stat.key]),
        )
        const delta = newValue - oldValue
        if (!Number.isFinite(delta) || !delta) return []
        const label = en ? resolveDisplayStatLabel(stat.label, { locale: 'en' }) : stat.label
        const amount = formatCharacterPanelValue(stat, delta, { isDelta: true })
        return [
          {
            delta,
            text: `${label} ${delta > 0 ? '+' : ''}${amount}`,
            priority: stat.key === floor?.stat ? 2 : stat.target ? 1 : 0,
          },
        ]
      })
      .sort((a, b) => b.priority - a.priority)
    const gain = changes.find((change) => change.delta > 0)
    const loss = changes.find((change) => change.delta < 0)
    if (gain && loss)
      parts.push(
        en
          ? `vs. ${baseline} · ${gain.text}, ${loss.text}`
          : `比${baseline} · ${gain.text}，${loss.text}`,
      )
  }
  return parts.join(' · ')
}
