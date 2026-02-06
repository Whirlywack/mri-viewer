import { RenderingEngine } from '@cornerstonejs/core'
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
