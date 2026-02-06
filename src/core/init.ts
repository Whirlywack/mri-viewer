import { init as initCore, cache } from '@cornerstonejs/core'
import { init as initTools, addTool } from '@cornerstonejs/tools'
import { init as initDicomLoader } from '@cornerstonejs/dicom-image-loader'
import {
  WindowLevelTool,
  ZoomTool,
  PanTool,
  StackScrollTool,
  LengthTool,
  AngleTool,
  ProbeTool,
  RectangleROITool,
  EllipticalROITool,
  ArrowAnnotateTool,
} from '@cornerstonejs/tools'
import { CACHE_SIZE_BYTES } from './constants'

let initialized = false

export async function initializeCornerstone(): Promise<void> {
  if (initialized) return

  // 1. Initialize core rendering engine
  initCore({
    rendering: {
      useCPURendering: false,
      preferSizeOverAccuracy: false,
    },
    debug: {},
  })

  // 2. Initialize DICOM image loader with web workers
  const workerCount = Math.min(navigator.hardwareConcurrency || 4, 8)
  initDicomLoader({
    maxWebWorkers: workerCount,
  })

  // 3. Initialize tools
  initTools()

  // 4. Register all tools
  const tools = [
    WindowLevelTool,
    ZoomTool,
    PanTool,
    StackScrollTool,
    LengthTool,
    AngleTool,
    ProbeTool,
    RectangleROITool,
    EllipticalROITool,
    ArrowAnnotateTool,
  ]

  for (const tool of tools) {
    addTool(tool)
  }

  // 5. Set cache size
  if (cache?.setMaxCacheSize) {
    cache.setMaxCacheSize(CACHE_SIZE_BYTES)
  }

  initialized = true
  console.log(`[MRI Viewer] Cornerstone3D initialized (${workerCount} workers)`)
}
