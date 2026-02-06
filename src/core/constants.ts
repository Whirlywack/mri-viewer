import type { WindowLevelPreset } from '@/types'

export const RENDERING_ENGINE_ID = 'mriViewerRenderingEngine'

export const VIEWPORT_IDS = {
  main: 'viewport-main',
  secondary: 'viewport-secondary',
  tertiary: 'viewport-tertiary',
  quaternary: 'viewport-quaternary',
} as const

export const TOOL_GROUP_ID = 'mriViewerToolGroup'

export const WL_PRESETS: WindowLevelPreset[] = [
  { name: 'Default', window: 400, level: 40 },
  { name: 'Brain', window: 80, level: 40 },
  { name: 'Bone', window: 2000, level: 300 },
  { name: 'Lung', window: 1500, level: -600 },
  { name: 'Abdomen', window: 400, level: 50 },
  { name: 'Soft Tissue', window: 350, level: 50 },
  { name: 'Liver', window: 150, level: 30 },
  { name: 'Spine', window: 250, level: 50 },
]

export const KEYBOARD_SHORTCUTS: Record<string, string> = {
  w: 'WindowLevel',
  z: 'Zoom',
  p: 'Pan',
  s: 'StackScroll',
  l: 'Length',
  a: 'Angle',
  r: 'Reset',
  f: 'Fullscreen',
}

export const CACHE_SIZE_BYTES = 1024 * 1024 * 1024 // 1 GB

export const NON_MEDICAL_EXTENSIONS = new Set([
  '.exe', '.dll', '.bat', '.cmd', '.inf', '.ini', '.xml', '.txt',
  '.dat', '.lic', '.jpg', '.png', '.gif', '.bmp', '.ico', '.log',
  '.radiantlic', '.ds_store',
])
