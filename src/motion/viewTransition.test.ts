import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, render } from '@testing-library/react'
import { createElement } from 'react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { runViewTransition, withWorkspaceTransitions } from './viewTransition'

describe('progressive View Transitions wrapper', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    Reflect.deleteProperty(document, 'startViewTransition')
  })

  it('handles an interrupted snapshot without replacing the global document or losing the next route', async () => {
    const ready = Promise.reject(new DOMException('reversed', 'AbortError'))
    const start = vi.fn(() => ({ ready, finished: Promise.resolve() }))
    Object.defineProperty(document, 'startViewTransition', { configurable: true, value: start })
    const source = createMemoryRouter([{ path: '*' }])
    const router = withWorkspaceTransitions(source)
    try {
      expect(document.startViewTransition).toBe(start)
      expect(source.window).toBe(window)
      await router.window!.document.startViewTransition(() => {}).finished
      expect(start).toHaveBeenCalledTimes(1)
      await router.navigate('/development')
      expect(router.state.location).toBe(source.state.location)
      expect(router.state.location.pathname).toBe('/development')
    } finally {
      router.dispose()
    }
  })

  it('uses native snapshots for deep links while keeping filters, redirects and reduced motion immediate', async () => {
    let reduced = false
    vi.stubGlobal('matchMedia', () => ({ matches: reduced }))
    vi.stubGlobal('CSS', { supports: () => true })
    Object.defineProperty(document, 'startViewTransition', { configurable: true, value: vi.fn() })
    const router = withWorkspaceTransitions(
      createMemoryRouter([{ path: '*' }], { initialEntries: ['/loadouts/team'] }),
    )
    const snapshots: string[] = []
    router.subscribe((state, options) => {
      if (options.viewTransitionOpts) snapshots.push(state.location.pathname)
    })
    try {
      await router.navigate('/loadouts/team/abc', { state: { fromPicker: true } })
      expect(router.state.location.state).toEqual({ fromPicker: true })
      await router.navigate('/loadouts/team/abc?filter=1')
      await router.navigate('/loadouts/team', { replace: true })
      await router.navigate('/warehouse/discs', { viewTransition: false })
      await router.navigate({ pathname: '/development' })
      reduced = true
      await router.navigate('/assets/agents')
      expect(router.state.location.pathname).toBe('/assets/agents')
      expect(snapshots).toEqual(['/loadouts/team/abc', '/development'])
    } finally {
      router.dispose()
    }
  })

  it('keeps the latest navigation when an older native capture calls back late', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    vi.stubGlobal('CSS', { supports: () => true })
    const captures: (() => void)[] = []
    const start = vi.fn((update: () => void | Promise<void>) => {
      // Skipping a native animation still runs its update callback.
      const finished = new Promise<void>((resolve) => {
        captures.push(() => resolve(update()))
      })
      return { ready: finished, finished, skipTransition: vi.fn() }
    })
    Object.defineProperty(document, 'startViewTransition', { configurable: true, value: start })
    let finishLoad!: () => void
    const loading = new Promise<null>((resolve) => {
      finishLoad = () => resolve(null)
    })
    const router = withWorkspaceTransitions(
      createMemoryRouter([
        { path: '/', element: 'Home' },
        { path: '/system/scanner', loader: () => loading, element: 'Scanner' },
        { path: '/system/help', element: 'Help' },
        {
          path: '/failed',
          loader: () => Promise.reject(new Error('unavailable')),
          errorElement: 'Load failed',
        },
      ]),
    )
    const view = render(createElement(RouterProvider, { router }))
    try {
      let navigation!: Promise<void>
      act(() => {
        navigation = router.navigate('/system/scanner')
      })
      expect(router.state.navigation.state).toBe('loading')
      expect(view.container).toHaveTextContent('Home')
      expect(start).not.toHaveBeenCalled()
      await act(async () => {
        finishLoad()
        await navigation
      })
      expect(start).toHaveBeenCalledOnce()
      await act(() => router.navigate('/system/help', { replace: true }))
      expect(view.container).toHaveTextContent('Help')
      await act(async () => captures[0]!())
      expect(router.state.location.pathname).toBe('/system/help')
      expect(view.container).toHaveTextContent('Help')

      // A back navigation gets its own capture while the next click is still in flight.
      await act(() => router.navigate('/system/scanner'))
      await act(() => router.navigate(-1))
      expect(start).toHaveBeenCalledTimes(3)
      await act(async () => captures[1]!())
      expect(view.container).toHaveTextContent('Help')
      await act(async () => captures[2]!())
      expect(view.container).toHaveTextContent('Help')
      await act(() => router.navigate(1))
      await act(async () => captures[3]!())
      expect(view.container).toHaveTextContent('Scanner')
      await act(() => router.navigate('/failed'))
      await act(async () => captures[4]!())
      expect(view.container).toHaveTextContent('Load failed')
    } finally {
      view.unmount()
      router.dispose()
    }
  })

  it('executes synchronously and routes focus when startViewTransition is unavailable', () => {
    const heading = document.createElement('h2')
    heading.tabIndex = -1
    document.body.append(heading)
    const update = vi.fn()
    runViewTransition(update, { focusTarget: heading })
    expect(update).toHaveBeenCalledTimes(1)
    expect(heading).toHaveFocus()
    heading.remove()
  })

  it('wraps updates in document.startViewTransition when supported and motion is allowed', async () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({ matches: false })),
    )
    const heading = document.createElement('h2')
    heading.tabIndex = -1
    document.body.append(heading)
    const startViewTransition = vi.fn((cb: () => void) => {
      cb()
      return { finished: Promise.resolve() }
    })
    Object.defineProperty(document, 'startViewTransition', { configurable: true, value: startViewTransition })

    const update = vi.fn()
    runViewTransition(update, { focusTarget: heading })
    expect(startViewTransition).toHaveBeenCalledTimes(1)
    expect(update).toHaveBeenCalledTimes(1)
    await Promise.resolve()
    expect(heading).toHaveFocus()
    heading.remove()
  })

  it('bypasses startViewTransition when system prefers reduced motion', () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({ matches: true })),
    )
    const startViewTransition = vi.fn()
    Object.defineProperty(document, 'startViewTransition', { configurable: true, value: startViewTransition })

    const update = vi.fn()
    runViewTransition(update)
    expect(startViewTransition).not.toHaveBeenCalled()
    expect(update).toHaveBeenCalledTimes(1)
  })
})
