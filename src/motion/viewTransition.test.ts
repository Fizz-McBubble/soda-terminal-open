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
    Reflect.deleteProperty(HTMLElement.prototype, 'animate')
  })

  function liveFrame() {
    const finishes: (() => void)[] = []
    const cancel = vi.fn()
    const animate = vi.fn(() => ({
      finished: new Promise<void>((resolve) => finishes.push(resolve)),
      cancel,
    }))
    const frame = document.createElement('main')
    frame.className = 'f5v-page-frame'
    document.body.append(frame)
    Object.defineProperty(HTMLElement.prototype,'animate',{ configurable: true, value: animate })
    return { frame, finishes, cancel, animate }
  }

  it('leaves the real document live, even when workspace animation startup fails', async () => {
    const start = vi.fn()
    Object.defineProperty(document, 'startViewTransition', { configurable: true, value: start })
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    const { frame, animate } = liveFrame()
    animate.mockImplementationOnce(() => {throw new Error('unavailable')})
    const source = createMemoryRouter([{ path: '*' }])
    const router = withWorkspaceTransitions(source)
    const delivered = vi.fn()
    const unsubscribe = router.subscribe(delivered)
    try {
      expect(router.window).toBe(window)
      expect(document.startViewTransition).toBe(start)
      await router.navigate('/development')
      expect(animate).toHaveBeenCalledOnce()
      expect(delivered).toHaveBeenCalledOnce()
      expect(start).not.toHaveBeenCalled()
      expect(router.state.location).toBe(source.state.location)
      expect(router.state.location.pathname).toBe('/development')
    } finally {
      unsubscribe()
      router.dispose()
      frame.remove()
    }
  })

  it('animates deep links, keeping filters, redirects, opt-outs and reduced motion immediate', async () => {
    let reduced = false
    vi.stubGlobal('matchMedia', () => ({ matches: reduced }))
    const { frame, animate, finishes } = liveFrame()
    const router = withWorkspaceTransitions(
      createMemoryRouter([{ path: '*' }], { initialEntries: ['/loadouts/team'] }),
    )
    const paths: string[] = []
    const unsubscribe = router.subscribe((state, options) => {
      expect(options.viewTransitionOpts).toBeUndefined()
      paths.push(state.location.pathname)
    })
    try {
      await router.navigate('/loadouts/team/abc', { state: { fromPicker: true } })
      expect(router.state.location.state).toEqual({ fromPicker: true })
      expect(paths).toEqual([])
      expect(animate).toHaveBeenCalledWith([{opacity:1},{opacity:0}],expect.objectContaining({duration:110}))
      finishes[0]!()
      await Promise.resolve()
      await router.navigate('/loadouts/team/abc?filter=1')
      await router.navigate('/loadouts/team', { replace: true })
      await router.navigate('/warehouse/discs', { viewTransition: false })
      expect(animate).toHaveBeenCalledOnce()
      expect(paths).toEqual(['/loadouts/team/abc','/loadouts/team/abc','/loadouts/team','/warehouse/discs'])
      await router.navigate({ pathname: '/development' })
      finishes[1]!()
      await Promise.resolve()
      reduced = true
      await router.navigate('/assets/agents')
      expect(paths.slice(-2)).toEqual(['/development','/assets/agents'])
      expect(animate).toHaveBeenCalledTimes(2)
    } finally {
      unsubscribe()
      router.dispose()
      frame.remove()
    }
  })

  it('keeps the last click, POP and route errors while a previous exit is unfinished', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    const { frame, animate, finishes, cancel } = liveFrame()
    const start = vi.fn()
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
      expect(animate).toHaveBeenCalledOnce()
      expect(view.container).toHaveTextContent('Home')
      await act(() => router.navigate('/system/help', {replace:true}))
      expect(cancel).toHaveBeenCalledOnce()
      expect(view.container).toHaveTextContent('Help')
      await act(async () => finishes[0]!())
      expect(router.state.location.pathname).toBe('/system/help')
      expect(view.container).toHaveTextContent('Help')
      await act(() => router.navigate('/system/scanner'))
      await act(() => router.navigate(-1))
      await act(async () => finishes[1]!())
      expect(view.container).toHaveTextContent('Help')
      await act(() => router.navigate(1))
      await act(async () => finishes[2]!())
      expect(view.container).toHaveTextContent('Scanner')
      await act(() => router.navigate('/failed'))
      expect(start).not.toHaveBeenCalled()
      expect(view.container).toHaveTextContent('Load failed')
    } finally {
      frame.remove()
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
