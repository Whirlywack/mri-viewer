import { useMemo, useCallback, useState } from 'react'
import { useViewerStore } from '@/store'
import { Toolbar } from './Toolbar'
import { StatusBar } from './StatusBar'
import { StudyBrowser } from '@/components/panels/StudyBrowser'
import { MetadataPanel } from '@/components/panels/MetadataPanel'
import { ViewportContainer } from '@/components/viewport/ViewportContainer'
import { VIEWPORT_IDS } from '@/core/constants'
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts'
import { ingestFromDataTransfer } from '@/loaders/fileIngester'

export function ViewerShell() {
  const studies = useViewerStore((s) => s.studies)
  const activeStudyUid = useViewerStore((s) => s.activeStudyUid)
  const activeSeriesUid = useViewerStore((s) => s.activeSeriesUid)
  const leftPanelOpen = useViewerStore((s) => s.leftPanelOpen)
  const metadataPanelOpen = useViewerStore((s) => s.metadataPanelOpen)
  const mode = useViewerStore((s) => s.mode)
  const [isDragOver, setIsDragOver] = useState(false)

  useKeyboardShortcuts()

  const activeImageIds = useMemo(() => {
    if (!activeStudyUid || !activeSeriesUid) return []
    const study = studies.find((s) => s.studyInstanceUid === activeStudyUid)
    const series = study?.series.find(
      (s) => s.seriesInstanceUid === activeSeriesUid,
    )
    return series?.imageIds || []
  }, [studies, activeStudyUid, activeSeriesUid])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
  }, [])

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
    await ingestFromDataTransfer(e.dataTransfer)
  }, [])

  return (
    <div
      className="flex h-full w-full flex-col"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Drag overlay */}
      {isDragOver && (
        <div className="pointer-events-none absolute inset-0 z-50 flex items-center justify-center bg-sky-500/10 ring-2 ring-inset ring-sky-500/50">
          <div className="rounded-xl bg-slate-900/90 px-8 py-4 text-sm font-medium text-sky-300">
            Drop files to add more scans
          </div>
        </div>
      )}

      {/* Toolbar */}
      <Toolbar />

      {/* Main content area */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left panel: Study Browser */}
        {leftPanelOpen && (
          <div className="w-64 shrink-0 border-r border-slate-800 bg-slate-900">
            <StudyBrowser />
          </div>
        )}

        {/* Viewport area */}
        <div className="flex-1">
          {activeImageIds.length > 0 ? (
            <ViewportContainer
              viewportId={VIEWPORT_IDS.main}
              imageIds={activeImageIds}
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-slate-500">
              Select a series to view
            </div>
          )}
        </div>

        {/* Right panel: Metadata (pro mode) */}
        {mode === 'professional' && metadataPanelOpen && <MetadataPanel />}
      </div>

      {/* Status bar */}
      <StatusBar />
    </div>
  )
}
