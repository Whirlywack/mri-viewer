import { useEffect } from 'react'
import { useViewerStore } from '@/store'
import { setActiveToolInGroup } from '@/core/toolGroups'
import { KEYBOARD_SHORTCUTS, VIEWPORT_IDS } from '@/core/constants'
import { resetViewport, toggleFullscreen } from '@/core/viewportActions'
import type { ToolName } from '@/types'

export function useKeyboardShortcuts() {
  const setActiveTool = useViewerStore((s) => s.setActiveTool)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return
      }

      const key = e.key.toLowerCase()
      const action = KEYBOARD_SHORTCUTS[key]

      if (!action) return

      e.preventDefault()

      if (action === 'Reset') {
        resetViewport(VIEWPORT_IDS.main)
        return
      }

      if (action === 'Fullscreen') {
        toggleFullscreen()
        return
      }

      const toolName = action as ToolName
      setActiveTool(toolName)
      setActiveToolInGroup(toolName)
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [setActiveTool])
}
