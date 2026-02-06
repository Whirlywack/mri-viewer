import { classifyFiles } from './formatDetector'
import { loadDicomFiles } from './dicomLoader'
import { useViewerStore } from '@/store'
import type { DicomStudy } from '@/types'

async function traverseFileTree(entry: FileSystemEntry): Promise<File[]> {
  if (entry.isFile) {
    return new Promise((resolve) => {
      ;(entry as FileSystemFileEntry).file(
        (file) => resolve([file]),
        () => resolve([]),
      )
    })
  }

  if (entry.isDirectory) {
    const dirReader = (entry as FileSystemDirectoryEntry).createReader()
    const files: File[] = []

    const readEntries = (): Promise<FileSystemEntry[]> =>
      new Promise((resolve) => {
        dirReader.readEntries(
          (entries) => resolve(entries),
          () => resolve([]),
        )
      })

    // readEntries may not return all entries in one call
    let entries: FileSystemEntry[]
    do {
      entries = await readEntries()
      for (const e of entries) {
        const subFiles = await traverseFileTree(e)
        files.push(...subFiles)
      }
    } while (entries.length > 0)

    return files
  }

  return []
}

export async function ingestFromDataTransfer(
  dataTransfer: DataTransfer,
): Promise<void> {
  const store = useViewerStore.getState()
  store.setLoading({ phase: 'reading', filesRead: 0, totalFiles: 0 })

  let allFiles: File[] = []

  // Try to get directory entries (works for drag-and-drop folders)
  const items = dataTransfer.items
  if (items) {
    const entries: FileSystemEntry[] = []
    for (let i = 0; i < items.length; i++) {
      const entry = items[i].webkitGetAsEntry?.()
      if (entry) entries.push(entry)
    }

    if (entries.length > 0) {
      for (const entry of entries) {
        const files = await traverseFileTree(entry)
        allFiles.push(...files)
      }
    }
  }

  // Fallback to files list
  if (allFiles.length === 0 && dataTransfer.files.length > 0) {
    allFiles = Array.from(dataTransfer.files)
  }

  if (allFiles.length === 0) {
    store.setLoading({ phase: 'idle' })
    return
  }

  await ingestFiles(allFiles)
}

export async function ingestFromFileInput(files: FileList | File[]): Promise<void> {
  const fileArray = Array.from(files)
  if (fileArray.length === 0) return
  await ingestFiles(fileArray)
}

async function ingestFiles(files: File[]): Promise<void> {
  const store = useViewerStore.getState()
  store.setLoading({ phase: 'parsing', filesRead: 0, totalFiles: files.length })

  // Classify files by format
  const classified = classifyFiles(files)

  // Handle DICOM files (including DICOMDIR)
  const dicomFiles = classified.get('dicom') || []
  const dicomdirFiles = classified.get('dicomdir') || []
  const allDicom = [...dicomFiles, ...dicomdirFiles.flatMap(() => dicomFiles)]

  if (dicomFiles.length > 0) {
    store.setLoading({ phase: 'grouping', totalFiles: dicomFiles.length })

    const studies = await loadDicomFiles(dicomFiles, (loaded, total) => {
      store.setLoading({ filesRead: loaded, totalFiles: total })
    })

    store.setLoading({ phase: 'rendering' })

    for (const study of studies) {
      store.addStudy(study)
    }
  }

  store.setHasLoadedFiles(true)
  store.setLoading({ phase: 'done' })
}
