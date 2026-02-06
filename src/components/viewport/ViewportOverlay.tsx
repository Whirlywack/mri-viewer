import { useEffect, useState } from 'react'
import { getRenderingEngine } from '@/core/rendering'
import { useViewerStore } from '@/store'
import { formatPatientName, formatStudyDate } from '@/utils/formatters'
import { Enums, eventTarget } from '@cornerstonejs/core'

interface ViewportOverlayProps {
  viewportId: string
  totalImages: number
}

export function ViewportOverlay({ viewportId, totalImages }: ViewportOverlayProps) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [ww, setWW] = useState(0)
  const [wl, setWL] = useState(0)

  const studies = useViewerStore((s) => s.studies)
  const activeStudyUid = useViewerStore((s) => s.activeStudyUid)
  const activeSeriesUid = useViewerStore((s) => s.activeSeriesUid)

  const study = studies.find((s) => s.studyInstanceUid === activeStudyUid)
  const series = study?.series.find((s) => s.seriesInstanceUid === activeSeriesUid)

  // Listen to viewport events for slice and W/L changes
  useEffect(() => {
    const handleImageRendered = (evt: any) => {
      const { viewportId: evtViewportId } = evt.detail
      if (evtViewportId !== viewportId) return

      try {
        const engine = getRenderingEngine()
        const viewport = engine.getStackViewport(viewportId)
        if (viewport) {
          setCurrentIndex(viewport.getCurrentImageIdIndex())
          const props = viewport.getProperties()
          if (props.voiRange) {
            const width = props.voiRange.upper - props.voiRange.lower
            const center = (props.voiRange.upper + props.voiRange.lower) / 2
            setWW(width)
            setWL(center)
          }
        }
      } catch { /* ignore */ }
    }

    eventTarget.addEventListener(
      Enums.Events.IMAGE_RENDERED,
      handleImageRendered,
    )

    return () => {
      eventTarget.removeEventListener(
        Enums.Events.IMAGE_RENDERED,
        handleImageRendered,
      )
    }
  }, [viewportId])

  return (
    <>
      {/* Top-left: Patient info */}
      <div className="pointer-events-none absolute left-3 top-3 text-xs text-slate-300/80">
        <div className="font-medium">{formatPatientName(study?.patientName)}</div>
        {study?.studyDate && (
          <div className="text-slate-400/70">{formatStudyDate(study.studyDate)}</div>
        )}
        {series?.seriesDescription && (
          <div className="text-slate-400/70">{series.seriesDescription}</div>
        )}
      </div>

      {/* Top-right: Series info */}
      <div className="pointer-events-none absolute right-3 top-3 text-right text-xs text-slate-300/80">
        <div>{series?.modality || 'MR'}</div>
      </div>

      {/* Bottom-left: W/L */}
      <div className="pointer-events-none absolute bottom-3 left-3 text-xs text-slate-300/80">
        {ww > 0 && (
          <div>W: {Math.round(ww)} L: {Math.round(wl)}</div>
        )}
      </div>

      {/* Bottom-right: Slice position */}
      <div className="pointer-events-none absolute bottom-3 right-3 text-xs text-slate-300/80">
        <div>
          {currentIndex + 1} / {totalImages}
        </div>
      </div>

      {/* Slice position bar */}
      <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-0.5 bg-slate-800/50">
        <div
          className="h-full bg-sky-500/60 transition-all duration-100"
          style={{
            width: totalImages > 1 ? `${(currentIndex / (totalImages - 1)) * 100}%` : '100%',
          }}
        />
      </div>
    </>
  )
}
