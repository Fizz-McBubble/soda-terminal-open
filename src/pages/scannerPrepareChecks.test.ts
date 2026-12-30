import { describe, expect, it } from 'vitest'
import type { ScannerAssistantSnapshot } from '../scanner/runtime'
import { baseScannerSnapshot } from './scannerAssistantTestFixture'
import { createPrepareChecks } from './scannerPrepareChecks'

function warehouseStatus(width: number, height: number, errors: string[] = []) {
  const snapshot: ScannerAssistantSnapshot = {
    ...(baseScannerSnapshot as ScannerAssistantSnapshot),
    state: 'ready',
    prepare: {
      ...baseScannerSnapshot.prepare,
      geometry: { client: { width, height } },
      errors,
    },
  }
  return createPrepareChecks(snapshot).find((check) => check.id === 'warehouse-ready')?.status
}

describe('scanner preparation client geometry', () => {
  it('keeps a missing count distinct from an unrecognized warehouse or an empty list', () => {
    const snapshot: ScannerAssistantSnapshot = {
      ...(baseScannerSnapshot as ScannerAssistantSnapshot),
      state: 'connection_failed',
      prepare: { ...baseScannerSnapshot.prepare, observedTotal: null },
    }
    expect(createPrepareChecks(snapshot)[0]).toMatchObject({
      status: 'blocked',
      feedback: '还没有读到当前仓库数量',
    })
    expect(createPrepareChecks(snapshot, 'en')[0]?.feedback).toBe(
      'The inventory count could not be read',
    )
    expect(
      createPrepareChecks({
        ...snapshot,
        prepare: { ...snapshot.prepare, errors: ['warehouse_page_not_recognized'] },
      })[0]?.feedback,
    ).toBe('未能识别驱动仓库完整列表')
    expect(
      createPrepareChecks({
        ...snapshot,
        prepare: { ...snapshot.prepare, observedTotal: 0 },
      })[0]?.feedback,
    ).toContain('0 / 3000')
  })

  it.each([
    [1920, 1080],
    [1920, 1081],
    [1280, 720],
    [1600, 900],
    [3840, 2160],
    [3840, 2161],
  ])('does not misreport an accepted local client size %s × %s', (width, height) =>
    expect(warehouseStatus(width, height)).toBe('ready'),
  )

  it.each([
    [1278, 719],
    [3842, 2161],
    [1920, 1200],
    [1920, 1082],
  ])('blocks an out-of-contract client size %s × %s', (width, height) =>
    expect(warehouseStatus(width, height)).toBe('blocked'),
  )

  it.each([
    'client_size_changed',
    'ppocrv6_detail_geometry_incompatible',
    'game_window_not_foreground',
    'window_geometry_changed',
    'game_window_not_visible',
  ])('keeps native rejection %s blocked even at the reference size', (code) => {
    expect(warehouseStatus(1920, 1080, [code])).toBe('blocked')
  })
})
