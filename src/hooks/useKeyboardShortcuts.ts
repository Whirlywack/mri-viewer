import { useEffect } from 'react'
import { useViewerStore } from '@/store'
import { setActiveToolInGroup } from '@/core/toolGroups'
import { getRenderingEngine } from '@/core/rendering'
import { VIEWPORT_IDS, KEYBOARD_SHORTCUTS } from '@/core/constants'
import type { ToolName } from '@/types'

export function useKeyboardShortcuts() {
  const setActiveTool = useViewerStore((s) => s.setActiveTool)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if user is typing in an input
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
        try {
          const engine = getRenderingEngine()
          const viewport = engine.getStackViewport(VIEWPORT_IDS.main)
          if (viewport) {
            viewport.resetCamera()
            viewport.resetProperties()
            viewport.render()
          }
        } catch { /* ignore */ }
        return
      }

      if (action === 'Fullscreen') {
        if (document.fullscreenElement) {
          document.exitFullscreen()
        } else {
          document.documentElement.requestFullscreen()
        }
        return
      }

      // Tool activation
      const toolName = action as ToolName
      setActiveTool(toolName)
      setActiveToolInGroup(toolName)
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [setActiveTool])
}
