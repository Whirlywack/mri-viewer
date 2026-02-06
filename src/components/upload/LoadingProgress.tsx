import { Loader2 } from 'lucide-react'
import { useViewerStore } from '@/store'

const phaseLabels = {
  idle: '',
  reading: 'Reading files...',
  parsing: 'Parsing DICOM headers...',
  grouping: 'Grouping into series...',
  rendering: 'Preparing viewport...',
  done: 'Complete',
}

export function LoadingProgress() {
  const loading = useViewerStore((s) => s.loading)
  const progress =
    loading.totalFiles > 0
      ? Math.round((loading.filesRead / loading.totalFiles) * 100)
      : 0

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-6 bg-slate-950">
      <Loader2 size={40} className="animate-spin text-sky-400" />

      <div className="text-center">
        <p className="text-lg font-medium text-slate-200">
          {phaseLabels[loading.phase] || 'Loading...'}
        </p>
        {loading.totalFiles > 0 && (
          <p className="mt-1 text-sm text-slate-400">
            {loading.filesRead} / {loading.totalFiles} files
          </p>
        )}
      </div>

      {loading.totalFiles > 0 && (
        <div className="w-64">
          <div className="h-2 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-sky-500 transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}
    </div>
  )
}
