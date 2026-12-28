import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useEffect, useState } from 'react'
import {
  createMemoryRouter,
  MemoryRouter,
  RouterProvider,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { F5VisualShell } from './F5VisualShell'
import { waapiMotion } from '../motion/waapiRuntime'
import { preloadPlayerRoute, preloadPlayerRouteIntent } from '../routes/preloadPlayerRoute'

vi.mock('../motion/useDetailsDisclosureMotion', () => ({ useDetailsDisclosureMotion: vi.fn() }))
vi.mock('../motion/useStateTransitionMotion', () => ({ useStateTransitionMotion: vi.fn() }))
vi.mock('../routes/preloadPlayerRoute', () => ({
  preloadPlayerRoute: vi.fn(),
  preloadPlayerRouteIntent: vi.fn(),
}))

function mockWidth(initial: boolean) {
  let narrow = initial
  const listeners = new Set<() => void>()
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({
      get matches() {
        return narrow
      },
      addEventListener: (_event: string, callback: () => void) => listeners.add(callback),
      removeEventListener: (_event: string, callback: () => void) => listeners.delete(callback),
    })),
  )
  return (next: boolean) =>
    act(() => {
      narrow = next
      listeners.forEach((listener) => listener())
    })
}

function Harness({
  navigationPending = false,
  loading = false,
}: {
  navigationPending?: boolean
  loading?: boolean
}) {
  const [open, setOpen] = useState(false)
  const location = useLocation()
  useEffect(() => {
    // Mirrors AppShell's route-heading focus ownership.
    document.querySelector<HTMLElement>('h1')?.focus()
  }, [location.pathname])
  return (
    <F5VisualShell
      navigationPending={navigationPending}
      currentPath={location.pathname}
      currentTitle="首页"
      currentVersion="测试"
      account={{
        hydrating: false,
        status: 'ready',
        name: '',
        agentCount: 0,
        discCount: 0,
        hasAccount: false,
      }}
      systemStatus="ready"
      sidebarOpen={open}
      closeSidebar={() => setOpen(false)}
      toggleSidebar={() => setOpen((value) => !value)}
      isPrimaryCurrent={(path) => path === location.pathname}
    >
      {loading && <span hidden data-route-content-loading />}
      <h1 tabIndex={-1}>页面内容</h1>
      <button>页面操作</button>
    </F5VisualShell>
  )
}

function developmentEntry(navigationPending: boolean, loading: boolean) {
  return (
    <MemoryRouter initialEntries={['/development']}>
      <Harness navigationPending={navigationPending} loading={loading} />
    </MemoryRouter>
  )
}

function setup() {
  return render(
    <MemoryRouter>
      <Harness />
    </MemoryRouter>,
  )
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

it('keeps the palette across player routes and restores explicit choices on the next visit', () => {
  const key = 'soda-terminal:palette:v1'
  const saved = localStorage.getItem(key)
  const previous = document.documentElement.dataset.sodaPalette
  mockWidth(false)
  try {
    localStorage.removeItem(key)
    const shell = setup()
    const frame = screen.getByRole('main')
    fireEvent.click(screen.getByRole('button', { name: '切换到深色' }))
    const nav = screen.getByRole('navigation', { name: '主导航' })
    for (const name of ['队伍配装', '驱动盘分析', '代理人养成', '首页']) {
      fireEvent.click(within(nav).getByRole('link', { name }))
      expect(screen.getByRole('main')).toBe(frame)
      expect(frame.closest('.f5v-shell')).toHaveAttribute('data-palette', 'dark')
      expect(document.documentElement).toHaveAttribute('data-soda-palette', 'dark')
    }
    shell.unmount()
    setup()
    fireEvent.click(screen.getByRole('button', { name: '切换到浅色' }))
    expect(localStorage.getItem(key)).toBe('light')
    expect(document.documentElement).toHaveAttribute('data-soda-palette', 'light')
  } finally {
    if (previous === undefined) delete document.documentElement.dataset.sodaPalette
    else document.documentElement.dataset.sodaPalette = previous
    if (saved === null) localStorage.removeItem(key)
    else localStorage.setItem(key, saved)
  }
})

describe('F5VisualShell narrow navigation', () => {
  it('reveals a ready route once, keeping keyboard focus and respecting preference changes', async () => {
    const narrowAndReduce = mockWidth(false)
    const user = userEvent.setup()
    const router = createMemoryRouter([{ path: '*', element: <Harness /> }])
    const animate = vi.spyOn(waapiMotion, 'fromTo')
    const transition = vi.fn((update: () => Promise<void>) => ({
      finished: update(),
      skipTransition: vi.fn(),
    }))
    vi.stubGlobal('CSS', { ...window.CSS, supports: () => true })
    Object.defineProperty(document, 'startViewTransition', {
      configurable: true,
      value: transition,
    })
    try {
      render(<RouterProvider router={router} />)
      const frame = screen.getByRole('main')
      const heading = within(frame).getByRole('heading')
      const rail = screen.getByRole('navigation', { name: '主导航' })
      const assets = within(rail).getByRole('link', { name: '我的资产' })
      assets.focus()
      await user.keyboard('{Enter}')
      await vi.waitFor(() => expect(assets).toHaveAttribute('aria-current', 'page'))
      await vi.waitFor(() =>
        expect(animate.mock.calls.some(([targets]) => targets.includes(heading))).toBe(true),
      )
      expect(transition).not.toHaveBeenCalled()
      expect(heading).toHaveFocus()
      expect(animate.mock.calls.some(([targets]) => targets.includes(frame))).toBe(true)
      expect(screen.getByRole('main')).toBe(frame)
      animate.mockClear()
      await user.click(assets)
      expect(animate.mock.calls.some(([targets]) => targets.includes(frame))).toBe(false)
      expect(transition).not.toHaveBeenCalled()
      narrowAndReduce(true)
      const mobile = screen.getByRole('navigation', { name: '移动端主导航' })
      await user.click(within(mobile).getByRole('link', { name: '队伍' }))
      expect(router.state.location.pathname).toBe('/loadouts/team')
      expect(transition).not.toHaveBeenCalled()
    } finally {
      Reflect.deleteProperty(document, 'startViewTransition')
      animate.mockRestore()
      router.dispose()
    }
  })

  it('replaces the route icon on repeated navigation without remounting the workspace', () => {
    mockWidth(false)
    setup()
    const frame = screen.getByRole('main')
    for (const name of ['我的资产', '代理人养成', '队伍配装', '驱动盘分析', '首页']) {
      const rail = screen.getByRole('navigation', { name: '主导航' })
      fireEvent.click(within(rail).getByRole('link', { name }))
      expect(screen.getByRole('banner').querySelectorAll('.f5v-location__mark')).toHaveLength(1)
      expect(screen.getByRole('main')).toBe(frame)
    }
  })

  it('keeps the location label mounted when switching between asset categories', () => {
    mockWidth(false)
    function Categories() {
      const navigate = useNavigate()
      return (
        <>
          <button onClick={() => navigate('/assets/wengines')}>切换音擎</button>
          <Harness />
        </>
      )
    }
    render(
      <MemoryRouter initialEntries={['/assets/agents']}>
        <Categories />
      </MemoryRouter>,
    )
    const label = screen.getByRole('banner').querySelector('.f5v-location strong')
    expect(label).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '切换音擎' }))
    expect(screen.getByRole('banner').querySelector('.f5v-location strong')).toBe(label)
  })

  it('keeps current content, keeps location pill clean, and activates the seam track for a pending route', async () => {
    mockWidth(false)
    const { container, rerender } = render(
      <MemoryRouter>
        <Harness navigationPending />
      </MemoryRouter>,
    )
    expect(screen.getByText('页面内容')).toBeVisible()
    expect(screen.getByText('页面操作')).toBeEnabled()
    expect(screen.getByRole('main')).toHaveAttribute('aria-busy', 'true')
    expect(screen.queryByText('正在打开页面…')).not.toBeInTheDocument()
    expect(container.querySelector('.f5v-route-track')).not.toHaveAttribute('data-pending')
    const status = await screen.findByText('正在打开页面…', {}, { timeout: 4000 })
    expect(status).toBeInTheDocument()
    expect(container.querySelector('.f5v-location')).not.toContainElement(status)
    expect(container.querySelector('.f5v-route-track')).toHaveAttribute('data-pending', 'true')
    rerender(
      <MemoryRouter>
        <Harness />
      </MemoryRouter>,
    )
    expect(screen.getByRole('main')).not.toHaveAttribute('aria-busy')
    expect(screen.queryByText('正在打开页面…')).not.toBeInTheDocument()
    expect(container.querySelector('.f5v-route-track')).not.toHaveAttribute('data-pending')
  })

  it('keeps one pending interval across router and nested loads, including a second fallback before paint', async () => {
    mockWidth(false)
    vi.useFakeTimers()
    const animate = vi.spyOn(waapiMotion, 'fromTo')
    try {
      const { rerender } = render(developmentEntry(true, false))
      const frame = screen.getByRole('main')
      const entrances = () => animate.mock.calls.filter(([targets]) => targets.includes(frame))
      act(() => vi.advanceTimersByTime(220))
      rerender(developmentEntry(false, true))
      expect(frame).toHaveAttribute('aria-busy', 'true')
      expect(screen.queryByText('正在打开页面…')).toBeNull()
      act(() => vi.advanceTimersByTime(30))
      const status = screen.getByText('正在打开页面…')
      await act(async () => rerender(developmentEntry(false, false)))
      rerender(developmentEntry(false, true))
      act(() => vi.advanceTimersByTime(32))
      expect(screen.getByText('正在打开页面…')).toBe(status)
      expect(entrances()).toHaveLength(0)
      await act(async () => rerender(developmentEntry(false, false)))
      act(() => vi.advanceTimersByTime(32))
      expect(frame).not.toHaveAttribute('aria-busy')
      expect(status).not.toBeInTheDocument()
      expect(entrances()).toHaveLength(1)
      expect(entrances()[0]?.slice(1, 3)).toEqual([{ opacity: 0 }, { opacity: 1 }])
      rerender(developmentEntry(true, false))
      rerender(developmentEntry(false, false))
      act(() => vi.advanceTimersByTime(300))
      expect(entrances()).toHaveLength(1)
      expect(screen.queryByText('正在打开页面…')).toBeNull()
    } finally {
      animate.mockRestore()
      vi.useRealTimers()
    }
  })

  it('prevents a one-frame flash without ever hiding slow content or its feedback', async () => {
    mockWidth(false)
    vi.useFakeTimers()
    try {
      const { rerender } = render(developmentEntry(true, false))
      const frame = screen.getByRole('main')
      rerender(developmentEntry(false, true))
      expect(frame).not.toHaveAttribute('data-route-hold')
      await act(async () => rerender(developmentEntry(false, false)))
      expect(frame).toHaveAttribute('data-route-hold')
      act(() => vi.advanceTimersByTime(32))
      expect(frame).not.toHaveAttribute('data-route-hold')
      rerender(developmentEntry(true, false))
      act(() => vi.advanceTimersByTime(260))
      expect(screen.getByText('正在打开页面…')).toBeInTheDocument()
      rerender(developmentEntry(false, true))
      expect(frame).not.toHaveAttribute('data-route-hold')
      act(() => vi.advanceTimersByTime(250))
      expect(frame).not.toHaveAttribute('data-route-hold')
      expect(frame).toHaveAttribute('aria-busy', 'true')
      expect(screen.getByText('正在打开页面…')).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it('keeps slow direct entry feedback with reduced motion and skips the reveal', async () => {
    mockWidth(true)
    vi.useFakeTimers()
    const animate = vi.spyOn(waapiMotion, 'fromTo')
    try {
      const { rerender } = render(developmentEntry(false, true))
      const frame = screen.getByRole('main')
      act(() => vi.advanceTimersByTime(250))
      expect(screen.getByText('正在打开页面…')).toBeInTheDocument()
      await act(async () => rerender(developmentEntry(false, false)))
      act(() => vi.advanceTimersByTime(32))
      expect(frame).not.toHaveAttribute('aria-busy')
      expect(animate.mock.calls.some(([targets]) => targets.includes(frame))).toBe(false)
    } finally {
      animate.mockRestore()
      vi.useRealTimers()
    }
  })

  it('forwards content navigation intent without running the click action', () => {
    mockWidth(false)
    setup()
    vi.mocked(preloadPlayerRouteIntent).mockClear()
    const action = screen.getByText('页面操作')
    fireEvent.pointerOver(action)
    expect(preloadPlayerRouteIntent).toHaveBeenCalledWith(action)
    fireEvent.focus(action)
    expect(preloadPlayerRouteIntent).toHaveBeenCalledTimes(2)
  })

  it('warms only enabled local destinations, including callback buttons and nested link content', async () => {
    const actual = await vi.importActual<typeof import('../routes/preloadPlayerRoute')>(
      '../routes/preloadPlayerRoute',
    )
    const warm = vi.fn()
    const { container } = render(
      <div>
        <a href="/development/agent-billy/loadouts?plan=one">
          <span>比较入口</span>
        </a>
        <button data-player-route="/loadouts/plans/saved-one">已存方案</button>
        <button disabled data-player-route="/loadouts/team/blocked">
          不可操作
        </button>
        <a href="https://example.org/development">外部链接</a>
      </div>,
    )
    for (const control of container.querySelectorAll('span, button, a[href^="https"]'))
      actual.preloadPlayerRouteIntent(control, warm)
    expect(warm.mock.calls).toEqual([
      ['/development/agent-billy/loadouts'],
      ['/loadouts/plans/saved-one'],
    ])
  })

  it('uses stable outerWidth for desktop composition scaling without canceling native browser zoom', () => {
    const resizeNarrow = mockWidth(false)
    vi.stubGlobal('outerWidth', 1440)
    vi.stubGlobal('innerWidth', 1440)
    const { container } = setup()
    const shell = container.querySelector<HTMLElement>('.f5v-shell')!
    const navigation = screen.getByRole('navigation', { name: '主导航' })
    expect(Number(shell.style.getPropertyValue('--soda-ui-scale'))).toBeCloseTo(0.75)
    expect(shell.style.getPropertyValue('--soda-type-vw')).toBe('14.4px')

    // 1440/1600 desktop windows preserve baseline composition (tolerating OS frame width)
    // while keeping scale and fluid typography unit fixed when native browser zoom shrinks innerWidth.
    vi.stubGlobal('outerWidth', 1456)
    for (const innerWidth of [1440, 1309, 1152]) {
      vi.stubGlobal('innerWidth', innerWidth)
      fireEvent.resize(window)
      expect(Number(shell.style.getPropertyValue('--soda-ui-scale'))).toBeCloseTo(1456 / 1920)
      expect(shell.style.getPropertyValue('--soda-type-vw')).toBe('14.56px')
    }

    vi.stubGlobal('outerWidth', 1600)
    for (const innerWidth of [1600, 1455, 1280]) {
      vi.stubGlobal('innerWidth', innerWidth)
      fireEvent.resize(window)
      expect(Number(shell.style.getPropertyValue('--soda-ui-scale'))).toBeCloseTo(1600 / 1920)
      expect(shell.style.getPropertyValue('--soda-type-vw')).toBe('16px')
    }

    // Approach 1920 continuously without a large jump, then hold 1x around 1920 (+/-24px frame).
    for (const outerWidth of [1280, 1880]) {
      vi.stubGlobal('outerWidth', outerWidth)
      fireEvent.resize(window)
      expect(Number(shell.style.getPropertyValue('--soda-ui-scale'))).toBeCloseTo(outerWidth / 1920)
      expect(shell.style.getPropertyValue('--soda-type-vw')).toBe(`${outerWidth / 100}px`)
    }

    for (const outerWidth of [1896, 1920, 1936, 1944]) {
      vi.stubGlobal('outerWidth', outerWidth)
      fireEvent.resize(window)
      expect(shell.style.getPropertyValue('--soda-ui-scale')).toBe('1')
      expect(shell.style.getPropertyValue('--soda-type-vw')).toBe(`${outerWidth / 100}px`)
    }
    vi.stubGlobal('outerWidth', 1936)
    for (const innerWidth of [1920, 1745, 1536, 1280]) {
      vi.stubGlobal('innerWidth', innerWidth)
      fireEvent.resize(window)
      expect(shell.style.getPropertyValue('--soda-ui-scale')).toBe('1')
      expect(shell.style.getPropertyValue('--soda-type-vw')).toBe('19.36px')
    }

    // 2560 ultra-wide windows scale cleanly and remain fixed across native zoom levels.
    vi.stubGlobal('outerWidth', 2560)
    fireEvent.resize(window)
    expect(Number(shell.style.getPropertyValue('--soda-ui-scale'))).toBeCloseTo(2560 / 1920)
    expect(shell.style.getPropertyValue('--soda-type-vw')).toBe('25.6px')

    vi.stubGlobal('outerWidth', 2578)
    for (const innerWidth of [2560, 2327, 2048, 1707, 1463]) {
      vi.stubGlobal('innerWidth', innerWidth)
      fireEvent.resize(window)
      expect(Number(shell.style.getPropertyValue('--soda-ui-scale'))).toBeCloseTo(2578 / 1920)
      expect(shell.style.getPropertyValue('--soda-type-vw')).toBe('25.78px')
    }

    vi.stubGlobal('outerWidth', 3840)
    fireEvent.resize(window)
    expect(Number(shell.style.getPropertyValue('--soda-ui-scale'))).toBe(1.5)
    expect(shell.style.getPropertyValue('--soda-type-vw')).toBe('38.4px')

    // Narrow viewports reset to 1x and omit --soda-type-vw so fluid clamp() falls back to 1vw.
    resizeNarrow(true)
    expect(shell.style.getPropertyValue('--soda-ui-scale')).toBe('1')
    expect(shell.style.getPropertyValue('--soda-type-vw')).toBe('')
    vi.stubGlobal('outerWidth', 1440)
    fireEvent.resize(window)
    expect(shell.style.getPropertyValue('--soda-ui-scale')).toBe('1')
    expect(shell.style.getPropertyValue('--soda-type-vw')).toBe('')
    vi.stubGlobal('outerWidth', 390)
    fireEvent.resize(window)
    expect(shell.style.getPropertyValue('--soda-ui-scale')).toBe('1')
    expect(shell.style.getPropertyValue('--soda-type-vw')).toBe('')

    // Invalid or unset outerWidth values safely fall back to 1x and omit --soda-type-vw.
    resizeNarrow(false)
    for (const outerWidth of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      vi.stubGlobal('outerWidth', outerWidth)
      fireEvent.resize(window)
      expect(shell.style.getPropertyValue('--soda-ui-scale')).toBe('1')
      expect(shell.style.getPropertyValue('--soda-type-vw')).toBe('')
    }
    for (const outerWidth of [1024, 1279]) {
      vi.stubGlobal('outerWidth', outerWidth)
      fireEvent.resize(window)
      expect(shell.style.getPropertyValue('--soda-ui-scale')).toBe('1')
      expect(shell.style.getPropertyValue('--soda-type-vw')).toBe(`${outerWidth / 100}px`)
    }

    expect(screen.getByRole('navigation', { name: '主导航' })).toBe(navigation)
    expect(within(navigation).getByRole('link', { name: '首页' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(
      within(screen.getByLabelText('账号状态')).getByText('0 名代理人 · 0 张驱动盘'),
    ).toBeInTheDocument()
  })

  it('keeps sidebar hover and keyboard traversal from loading destination modules', () => {
    mockWidth(false)
    setup()
    expect(preloadPlayerRoute).not.toHaveBeenCalled()
    const development = screen.getByRole('link', { name: '代理人养成' })
    fireEvent.pointerEnter(development)
    fireEvent.focus(development)
    expect(preloadPlayerRoute).not.toHaveBeenCalled()
    vi.mocked(preloadPlayerRouteIntent).mockClear()
    fireEvent.pointerDown(development)
    expect(preloadPlayerRouteIntent).toHaveBeenCalledWith(development)
  })

  it('hides the closed rail from assistive technology and makes its controls inert', () => {
    mockWidth(true)
    const { container } = setup()
    expect(screen.queryByRole('navigation', { name: '主导航' })).not.toBeInTheDocument()
    expect(container.querySelector('.f5v-rail')).toHaveAttribute('inert')
    expect(screen.getByRole('button', { name: '打开导航' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
  })

  it('focuses and traps the open navigation, then restores the menu on Escape', async () => {
    mockWidth(true)
    const user = userEvent.setup()
    const { container } = setup()
    await user.click(screen.getByRole('button', { name: '打开导航' }))
    const dialog = screen.getByRole('dialog', { name: '主导航' })
    expect(within(dialog).getByRole('button', { name: '关闭导航' })).toHaveFocus()
    expect(container.querySelector('.f5v-content')).toHaveAttribute('inert')
    const first = within(dialog).getByRole('link', { name: 'Soda Terminal 首页' })
    const last = within(dialog).getByRole('link', { name: '帮助与隐私' })
    first.focus()
    await user.tab({ shift: true })
    expect(last).toHaveFocus()
    await user.tab()
    expect(first).toHaveFocus()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: '打开导航' })).toHaveFocus()
    expect(container.querySelector('.f5v-content')).not.toHaveAttribute('inert')
  })

  it('leaves route-heading focus to AppShell when a navigation link changes pages', async () => {
    mockWidth(true)
    const user = userEvent.setup()
    setup()
    await user.click(screen.getByRole('button', { name: '打开导航' }))
    await user.click(within(screen.getByRole('dialog')).getByRole('link', { name: '代理人养成' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '页面内容' })).toHaveFocus()
  })

  it('scrolls the scanner page from its initial heading with standard keyboard keys', () => {
    mockWidth(false)
    render(
      <MemoryRouter initialEntries={['/system/scanner']}>
        <Harness />
      </MemoryRouter>,
    )
    const main = screen.getByRole('main')
    Object.defineProperty(main, 'clientHeight', { configurable: true, value: 400 })
    Object.defineProperty(main, 'scrollHeight', { configurable: true, value: 1200 })
    main.scrollTop = 0
    const heading = screen.getByRole('heading', { name: '页面内容' })

    fireEvent.keyDown(heading, { key: 'PageDown' })
    expect(main.scrollTop).toBe(360)
    fireEvent.keyDown(heading, { key: 'ArrowDown' })
    expect(main.scrollTop).toBe(400)
    fireEvent.keyDown(heading, { key: 'End' })
    expect(main.scrollTop).toBe(800)
    fireEvent.keyDown(heading, { key: 'Home' })
    expect(main.scrollTop).toBe(0)
    expect(screen.getByRole('button', { name: '页面操作' })).toBeEnabled()
  })

  it('exposes stable route-section metadata on the shell for cross-route tonal continuity', () => {
    mockWidth(false)
    for (const [entry, expectedSection] of [
      ['/', 'home'],
      ['/assets/agents', 'assets'],
      ['/development/agent-billy', 'development'],
      ['/loadouts/team', 'teams'],
      ['/warehouse/discs', 'warehouse'],
      ['/system/help', 'system'],
    ] as const) {
      const { container, unmount } = render(
        <MemoryRouter initialEntries={[entry]}>
          <Harness />
        </MemoryRouter>,
      )
      expect(container.querySelector('.f5v-shell')).toHaveAttribute(
        'data-route-section',
        expectedSection,
      )
      unmount()
    }
  })

  it('keeps desktop navigation accessible and responds to crossing the CSS breakpoint', () => {
    const resize = mockWidth(false)
    const { container } = setup()
    expect(screen.getByRole('navigation', { name: '主导航' })).toBeInTheDocument()
    expect(container.querySelector('.f5v-rail')).not.toHaveAttribute('inert')
    resize(true)
    expect(screen.queryByRole('navigation', { name: '主导航' })).not.toBeInTheDocument()
    resize(false)
    expect(screen.getByRole('navigation', { name: '主导航' })).toBeInTheDocument()
    expect(container.querySelector('.f5v-content')).not.toHaveAttribute('inert')
    expect(window.matchMedia).toHaveBeenCalledWith('(max-width: 960px)')
  })
})
