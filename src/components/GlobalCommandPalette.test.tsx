import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import GlobalCommandPalette from './GlobalCommandPalette'
import { F5VisualShell } from './F5VisualShell'
import { resetAppLocaleForTest } from '../i18n'

function LocationProbe() {
  const loc = useLocation()
  return <output data-testid="location">{`${loc.pathname}${loc.search}${loc.hash}`}</output>
}

function openPalette() {
  const onClose = vi.fn()
  const view = render(
    <MemoryRouter initialEntries={['/assets/agents']}>
      <LocationProbe />
      <GlobalCommandPalette hasAccount onClose={onClose} />
    </MemoryRouter>,
  )
  return {
    ...view,
    onClose,
    input: screen.getByRole('searchbox'),
    location: screen.getByTestId('location'),
  }
}

describe('GlobalCommandPalette', () => {
  it.each(['zh-CN', 'en'] as const)(
    'finds complete navigation titles in both languages from %s',
    (locale) => {
      resetAppLocaleForTest(locale)
      const { input, unmount } = openPalette()
      try {
        for (const [zh, en] of [
          ['队伍配装', 'Team Loadouts'],
          ['驱动盘分析', 'Disc Analysis'],
          ['我的资产', 'My Assets'],
          ['帮助与隐私', 'Help & Privacy'],
          ['扫描与导入', 'Scan & Import'],
        ] as const) {
          for (const value of [zh, en.toUpperCase()]) {
            fireEvent.change(input, { target: { value } })
            expect(screen.getByRole('option', { selected: true })).toHaveTextContent(
              locale === 'en' ? en : zh,
            )
          }
        }
        fireEvent.change(input, { target: { value: 'Discs' } })
        expect(screen.getByRole('option', { selected: true })).toHaveTextContent(
          locale === 'en' ? 'Disc Analysis' : '驱动盘分析',
        )
        fireEvent.change(input, { target: { value: locale === 'en' ? 'Screen Scan' : '画面扫描' } })
        expect(screen.getByRole('option', { selected: true })).toHaveTextContent(
          locale === 'en' ? 'Scan & Import' : '扫描与导入',
        )
      } finally {
        unmount()
        resetAppLocaleForTest()
      }
    },
  )

  it('ignores composition keys and lets the search field navigate with arrows and Enter', async () => {
    const user = userEvent.setup()
    const { input, location, onClose } = openPalette()
    for (const key of ['ArrowDown', 'Enter', 'Escape']) {
      expect(fireEvent.keyDown(input, { key, isComposing: true })).toBe(true)
    }
    expect(fireEvent.keyDown(input, { key: 'Enter', keyCode: 229 })).toBe(true)
    expect(screen.getByRole('option', { selected: true })).toHaveTextContent('首页')
    expect(onClose).not.toHaveBeenCalled()
    await user.keyboard('{ArrowDown}{ArrowUp}{ArrowDown}{Enter}')
    expect(location).toHaveTextContent('/loadouts/team')
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('lets the focused close button handle Enter without navigating', async () => {
    const user = userEvent.setup()
    const { input, location, onClose } = openPalette()
    await user.type(input, '帮助')
    await user.tab()
    expect(screen.getByRole('button', { name: '关闭快捷跳转' })).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(location).toHaveTextContent('/assets/agents')
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('activates the tabbed option even when the pointer highlights a different option', async () => {
    const user = userEvent.setup()
    const { location, onClose } = openPalette()
    await user.tab()
    await user.tab()
    await user.tab()
    expect(screen.getByRole('option', { name: /队伍配装/ })).toHaveFocus()
    fireEvent.mouseEnter(screen.getByRole('option', { name: /首页/ }))
    await user.keyboard('{Enter}')
    expect(location).toHaveTextContent('/loadouts/team')
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('dismisses once on Escape from the search field', async () => {
    const { onClose } = openPalette()
    await userEvent.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('opens with the global shortcut and restores the initiating control on Escape', async () => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })))
    const user = userEvent.setup()
    const view = render(
      <MemoryRouter>
        <F5VisualShell
          currentPath="/"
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
          sidebarOpen={false}
          closeSidebar={vi.fn()}
          toggleSidebar={vi.fn()}
          isPrimaryCurrent={(path) => path === '/'}
        >
          <button>页面操作</button>
        </F5VisualShell>
      </MemoryRouter>,
    )
    try {
      const initial = screen.getByRole('button', { name: '页面操作' })
      initial.focus()
      await user.keyboard('{Control>}k{/Control}')
      expect(await screen.findByRole('searchbox')).toHaveFocus()
      await user.keyboard('{Escape}')
      expect(screen.queryByRole('searchbox')).toBeNull()
      expect(initial).toHaveFocus()
    } finally {
      view.unmount()
      vi.unstubAllGlobals()
    }
  })
  it('filters Agents by Chinese or English name and navigates directly on Enter', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(
      <MemoryRouter initialEntries={['/']}>
        <LocationProbe />
        <GlobalCommandPalette hasAccount onClose={onClose} />
      </MemoryRouter>,
    )

    const input = screen.getByRole('searchbox', { name: '搜索板块或代理人' })
    await user.type(input, 'Sunbringer')
    expect(screen.getByRole('option', { name: /挽昼/ })).toBeInTheDocument()

    fireEvent.keyDown(input, { key: 'Enter' })
    expect(onClose).toHaveBeenCalledOnce()
    expect(screen.getByTestId('location')).toHaveTextContent('/development/agent-sunbringer')
  })

  it('jumps to the methodology anchor', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(
      <MemoryRouter initialEntries={['/']}>
        <LocationProbe />
        <GlobalCommandPalette hasAccount={false} onClose={onClose} />
      </MemoryRouter>,
    )

    const input = screen.getByRole('searchbox')
    await user.type(input, '口径')
    await user.click(screen.getByRole('option', { name: /评分与计算口径/ }))
    expect(onClose).toHaveBeenCalledOnce()
    expect(screen.getByTestId('location')).toHaveTextContent('/system/help#methodology')
  })
})
