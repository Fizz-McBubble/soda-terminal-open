import { render } from '@testing-library/react'
import { expect, it } from 'vitest'
import { SodaOrbit } from './SodaOrbit'

it('keeps the six slot angles fixed while the decorative layers rotate independently', () => {
  const { container, rerender } = render(<SodaOrbit />)
  const orbit = container.querySelector('.soda-orbit')!
  expect(orbit).toHaveAttribute('aria-hidden', 'true')
  expect(orbit.querySelector('[data-lit]')).toBeNull()
  expect(orbit.querySelector('svg:not([focusable="false"])')).toBeNull()

  const sectors = orbit.querySelectorAll<SVGGElement>('.soda-orbit__sectors > g')
  expect(sectors).toHaveLength(6)
  for (const layer of ['ticks', 'spark']) {
    const rotor = orbit.querySelector('.soda-orbit__' + layer)
    expect(rotor).toBeInstanceOf(HTMLElement)
    expect(rotor?.querySelector('svg')).toBeInTheDocument()
    expect(rotor).not.toContainElement(sectors[0])
  }
  for (const slot of [1, 6, 3]) {
    rerender(<SodaOrbit slot={slot} />)
    const lit = orbit.querySelectorAll('[data-lit]')
    expect(lit).toHaveLength(1)
    expect(lit[0]).toBe(sectors[slot - 1])
    expect(lit[0]).toHaveAttribute('transform', `rotate(${60 * (slot - 1)} 150 150)`)
  }
  rerender(<SodaOrbit slot={[1, 4, 6]} />)
  expect(Array.from(orbit.querySelectorAll('[data-lit]'))).toEqual([
    sectors[0],
    sectors[3],
    sectors[5],
  ])
  rerender(<SodaOrbit />)
  expect(orbit.querySelector('[data-lit]')).toBeNull()
})
