import { useLayoutEffect, useRef } from 'react'
import type { Location } from 'react-router-dom'
import { afterRouteLayout } from './afterRouteLayout'

export function useBrowsePosition(
  location: Location,
  isF5Slice: boolean,
  accountId: string | null | undefined,
) {
  const browsePositions = useRef(new Map<string, { frame: number; content: number }>())
  const browsePositionKey = [
    '/development',
    '/assets/agents',
    '/assets/wengines',
    '/assets/discs',
  ].includes(location.pathname)
    ? `${accountId ?? 'no-account'}:${location.pathname}${location.search}`
    : null

  useLayoutEffect(() => {
    // Saving updates the candidate query string without leaving the workbench.
    if (location.state?.preserveWorkbenchPosition) return
    const positions = browsePositions.current
    const saved = browsePositionKey ? positions.get(browsePositionKey) : undefined
    const scrollOwner = document.querySelector<HTMLElement>('[data-f5-scroll-owner]')
    const pageContent = document.querySelector<HTMLElement>('.f5v-page-content')
    const remember = () => {
      if (browsePositionKey)
        positions.set(browsePositionKey, {
          frame: scrollOwner?.scrollTop ?? 0,
          content: pageContent?.scrollTop ?? 0,
        })
    }
    scrollOwner?.addEventListener('scroll', remember, { passive: true })
    pageContent?.addEventListener('scroll', remember, { passive: true })
    const cancelRestore = afterRouteLayout(() => {
      if (location.hash) {
        // Only ordinary anchor fragments participate in route restoration. Tooling
        // integrations may put parameter payloads in the fragment, which are not
        // valid CSS selectors and must not break the rendered route.
        const anchorId = location.hash.startsWith('#') ? location.hash.slice(1) : location.hash
        if (/^[A-Za-z][A-Za-z0-9_-]*$/.test(anchorId)) {
          document.getElementById(anchorId)?.scrollIntoView()
        }
        return
      }
      if (isF5Slice) {
        if (typeof scrollOwner?.scrollTo === 'function')
          scrollOwner.scrollTo({ top: saved?.frame ?? 0 })
        else if (scrollOwner) scrollOwner.scrollTop = saved?.frame ?? 0
        if (typeof pageContent?.scrollTo === 'function')
          pageContent.scrollTo({ top: saved?.content ?? 0 })
        else if (pageContent) pageContent.scrollTop = saved?.content ?? 0
      }
      if (!navigator.userAgent.includes('jsdom')) window.scrollTo({ top: 0, left: 0 })
      document.documentElement.scrollTop = 0
      document.body.scrollTop = 0
    })
    return () => {
      cancelRestore()
      scrollOwner?.removeEventListener('scroll', remember)
      pageContent?.removeEventListener('scroll', remember)
    }
  }, [
    isF5Slice,
    browsePositionKey,
    location.hash,
    location.pathname,
    location.search,
    location.state?.preserveWorkbenchPosition,
  ])
}
