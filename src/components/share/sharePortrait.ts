import {
  resolveVisualEntityImageAsset,
  resolveVisibleSessionVisualSource,
} from '../../assets/visualEntityImageSource'

// Share the catalog's cache, integrity checks, in-flight work and object URL
// lifetime. Never copy a remote URL or an unverified image onto the card.
export async function sharePortrait(
  id: string | undefined,
  displayed: HTMLImageElement | null,
  active: () => boolean,
) {
  if (displayed?.complete && displayed.naturalWidth && displayed.currentSrc.startsWith('blob:'))
    return displayed
  if (!id || !active()) return displayed
  let timer: ReturnType<typeof setTimeout> | undefined
  let loading = true
  const read = async () => {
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
    if (!asset) return null
    const src = await resolveVisibleSessionVisualSource(asset, () => loading && active())
    if (!src || !loading || !active()) return null
    const img = new Image()
    img.src = src
    await img.decode()
    return img
  }
  try {
    return (
      (await Promise.race([
        read(),
        new Promise<null>((resolve) => {
          timer = setTimeout(() => resolve(null), 2200)
        }),
      ])) ?? displayed
    )
  } catch {
    return displayed
  } finally {
    loading = false
    clearTimeout(timer)
  }
}
