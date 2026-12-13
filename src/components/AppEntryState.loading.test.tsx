import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppLoadingState } from './AppEntryState'

afterEach(() => vi.useRealTimers())

describe('brief loading states', () => {
  it('does not paint a temporary heading or panel before a brief read completes', () => {
    vi.useFakeTimers()
    render(<AppLoadingState heading="代理人养成" title="正在整理养成建议" compact />)
    const heading = screen.getByRole('heading', { name: '代理人养成' })
    const status = screen.getByRole('status')
    expect(status).toContainElement(heading)
    expect(status).toHaveClass('sr-only')
    expect(status).toHaveAttribute('aria-busy', 'true')
    expect(screen.queryByText('正在整理养成建议')).not.toBeInTheDocument()
    act(() => vi.advanceTimersByTime(1200))
    expect(screen.getByRole('heading', { name: '代理人养成' })).toBe(heading)
    expect(screen.getByRole('status')).toBe(status)
    expect(status).not.toHaveClass('sr-only')
    expect(status).toHaveTextContent('正在整理养成建议')
  })

  it('does not show a standalone loading card for a read that resolves quickly', () => {
    vi.useFakeTimers()
    const { unmount } = render(<AppLoadingState title="正在打开页面" />)

    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    act(() => vi.advanceTimersByTime(1199))
    expect(screen.queryByRole('status')).not.toBeInTheDocument()

    unmount()
    act(() => vi.advanceTimersByTime(1))
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('shows an inline status when a page read takes longer', () => {
    vi.useFakeTimers()
    render(<AppLoadingState title="正在读取养成资料" compact />)

    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    act(() => vi.advanceTimersByTime(1200))
    expect(screen.getByRole('status')).toHaveTextContent('正在读取养成资料')
    expect(screen.queryByRole('heading')).not.toBeInTheDocument()
  })

  it('keeps a longer initial read as a status within the page rather than a separate screen', () => {
    vi.useFakeTimers()
    render(<AppLoadingState title="正在读取本地资料" />)
    act(() => vi.advanceTimersByTime(1200))
    expect(screen.getByRole('status')).toHaveTextContent('正在读取本地资料')
    expect(screen.queryByRole('main')).not.toBeInTheDocument()
    expect(screen.queryByRole('heading')).not.toBeInTheDocument()
  })
})
