import { useState, useCallback, useRef } from 'react'
import { Upload, FolderOpen, FileImage, Shield } from 'lucide-react'
import { ingestFromDataTransfer, ingestFromFileInput } from '@/loaders/fileIngester'
import { useViewerStore } from '@/store'
import { LoadingProgress } from './LoadingProgress'

export function DropZone() {
  const [isDragOver, setIsDragOver] = useState(false)
  const loading = useViewerStore((s) => s.loading)
  const isLoading = loading.phase !== 'idle' && loading.phase !== 'done'

  const fileInputRef = useRef<HTMLInputElement>(null)
  const folderInputRef = useRef<HTMLInputElement>(null)

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(false)
  }, [])

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(false)
    await ingestFromDataTransfer(e.dataTransfer)
  }, [])

  const handleFileSelect = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files.length > 0) {
        await ingestFromFileInput(e.target.files)
      }
    },
    [],
  )

  if (isLoading) {
    return <LoadingProgress />
  }

  return (
    <div
      className={`flex h-full w-full items-center justify-center transition-colors duration-200 ${
        isDragOver
          ? 'bg-sky-500/10 ring-2 ring-inset ring-sky-500/50'
          : 'bg-slate-950'
      }`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div className="flex max-w-lg flex-col items-center gap-8 px-8 text-center">
        {/* Icon */}
        <div
          className={`rounded-2xl p-6 transition-all duration-200 ${
            isDragOver
              ? 'bg-sky-500/20 scale-110'
              : 'bg-slate-800/50'
          }`}
        >
          <Upload
            size={48}
            className={`transition-colors ${
              isDragOver ? 'text-sky-400' : 'text-slate-400'
            }`}
          />
        </div>

        {/* Title */}
        <div>
          <h1 className="text-2xl font-semibold text-slate-100">
            Drop your MRI scan here
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Drag and drop a folder or DICOM files to view instantly
          </p>
        </div>

        {/* Buttons */}
        <div className="flex gap-3">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-2 rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-sky-500"
          >
            <FileImage size={16} />
            Browse Files
          </button>
          <button
            onClick={() => folderInputRef.current?.click()}
            className="flex items-center gap-2 rounded-lg bg-slate-700 px-5 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:bg-slate-600"
          >
            <FolderOpen size={16} />
            Browse Folder
          </button>
        </div>

        {/* Hidden inputs */}
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".dcm,.dicom,.nii,.nii.gz,.nrrd,.mha,.mhd,.hdr,.img,*"
          onChange={handleFileSelect}
          className="hidden"
        />
        <input
          ref={folderInputRef}
          type="file"
          // @ts-expect-error webkitdirectory is not in types
          webkitdirectory=""
          directory=""
          multiple
          onChange={handleFileSelect}
          className="hidden"
        />

        {/* Format support */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {['DICOM', 'NIfTI', 'NRRD', 'MHA', 'Analyze'].map((fmt) => (
            <span
              key={fmt}
              className="rounded-full bg-slate-800 px-3 py-1 text-xs text-slate-400"
            >
              {fmt}
            </span>
          ))}
        </div>

        {/* Privacy note */}
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Shield size={14} />
          <span>100% private — your data never leaves this browser</span>
        </div>
      </div>
    </div>
  )
}
