import { useViewerStore } from '@/store'
import { formatPatientName, formatStudyDate } from '@/utils/formatters'
import { ImageIcon, ChevronRight } from 'lucide-react'

export function StudyBrowser() {
  const studies = useViewerStore((s) => s.studies)
  const activeSeriesUid = useViewerStore((s) => s.activeSeriesUid)
  const setActiveSeries = useViewerStore((s) => s.setActiveSeries)

  if (studies.length === 0) {
    return (
      <div className="flex h-full items-center justify-center p-4 text-sm text-slate-500">
        No studies loaded
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Header */}
      <div className="border-b border-slate-800 px-3 py-2">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Studies
        </h2>
      </div>

      {/* Study list */}
      <div className="flex-1 overflow-y-auto">
        {studies.map((study) => (
          <div key={study.studyInstanceUid}>
            {/* Study header */}
            <div className="border-b border-slate-800/50 bg-slate-900/50 px-3 py-2">
              <div className="text-xs font-medium text-slate-300">
                {formatPatientName(study.patientName)}
              </div>
              <div className="mt-0.5 text-xs text-slate-500">
                {formatStudyDate(study.studyDate)}
                {study.studyDescription && ` — ${study.studyDescription}`}
              </div>
            </div>

            {/* Series list */}
            {study.series.map((series) => {
              const isActive = series.seriesInstanceUid === activeSeriesUid
              return (
                <button
                  key={series.seriesInstanceUid}
                  onClick={() => setActiveSeries(series.seriesInstanceUid)}
                  className={`flex w-full items-center gap-3 border-b border-slate-800/30 px-3 py-2.5 text-left transition-colors ${
                    isActive
                      ? 'bg-sky-600/15 border-l-2 border-l-sky-500'
                      : 'hover:bg-slate-800/50'
                  }`}
                >
                  {/* Thumbnail placeholder */}
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-md ${
                      isActive ? 'bg-sky-600/20' : 'bg-slate-800'
                    }`}
                  >
                    <ImageIcon
                      size={18}
                      className={isActive ? 'text-sky-400' : 'text-slate-500'}
                    />
                  </div>

                  {/* Series info */}
                  <div className="min-w-0 flex-1">
                    <div
                      className={`truncate text-xs font-medium ${
                        isActive ? 'text-sky-300' : 'text-slate-300'
                      }`}
                    >
                      {series.seriesDescription || `Series ${series.seriesNumber}`}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500">
                      {series.modality} &middot; {series.instances.length} images
                    </div>
                    {series.rows > 0 && (
                      <div className="text-xs text-slate-600">
                        {series.rows}&times;{series.columns}
                      </div>
                    )}
                  </div>

                  {isActive && (
                    <ChevronRight size={14} className="shrink-0 text-sky-400" />
                  )}
                </button>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}
