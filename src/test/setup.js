import '@testing-library/jest-dom/vitest'

// jsdom doesn't support these browser features, so the tests use simple stand-ins.
if (typeof window !== 'undefined') {
  window.scrollTo = () => {}
  window.matchMedia = () => ({
    matches: true,
    addEventListener: () => {},
    removeEventListener: () => {},
  })
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function close() {
    this.open = false
  }
  beforeEach(() => localStorage.clear())
}
