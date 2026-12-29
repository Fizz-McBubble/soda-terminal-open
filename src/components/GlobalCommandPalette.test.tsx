import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import GlobalCommandPalette from './GlobalCommandPalette'
import { resetAppLocaleForTest } from '../i18n'
import { useState } from 'react'
import { F5VisualShell } from './F5VisualShell'

function mockWidth(matches: boolean) {
  vi.stubGlobal('matchMedia', vi.fn(() => ({
    matches,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  })))
}
function Harness() {
  const [open, setOpen] = useState(false)
  return (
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
          sidebarOpen={open}
          closeSidebar={() => setOpen(false)}
          toggleSidebar={() => setOpen((value) => !value)}
          isPrimaryCurrent={(path) => path === '/'}
        >
          <button>页面操作</button>
        </F5VisualShell>
  )
}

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

  it('keeps the active option linked and cycles Tab in both directions, including no matches', async () => {
    const user = userEvent.setup()
    const { input } = openPalette()
    const options = screen.getAllByRole('option')
    expect(input).toHaveAttribute('aria-controls', screen.getByRole('listbox').id)
    expect(input).toHaveAttribute('aria-activedescendant', options[0].id)
    await user.keyboard('{ArrowDown}')
    expect(input).toHaveAttribute('aria-activedescendant', options[1].id)
    await user.tab({ shift: true })
    expect(options.at(-1)).toHaveFocus()
    await user.tab()
    expect(input).toHaveFocus()
    fireEvent.change(input, { target: { value: 'no-matching-command' } })
    expect(input).not.toHaveAttribute('aria-activedescendant')
    expect(screen.queryByRole('option')).toBeNull()
    await user.tab({ shift: true })
    expect(screen.getByRole('button', { name: '关闭快捷跳转' })).toHaveFocus()
    await user.tab()
    expect(input).toHaveFocus()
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

  it('recovers focus and still accepts Escape after clicking a non-focusable area', async () => {
    const user = userEvent.setup()
    const { input, onClose } = openPalette()
    input.blur()
    await user.tab()
    expect(input).toHaveFocus()
    input.blur()
    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('opens with the global shortcut and restores the initiating control on Escape', async () => {
    mockWidth(false)
    const user = userEvent.setup()
    const view = render(
      <MemoryRouter>
        <Harness />
      </MemoryRouter>,
    )
    try {
      const initial = screen.getByRole('button', { name: '页面操作' })
      initial.focus()
      const rail = screen.getByRole('navigation', { name: '主导航' }).closest('aside')
      const content = initial.closest('.f5v-content')
      fireEvent.keyDown(initial, { ctrlKey: true, key: 'k', isComposing: true })
      expect(screen.queryByRole('searchbox')).toBeNull()
      await user.keyboard('{Control>}k{/Control}')
      expect(await screen.findByRole('searchbox')).toHaveFocus()
      expect(rail).toHaveAttribute('inert')
      expect(content).toHaveAttribute('inert')
      fireEvent.keyDown(screen.getByRole('searchbox'), { ctrlKey: true, key: 'k', repeat: true })
      expect(screen.getByRole('searchbox')).toHaveFocus()
      await user.keyboard('{Control>}k{/Control}')
      expect(screen.queryByRole('searchbox')).toBeNull()
      expect(rail).not.toHaveAttribute('inert')
      expect(content).not.toHaveAttribute('inert')
      expect(initial).toHaveFocus()
      await user.keyboard('{Meta>}k{/Meta}')
      expect(await screen.findByRole('searchbox')).toHaveFocus()
      await user.keyboard('{Escape}')
      expect(screen.queryByRole('searchbox')).toBeNull()
      expect(initial).toHaveFocus()
    } finally {
      view.unmount()
      vi.unstubAllGlobals()
    }
  })

  it('respects native and ARIA modal ownership and ignores a closed native dialog', async () => {
    const user = userEvent.setup()
    const view = render(
      <MemoryRouter>
        <Harness />
        <dialog open aria-modal="true" />
      </MemoryRouter>,
    )
    await user.keyboard('{Control>}k{/Control}')
    expect(screen.queryByRole('searchbox')).toBeNull()
    const modal = render(<section role="dialog" aria-modal="true" />)
    view.container.querySelector('dialog[open]')!.removeAttribute('open')
    await user.keyboard('{Meta>}k{/Meta}')
    expect(screen.queryByRole('searchbox')).toBeNull()
    modal.unmount()
    await user.keyboard('{Control>}k{/Control}')
    expect(await screen.findByRole('searchbox')).toHaveFocus()
  })

  it('hands focus back to the visible menu button after launching from the narrow rail', async () => {
    mockWidth(true)
    const user = userEvent.setup()
    const view = render(
      <MemoryRouter>
        <Harness />
      </MemoryRouter>,
    )
    try {
      const menu = screen.getByRole('button', { name: '打开导航' })
      await user.click(menu)
      await user.click(screen.getByRole('button', { name: /快速跳转/ }))
      expect(await screen.findByRole('searchbox')).toHaveFocus()
      expect(menu).toHaveAttribute('aria-expanded', 'false')
      await user.keyboard('{Escape}')
      expect(menu).toHaveFocus()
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
    await user.click(screen.getByRole('option', { name: /如何看懂评分/ }))
    expect(onClose).toHaveBeenCalledOnce()
    expect(screen.getByTestId('location')).toHaveTextContent('/system/help#methodology')
  })
})
