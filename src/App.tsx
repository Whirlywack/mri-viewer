import { useViewerStore } from '@/store'
import { DropZone } from '@/components/upload/DropZone'
import { ViewerShell } from '@/components/layout/ViewerShell'

export default function App() {
  const hasLoadedFiles = useViewerStore((s) => s.hasLoadedFiles)
  const studies = useViewerStore((s) => s.studies)

  // Show DropZone until files are loaded and we have studies
  if (!hasLoadedFiles || studies.length === 0) {
    return <DropZone />
  }

  return <ViewerShell />
}
