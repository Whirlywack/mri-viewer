import { useRef, useEffect } from 'react'
import { getRenderingEngine } from '@/core/rendering'
import { addViewportToToolGroup } from '@/core/toolGroups'
import { Enums, eventTarget } from '@cornerstonejs/core'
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
      }).catch(() => { /* viewport may have been destroyed */ })
    }

    // Re-render once when the first image finishes loading. This handles
    // the case where setStack resolves before pixel data is decoded.
    const onImageLoaded = (evt: any) => {
      if (cancelled) return
      const loadedImageId = evt.detail?.image?.imageId
      if (!loadedImageId || !imageIds.includes(loadedImageId)) return
      eventTarget.removeEventListener(Enums.Events.IMAGE_LOADED, onImageLoaded)
      try { engine.getStackViewport(viewportId)?.render() } catch { /* destroyed */ }
    }
    eventTarget.addEventListener(Enums.Events.IMAGE_LOADED, onImageLoaded)

    // Safety net: if IMAGE_LOADED never fires, render after 2s
    const safetyTimeout = setTimeout(() => {
      if (!cancelled) {
        try { engine.getStackViewport(viewportId)?.render() } catch { /* destroyed */ }
      }
    }, 2000)

    return () => {
      cancelled = true
      eventTarget.removeEventListener(Enums.Events.IMAGE_LOADED, onImageLoaded)
      clearTimeout(safetyTimeout)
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
