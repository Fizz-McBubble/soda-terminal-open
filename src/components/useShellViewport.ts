import { useSyncExternalStore } from 'react'

const narrowNavigationQuery = '(max-width: 960px)'
function subscribeNavigationWidth(onChange: () => void) {
  const media = window.matchMedia?.(narrowNavigationQuery)
  media?.addEventListener('change', onChange)
  return () => media?.removeEventListener('change', onChange)
}
function isNarrowNavigation() {
  return window.matchMedia?.(narrowNavigationQuery).matches ?? window.innerWidth <= 960
}

function subscribeDesktopScale(onChange: () => void) {
  window.addEventListener('resize', onChange)
  return () => window.removeEventListener('resize', onChange)
}

const desktopBaselineWidth = 1920
const desktopMinScaleWidth = 1280
const desktopBaselineChromeTolerance = 24
const desktopMaxScale = 1.5

function desktopScale() {
  // Use outerWidth (stable across native browser zoom) as the desktop composition baseline.
  // Never scale from innerWidth, which shrinks under browser zoom and cancels magnification.
  // Snap within +/-24px of 1920 so OS window borders stay exact 1x without a large discontinuity.
  const windowWidth = window.outerWidth
  if (!Number.isFinite(windowWidth) || windowWidth < desktopMinScaleWidth) return 1
  if (Math.abs(windowWidth - desktopBaselineWidth) <= desktopBaselineChromeTolerance) return 1
  return Math.min(desktopMaxScale, windowWidth / desktopBaselineWidth)
}

function desktopTypeViewportUnit() {
  // Provide a stable 1% desktop width unit from outerWidth so fluid clamp() font sizes
  // preserve desktop composition at 100% zoom without shrinking under native browser zoom.
  const windowWidth = window.outerWidth
  if (!Number.isFinite(windowWidth) || windowWidth <= 0) return undefined
  return `${Math.round(windowWidth) / 100}px`
}

export function useShellViewport() {
  const narrowNavigation = useSyncExternalStore(subscribeNavigationWidth, isNarrowNavigation)
  const scale = useSyncExternalStore(subscribeDesktopScale, desktopScale)
  const typeViewportUnit = useSyncExternalStore(subscribeDesktopScale, desktopTypeViewportUnit)
  return { narrowNavigation, scale, typeViewportUnit }
}
