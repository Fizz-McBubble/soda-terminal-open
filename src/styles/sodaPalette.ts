type Palette = 'light' | 'dark'
const preference = 'soda-terminal:palette:v1'

export function initialPalette(): Palette {
  try {
    const saved = localStorage.getItem(preference)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // Storage can be unavailable in a private window.
  }
  return typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light'
}

// Also used by the independent backup reader and installer feedback entry points.
export function applySodaPalette(palette = initialPalette(), remember = false) {
  document.documentElement.dataset.sodaPalette = palette
  const bar = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
  if (bar) bar.content = palette === 'dark' ? '#10101a' : '#f4f4fb'
  if (!remember) return
  try {
    localStorage.setItem(preference, palette)
  } catch {
    // The selection still applies to this view.
  }
}
