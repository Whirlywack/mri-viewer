import { NON_MEDICAL_EXTENSIONS } from '@/core/constants'

export type FileFormat = 'dicom' | 'dicomdir' | 'nifti' | 'nrrd' | 'mha' | 'analyze' | 'unknown'

export function detectFormat(file: File): FileFormat {
  const name = file.name.toLowerCase()
  const dotIndex = name.lastIndexOf('.')
  const ext = dotIndex >= 0 ? name.slice(dotIndex) : ''

  if (NON_MEDICAL_EXTENSIONS.has(ext)) return 'unknown'
  if (name === '.ds_store') return 'unknown'

  if (name === 'dicomdir') return 'dicomdir'

  if (ext === '.dcm' || ext === '.dicom') return 'dicom'
  if (ext === '.nii' || name.endsWith('.nii.gz')) return 'nifti'
  if (ext === '.nrrd' || ext === '.nhdr') return 'nrrd'
  if (ext === '.mha' || ext === '.mhd') return 'mha'
  if (ext === '.hdr' || ext === '.img') return 'analyze'

  // No extension — likely DICOM (many DICOM files have no extension)
  if (ext === '') return 'dicom'

  // Unrecognized extension — try as DICOM
  return 'dicom'
}

export function classifyFiles(files: File[]): Map<FileFormat, File[]> {
  const grouped = new Map<FileFormat, File[]>()

  for (const file of files) {
    const format = detectFormat(file)
    if (format === 'unknown') continue

    const list = grouped.get(format) || []
    list.push(file)
    grouped.set(format, list)
  }

  return grouped
}
