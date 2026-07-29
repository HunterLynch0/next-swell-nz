import '@testing-library/jest-dom/vitest'

const storageValues = new Map<string, string>()

const localStorageMock: Storage = {
  get length() {
    return storageValues.size
  },
  clear() {
    storageValues.clear()
  },
  getItem(key) {
    return storageValues.get(key) ?? null
  },
  key(index) {
    return [...storageValues.keys()][index] ?? null
  },
  removeItem(key) {
    storageValues.delete(key)
  },
  setItem(key, value) {
    storageValues.set(key, value)
  },
}

Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: localStorageMock,
})
