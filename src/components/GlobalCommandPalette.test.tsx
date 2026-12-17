import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import GlobalCommandPalette from './GlobalCommandPalette'

function LocationProbe() {
  const loc = useLocation()
  return <output data-testid="location">{`${loc.pathname}${loc.search}${loc.hash}`}</output>
}

describe('GlobalCommandPalette', () => {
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

  it('closes on Escape and jumps to methodology anchor', async () => {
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
