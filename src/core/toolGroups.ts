import { ToolGroupManager, Enums as ToolEnums } from '@cornerstonejs/tools'
import { TOOL_GROUP_ID, RENDERING_ENGINE_ID } from './constants'
import type { ToolName } from '@/types'

const MouseBindings = ToolEnums.MouseBindings

export function getOrCreateToolGroup() {
  let toolGroup = ToolGroupManager.getToolGroup(TOOL_GROUP_ID)
  if (toolGroup) return toolGroup

  toolGroup = ToolGroupManager.createToolGroup(TOOL_GROUP_ID)!

  // Add all tools to the group
  const toolNames = [
    'WindowLevel',
    'Zoom',
    'Pan',
    'StackScroll',
    'Length',
    'Angle',
    'Probe',
    'RectangleROI',
    'EllipticalROI',
    'ArrowAnnotate',
  ]

  for (const name of toolNames) {
    toolGroup.addTool(name)
  }

  // Default: StackScroll active on primary button (also handles mouse wheel)
  toolGroup.setToolActive('StackScroll', {
    bindings: [{ mouseButton: MouseBindings.Primary }],
  })

  return toolGroup
}

export function setActiveToolInGroup(toolName: ToolName): void {
  const toolGroup = ToolGroupManager.getToolGroup(TOOL_GROUP_ID)
  if (!toolGroup) return

  // Set the requested tool as active on primary mouse button
  toolGroup.setToolActive(toolName, {
    bindings: [{ mouseButton: MouseBindings.Primary }],
  })
}

export function addViewportToToolGroup(viewportId: string): void {
  const toolGroup = getOrCreateToolGroup()
  toolGroup.addViewport(viewportId, RENDERING_ENGINE_ID)
}

export function destroyToolGroup(): void {
  try {
    ToolGroupManager.destroyToolGroup(TOOL_GROUP_ID)
  } catch {
    // Already destroyed
  }
}
