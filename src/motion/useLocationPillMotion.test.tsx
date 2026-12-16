import { render } from '@testing-library/react'
import { useRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useLocationPillMotion } from './useLocationPillMotion'
import { waapiMotion } from './waapiRuntime'

function PillHarness({
  title,
  sectionIndex,
  locale = 'zh-CN',
  pillWidth,
}: {
  title: string
  sectionIndex: number
  locale?: string
  pillWidth: number
}) {
  const pillRef = useRef<HTMLDivElement>(null)
  const iconRef = useRef<HTMLSpanElement>(null)
  const labelRef = useRef<HTMLElement>(null)
  const ghostRef = useRef<HTMLSpanElement>(null)
  useLocationPillMotion({
    pillRef,
    iconRef,
    labelRef,
    ghostRef,
    title,
    sectionIndex,
    locale,
  })
  return (
    <div
      ref={(node) => {
        pillRef.current = node
        if (node) {
          Object.defineProperty(node, 'offsetWidth', { configurable: true, value: pillWidth })
        }
      }}
      className="f5v-location"
    >
      <span ref={iconRef} className="f5v-location__mark">
        <svg />
      </span>
      <span className="f5v-location__label-stage">
        <span ref={ghostRef} className="f5v-location__ghost" aria-hidden="true" />
        <strong ref={labelRef}>{title}</strong>
      </span>
    </div>
  )
}

function mockReducedMotion(reduced: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({
      matches: reduced,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  )
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('useLocationPillMotion', () => {
  it('morphs pill width and rolls title upward when navigating down the sidebar', () => {
    mockReducedMotion(false)
    const spy = vi.spyOn(waapiMotion, 'fromTo')
    const { rerender } = render(<PillHarness title="首页" sectionIndex={0} pillWidth={92} />)
    expect(spy).not.toHaveBeenCalled()

    rerender(<PillHarness title="驱动盘分析" sectionIndex={4} pillWidth={142} />)
    expect(spy).toHaveBeenCalledWith(
      expect.any(Array),
      { width: '92px' },
      { width: '142px' },
      expect.objectContaining({ ownedProperties: ['width'] }),
    )
    expect(spy).toHaveBeenCalledWith(
      expect.any(Array),
      { opacity: 0, transform: 'translate3d(0, 8px, 0)' },
      { opacity: 1, transform: 'translate3d(0, 0, 0)' },
      expect.objectContaining({ ownedProperties: ['opacity', 'transform'] }),
    )

    spy.mockClear()
    rerender(<PillHarness title="我的资产" sectionIndex={1} pillWidth={124} />)
    expect(spy).toHaveBeenCalledWith(
      expect.any(Array),
      { width: '142px' },
      { width: '124px' },
      expect.objectContaining({ ownedProperties: ['width'] }),
    )
    expect(spy).toHaveBeenCalledWith(
      expect.any(Array),
      { opacity: 0, transform: 'translate3d(0, -8px, 0)' },
      { opacity: 1, transform: 'translate3d(0, 0, 0)' },
      expect.objectContaining({ ownedProperties: ['opacity', 'transform'] }),
    )
  })

  it('skips all animations when prefers-reduced-motion is active', () => {
    mockReducedMotion(true)
    const spy = vi.spyOn(waapiMotion, 'fromTo')
    const { rerender } = render(<PillHarness title="首页" sectionIndex={0} pillWidth={92} />)
    rerender(<PillHarness title="驱动盘分析" sectionIndex={4} pillWidth={142} />)
    expect(spy).not.toHaveBeenCalled()
  })
})
