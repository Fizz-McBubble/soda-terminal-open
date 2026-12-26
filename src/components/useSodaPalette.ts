import { useState } from 'react'

type Palette = 'light' | 'dark'
const preference = 'soda-terminal:palette:v1'

function initialPalette(): Palette {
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

export function useSodaPalette() {
  const [palette, setPalette] = useState(initialPalette)
  function togglePalette() {
    const next = palette === 'light' ? 'dark' : 'light'
    setPalette(next)
    try {
      localStorage.setItem(preference, next)
    } catch {
      // The selection still applies to this view.
    }
  }
  return { palette, togglePalette }
}
