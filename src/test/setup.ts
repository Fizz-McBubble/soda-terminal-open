import '@testing-library/jest-dom/vitest'
import 'fake-indexeddb/auto'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

function createMemoryStorage(): Storage {
  const values = new Map<string, string>()
  return {
    get length() {
      return values.size
    },
    clear: () => values.clear(),
    getItem: (key) => values.get(key) ?? null,
    key: (index) => [...values.keys()][index] ?? null,
    removeItem: (key) => {
      values.delete(key)
    },
    setItem: (key, value) => {
      values.set(key, String(value))
    },
  }
}

if (typeof globalThis.localStorage?.clear !== 'function') {
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: createMemoryStorage(),
  })
}

// jsdom does not fetch external stylesheets. Simulate their load for mounted
// components. Tests with an empty body dispatch load and error explicitly.
if (typeof document !== 'undefined') {
  new MutationObserver((mutations) => {
    for (const change of mutations) {
      for (const node of change.addedNodes) {
        if (
          !(node instanceof HTMLLinkElement) ||
          !node.isConnected ||
          !node.dataset.sodaRouteStyles ||
          !document.body.childElementCount ||
          node.sheet
        )
          continue
        Object.defineProperty(node, 'sheet', { configurable: true, value: new CSSStyleSheet() })
        node.dispatchEvent(new Event('load'))
      }
    }
  }).observe(document.head, { childList: true })
}

afterEach(cleanup)
