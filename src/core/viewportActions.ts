import { getRenderingEngine } from './rendering'

export function resetViewport(viewportId: string): void {
  try {
    const engine = getRenderingEngine()
    const viewport = engine.getStackViewport(viewportId)
    if (viewport) {
      viewport.resetCamera()
      viewport.resetProperties()
      viewport.render()
    }
  } catch { /* viewport may not exist */ }
}

export function toggleFullscreen(): void {
  if (document.fullscreenElement) {
    document.exitFullscreen()
  } else {
    document.documentElement.requestFullscreen()
  }
}
