import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const stylesDir = resolve(__dirname)
const readStyle = (name: string) => readFileSync(resolve(stylesDir, name), 'utf8')

function keyframeBlocks(css: string) {
  return [...css.matchAll(/@keyframes\s+([\w-]+)\s*\{([\s\S]*?\n)\}/g)].map(([, name, body]) => ({
    name,
    body,
  }))
}

describe('F5 musical workstation polish and style boundary', () => {
  it('loads the color, shell and selection cues through the shipped stylesheet', () => {
    const entry = readStyle('f5-golden.css') + readStyle('f5-route-finish.css')
    for (const file of [
      'workspace-color-field.css',
      'f5-golden-shell-motion.css',
      'f5-workstation-cadence.css',
    ]) {
      expect(entry).toContain(`@import './${file}'`)
    }
  })

  it('uses a complete asset tab outline without reviving the underline animation', () => {
    const cadence = readStyle('f5-workstation-cadence.css')
    const tabs = readStyle('f5-editorial-workspaces.css')
    expect(cadence).not.toContain('soda-cadence-underline-lock')
    expect(tabs).toMatch(
      /\.asset-tabs__indicator\s*\{[^}]*box-shadow:\s*inset 0 0 0 [\d.]+px var\(--soda-link\)/,
    )
    expect(tabs).not.toMatch(/text-decoration(?:-line)?:[^;]*underline/)
  })

  it('keeps every shell and workstation keyframe compositor-only (transform / opacity)', () => {
    const files = [
      'workspace-color-field.css',
      'f5-golden-shell-motion.css',
      'f5-workstation-cadence.css',
    ]
    const allKeyframes = files.flatMap((file) =>
      keyframeBlocks(readStyle(file)).map((block) => ({ file, ...block })),
    )
    expect(allKeyframes.map((item) => item.name)).toEqual(
      expect.arrayContaining([
        'soda-workspace-color',
        'soda-workspace-harmonic',
        'soda-rail-color',
        'soda-nav-beat-cadence',
        'soda-topbar-seam-pulse',
        'soda-rail-seam-glide',
        'soda-cadence-settle',
        'soda-cadence-bar-lock',
        'soda-cadence-busy-sweep',
        'soda-cadence-busy-pulse',
      ]),
    )
    for (const { file, name, body } of allKeyframes) {
      const properties = [...body.matchAll(/^\s*([a-z-]+)\s*:/gm)].map((match) => match[1])
      expect(properties.length, `${file}:${name}`).toBeGreaterThan(0)
      for (const prop of properties) {
        expect(['transform', 'opacity'], `${file}:${name}:${prop}`).toContain(prop)
      }
    }
  })

  it('gates looping animations to reduced-motion opt-in and background pause state', () => {
    const fieldCss = readStyle('workspace-color-field.css')
    const shellMotionCss = readStyle('f5-golden-shell-motion.css')
    const cadenceCss = readStyle('f5-workstation-cadence.css')

    for (const css of [fieldCss, shellMotionCss, cadenceCss]) {
      expect(css).toContain('@media (prefers-reduced-motion: no-preference)')
      expect(css).toContain('animation-play-state: var(--signal-play-state, running)')
    }
    expect(fieldCss).toContain('.f5v-workspace-color-field::after')
    expect(fieldCss).toMatch(
      /\.f5v-rail:not\(\[inert\]\)::before\s*\{\s*animation: soda-rail-color\b/,
    )
    const radio = readStyle('../components/TerminalRadio.tsx')
    const wave = readStyle('../components/radioWave.ts')
    expect(shellMotionCss).not.toContain('soda-terminal-beat')
    expect(radio).toContain('<canvas className="f5v-terminal-wave"')
    expect(radio).toContain('playing ? (graph.current?.analyser ?? null) : null')
    expect(wave).toContain('analyser.getByteFrequencyData(spectrum)')
    expect(wave).toContain('if (document.hidden || !count) return')
    expect(wave).toContain('if (analyser && !reduced.matches) frame = requestAnimationFrame(tick)')
    expect(wave).toContain("document.removeEventListener('visibilitychange', refresh)")
    expect(wave).toContain('cancelAnimationFrame(frame)')
    expect(shellMotionCss).toMatch(
      /\.f5v-rail:not\(\[inert\]\)::after\s*\{\s*animation: soda-rail-seam-glide\b/,
    )
    expect(cadenceCss).toContain('@media (hover: none)')
  })

  it('anchors the desktop beat to the available header width and gives narrow screens a separate track', () => {
    const css = readStyle('f5-golden-shell-workspace.css')
    expect(css).toMatch(/\.f5v-topbar-leading\s*\{[^}]*container: topbar-leading \/ inline-size;/)
    expect(css).toMatch(/\.f5v-terminal-track\s*\{[^}]*inset-inline-end: 0;[^}]*100cqi/)
    expect(css).toMatch(/@media \(max-width: 760px\)[^@]+inset: auto 12px 1px;/)
  })

  it('covers tactile cadence and tabular numerals across all four workstation sections', () => {
    const cadenceCss = readStyle('f5-workstation-cadence.css')
    const stateCss = readStyle('../pages/team-loadout-execution.states.css')
    expect(cadenceCss).toContain(".r6-golden .object-card[aria-selected='true']")
    expect(cadenceCss).toContain('.f5v-shell .agent-tile-link')
    expect(cadenceCss).toContain('.f5v-shell .top10 .comparison-candidate')
    expect(cadenceCss).toContain('.f5v-shell .f5v-box-team-row.is-selected::before')
    expect(stateCss).toMatch(
      /\.team-execution__member-slot > button\[role='tab'\]\[aria-selected='true'\]\s*\{\s*box-shadow: inset 0 0 0 1px var\(--soda-accent\);\s*\}/,
    )
    expect(cadenceCss).toContain(".f5v-shell .team-execution__member-slot > button[role='tab']:focus-visible")
    expect(cadenceCss).not.toMatch(/\.team-execution__member-slot\s*>\s*button\[role='tab'\](?:\[aria-selected='true'\])?::after/)
    expect(cadenceCss).toContain(
      '.f5v-shell .team-execution__disc-card:is(.is-expanded, .is-selected)::before',
    )
    expect(cadenceCss).toContain(
      ".f5v-shell .warehouse-action-row:is(.is-selected, [aria-pressed='true'])::before",
    )
    expect(cadenceCss).toContain('font-variant-numeric: tabular-nums')
  })

  it('provides progressive linear() spring easing, full top-layer transitions, and stationary card micro-motion', () => {
    const tokensCss = readStyle('tokens.css')
    const motionCss = readStyle('motion.css')
    const workspacesCss = readStyle('f5-editorial-workspaces.css')
    const scannerCss = readStyle('f5-editorial-scanner.css')

    expect(tokensCss).toContain('@supports (transition-timing-function: linear(0, 1))')
    expect(tokensCss).toContain('--soda-ease-spring: linear(')
    expect(motionCss).toContain('transition-property: opacity, transform, display, overlay;')
    expect(motionCss).toContain('transition-behavior: allow-discrete;')
    expect(motionCss).toContain('dialog:not(.soda-share-dialog)[open]::backdrop')
    expect(workspacesCss).toContain('.development-disc-card.disc-card > ul > .is-effective em')
    expect(workspacesCss).toContain("b[data-impact-tone='positive']")
    expect(workspacesCss).not.toContain('transform: translateY(-2px);')
    expect(scannerCss).toContain('soda-scanner-step-pulse')
    expect(scannerCss).toContain('animation-play-state: var(--signal-play-state, running)')
  })

  it('wires element ambient tinting, bullet target meters, set combo badges, fullness bars, and sliding indicators', () => {
    const tokensCss = readStyle('tokens.css')
    const shellCss = readStyle('f5-editorial-shell.css')
    const workspacesCss = readStyle('f5-editorial-workspaces.css')

    expect(tokensCss).toContain('--soda-el-ether:')
    expect(tokensCss).toContain('--soda-el-frost:')
    expect(tokensCss).toContain('--soda-el-blazeforge:')
    expect(shellCss).toContain('.f5v-nav-indicator')
    expect(workspacesCss).toContain('.workbench--single-page[data-agent-element] .agent-scene')
    expect(workspacesCss).toContain('.panel-target-meter')
    expect(workspacesCss).toContain('.disc-set-combo-strip')
    expect(workspacesCss).toContain('.development-disc-card__fullness')
    expect(workspacesCss).not.toContain('.team-execution__member-indicator')
    expect(workspacesCss).toContain('.soda-segment-indicator')
    expect(workspacesCss).toContain(".comparison-stat-delta[data-delta-sign='positive']")
    const detailCss = readStyle('f5-editorial-workspace-details.css')
    expect(detailCss).toContain('repeating-radial-gradient')
    expect(detailCss).toContain('clip-path: polygon(0 0, calc(100% - 6px) 0')
    expect(
      readStyle('../features/agentDevelopmentGolden/WorkbenchCurrentOverview.css'),
    ).toContain('.skill-comparison__target > div > span.priority')
    expect(detailCss).toContain(".r6-golden .object-card[data-rarity='S']")
    expect(detailCss).toContain('.warehouse-action-drawer__section-heading::before')
  })
})
