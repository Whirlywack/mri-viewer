import { useRef, useEffect } from 'react'
import { getRenderingEngine } from '@/core/rendering'
import { addViewportToToolGroup } from '@/core/toolGroups'
import { Enums } from '@cornerstonejs/core'
import { ViewportOverlay } from './ViewportOverlay'

interface ViewportContainerProps {
  viewportId: string
  imageIds: string[]
  className?: string
}

export function ViewportContainer({
  viewportId,
  imageIds,
  className = '',
}: ViewportContainerProps) {
  const elementRef = useRef<HTMLDivElement>(null)
  const enabledRef = useRef(false)

  // Enable viewport on mount
  useEffect(() => {
    const element = elementRef.current
    if (!element || imageIds.length === 0) return

    let cancelled = false
    const engine = getRenderingEngine()

    // Enable the element as a stack viewport
    if (!enabledRef.current) {
      engine.enableElement({
        viewportId,
        element,
        type: Enums.ViewportType.STACK,
        defaultOptions: {
          background: [0, 0, 0] as [number, number, number],
        },
      })
      addViewportToToolGroup(viewportId)
      enabledRef.current = true
    }

    // Set the image stack — start at middle slice
    const viewport = engine.getStackViewport(viewportId)
    if (viewport) {
      const middleIndex = Math.floor(imageIds.length / 2)
      viewport.setStack(imageIds, middleIndex).then(() => {
        if (cancelled) return
        viewport.render()
        // The first render may produce a black frame if pixel data hasn't been
        // decoded yet. Schedule follow-up renders to guarantee display.
        const retries = [150, 500, 1500]
        for (const delay of retries) {
          setTimeout(() => {
            if (!cancelled) {
              try { viewport.render() } catch { /* destroyed */ }
            }
          }, delay)
        }
      }).catch(() => { /* viewport may have been destroyed */ })
    }

    return () => {
      cancelled = true
      if (enabledRef.current) {
        try {
          engine.disableElement(viewportId)
        } catch { /* ignore */ }
        enabledRef.current = false
      }
    }
  }, [viewportId, imageIds])

  // Handle resize
  useEffect(() => {
    const element = elementRef.current
    if (!element) return

    const observer = new ResizeObserver(() => {
      if (enabledRef.current) {
        const engine = getRenderingEngine()
        engine.resize(true, true)
      }
    })

    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return (
    <div className={`relative h-full w-full overflow-hidden bg-black ${className}`}>
      <div
        ref={elementRef}
        className="cornerstone-viewport h-full w-full"
        onContextMenu={(e) => e.preventDefault()}
      />
      {imageIds.length > 0 && (
        <ViewportOverlay viewportId={viewportId} totalImages={imageIds.length} />
      )}
    </div>
  )
}
