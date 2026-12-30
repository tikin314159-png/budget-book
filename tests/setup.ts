import { afterEach, vi } from 'vitest'

// jsdom は dialog の開閉に対応していないため、最低限の動きを補う
HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
  this.open = true
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})
