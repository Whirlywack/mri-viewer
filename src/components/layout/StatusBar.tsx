import { useViewerStore } from '@/store'
import { Shield } from 'lucide-react'

export function StatusBar() {
  const studies = useViewerStore((s) => s.studies)
  const activeSeriesUid = useViewerStore((s) => s.activeSeriesUid)
  const mode = useViewerStore((s) => s.mode)

  const totalImages = studies.reduce(
    (sum, study) =>
      sum + study.series.reduce((s, ser) => s + ser.instances.length, 0),
    0,
  )

  const totalSeries = studies.reduce((sum, study) => sum + study.series.length, 0)

  return (
    <div className="flex h-7 items-center justify-between border-t border-slate-800 bg-slate-900 px-3 text-xs text-slate-500">
      <div className="flex items-center gap-4">
        <span>
          {totalSeries} series &middot; {totalImages} images
        </span>
        {activeSeriesUid && (
          <span className="text-slate-600">{activeSeriesUid.slice(0, 20)}...</span>
        )}
      </div>

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1">
          <Shield size={10} />
          <span>All data stays in your browser</span>
        </div>
        <span className="text-slate-600">
          {mode === 'professional' ? 'Professional' : 'Consumer'} Mode
        </span>
      </div>
    </div>
  )
}
