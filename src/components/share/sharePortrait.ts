import {
  resolveVisualEntityImageAsset,
  resolveVisibleSessionVisualSource,
  sessionVisualSources,
  visualSourceKey,
} from '../../assets/visualEntityImageSource'

type Portrait = { id?: string | null; portrait: HTMLImageElement | null }

// Resolve the selected identity even if the mounted thumbnail is still an
// initial or the previous selection. Never draw an unverified remote image.
async function loadPortrait(person: Portrait, active: () => boolean) {
  const { id, portrait: displayed } = person
  const loaded =
    displayed?.complete && displayed.naturalWidth && displayed.currentSrc.startsWith('blob:')
  person.portrait = null
  if (!id || !active()) return
  const { asset } = resolveVisualEntityImageAsset(
    id.startsWith('bangboo-')
      ? {
          entityType: 'bangboo',
          entityId: id,
          slotId: 'bangboo.team-icon',
          consumer: 'box.team-workspace',
        }
      : {
          entityType: 'agent',
          entityId: id,
          slotId: 'agent.square-avatar',
          consumer: 'box.team-workspace',
        },
  )
  // The single-agent guide can show the existing large illustration.
  if (
    loaded &&
    (displayed.matches('img.agent-art, .agent-art img') ||
      (asset && displayed.currentSrc === sessionVisualSources.get(visualSourceKey(asset))))
  ) {
    person.portrait = displayed
    return
  }
  if (!asset) return
  const src = await resolveVisibleSessionVisualSource(asset, active, true)
  if (!src || !active()) return
  const img = new Image()
  img.src = src
  await img.decode()
  if (active()) person.portrait = img
}

export type PortraitState = 'loading' | 'slow' | 'partial' | 'ready'

// Keep the snapshot fixed. Late arrivals repaint the same open preview without
// another solve, another request, or reopening the share dialog.
export async function sharePortraits(
  people: Portrait[],
  signal: AbortSignal,
  paint: (state: PortraitState) => Promise<void>,
) {
  let pending = true
  const active = () => pending && !signal.aborted
  const done = Promise.allSettled(people.map((person) => loadPortrait(person, active)))
  let cancel!: () => void
  const closed = new Promise<void>((resolve) => {
    cancel = resolve
  })
  signal.addEventListener('abort', cancel, { once: true })
  const start = performance.now()
  try {
    for (const [ms, state] of [
      [1000, 'loading'],
      [6000, 'slow'],
      [16000, 'partial'],
    ] as const) {
      if (signal.aborted) return
      let timer: ReturnType<typeof setTimeout> | undefined
      const deadline = new Promise<false>((resolve) => {
        timer = setTimeout(() => resolve(false), Math.max(0, ms - (performance.now() - start)))
      })
      const result = await Promise.race([done, closed, deadline])
      clearTimeout(timer)
      if (signal.aborted) return
      if (result !== false || state === 'partial') {
        pending = false
        await paint(people.some((person) => person.id && !person.portrait) ? 'partial' : 'ready')
        break
      }
      await paint(state)
    }
  } finally {
    pending = false
    signal.removeEventListener('abort', cancel)
  }
}
