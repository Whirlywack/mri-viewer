import { RenderingEngine, Enums } from '@cornerstonejs/core'
import { RENDERING_ENGINE_ID } from './constants'

let renderingEngine: RenderingEngine | null = null

export function getRenderingEngine(): RenderingEngine {
  if (!renderingEngine) {
    renderingEngine = new RenderingEngine(RENDERING_ENGINE_ID)
  }
  return renderingEngine
}

export function destroyRenderingEngine(): void {
  if (renderingEngine) {
    renderingEngine.destroy()
    renderingEngine = null
  }
}

export function enableStackViewport(
  element: HTMLDivElement,
  viewportId: string,
): void {
  const engine = getRenderingEngine()
  engine.enableElement({
    viewportId,
    element,
    type: Enums.ViewportType.STACK,
    defaultOptions: {
      background: [0, 0, 0] as [number, number, number],
    },
  })
}

export function disableViewport(viewportId: string): void {
  const engine = getRenderingEngine()
  try {
    engine.disableElement(viewportId)
  } catch {
    // Viewport may already be disabled
  }
}
