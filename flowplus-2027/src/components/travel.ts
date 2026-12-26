type Doc = Document & { startViewTransition?: (cb: () => Promise<void>) => unknown }

/** Moves to a page while the movement line stays on screen, where the browser supports it. */
export function travel(push: () => void) {
  const start = (document as Doc).startViewTransition?.bind(document)
  if (!start || matchMedia('(prefers-reduced-motion: reduce)').matches) return push()
  const w = window as { fpCarry?: boolean }
  start(() => {
    w.fpCarry = true
    const arrived = new Promise<void>((done) => {
      addEventListener('fp:arrived', () => done(), { once: true })
      setTimeout(done, 1500)
    })
    push()
    return arrived
  })
  setTimeout(() => { w.fpCarry = false }, 2600)
}
