import { render } from '@testing-library/react'
import { useRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useLocationPillMotion } from './useLocationPillMotion'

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

function stubAnimate() {
  const calls: Array<{
    target: HTMLElement
    keyframes: Keyframe[]
    options?: KeyframeAnimationOptions
  }> = []
  const animateMock = vi.fn(function (
    this: HTMLElement,
    keyframes: Keyframe[],
    options?: KeyframeAnimationOptions,
  ) {
    calls.push({ target: this, keyframes, options })
    return {
      cancel: vi.fn(),
      finish: vi.fn(),
      onfinish: null,
      oncancel: null,
    } as unknown as Animation
  })
  Object.defineProperty(HTMLElement.prototype, 'animate', {
    configurable: true,
    value: animateMock,
  })
  return { calls, animateMock }
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  Reflect.deleteProperty(HTMLElement.prototype, 'animate')
})

describe('useLocationPillMotion', () => {
  it('uses zero-reflow GPU transform/opacity motion, rolls text directionally with backwards fill, and never flashes ghost opacity', () => {
    mockReducedMotion(false)
    const { calls } = stubAnimate()
    const { rerender, container } = render(
      <PillHarness title="首页" sectionIndex={0} pillWidth={92} />,
    )
    expect(calls).toHaveLength(0)

    rerender(<PillHarness title="驱动盘分析" sectionIndex={4} pillWidth={142} />)
    const pillCall = calls.find((c) => c.target.classList.contains('f5v-location'))
    expect(pillCall?.keyframes).toEqual([
      { transform: 'translate3d(0, 0, 0) scale(0.972)', opacity: 0.94 },
      { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1 },
    ])

    const ghostEl = container.querySelector('.f5v-location__ghost') as HTMLElement
    expect(ghostEl.style.opacity).toBe('')
    const labelCall = calls.find((c) => c.target.tagName === 'STRONG')
    expect(labelCall?.keyframes).toEqual([
      { opacity: 0, transform: 'translate3d(0, 7px, 0)' },
      { opacity: 1, transform: 'translate3d(0, 0, 0)' },
    ])
    expect(labelCall?.options).toMatchObject({ delay: 24, fill: 'backwards' })

    calls.length = 0
    rerender(<PillHarness title="我的资产" sectionIndex={1} pillWidth={124} />)
    const backPill = calls.find((c) => c.target.classList.contains('f5v-location'))
    expect(backPill?.keyframes).toEqual([
      { transform: 'translate3d(0, 0, 0) scale(0.972)', opacity: 0.94 },
      { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1 },
    ])
    const backLabel = calls.find((c) => c.target.tagName === 'STRONG')
    expect(backLabel?.keyframes).toEqual([
      { opacity: 0, transform: 'translate3d(0, -7px, 0)' },
      { opacity: 1, transform: 'translate3d(0, 0, 0)' },
    ])
  })

  it('skips all animations when prefers-reduced-motion is active', () => {
    mockReducedMotion(true)
    const { calls } = stubAnimate()
    const { rerender } = render(<PillHarness title="首页" sectionIndex={0} pillWidth={92} />)
    rerender(<PillHarness title="驱动盘分析" sectionIndex={4} pillWidth={142} />)
    expect(calls).toHaveLength(0)
  })
})
