import { useState } from 'react'
import { applySodaPalette, initialPalette } from '../styles/sodaPalette'

export function useSodaPalette() {
  const [palette, setPalette] = useState(initialPalette)
  function togglePalette() {
    const next = palette === 'light' ? 'dark' : 'light'
    applySodaPalette(next, true)
    setPalette(next)
  }
  return { palette, togglePalette }
}
