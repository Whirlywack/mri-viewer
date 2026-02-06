import { NON_MEDICAL_EXTENSIONS } from '@/core/constants'

export type FileFormat = 'dicom' | 'dicomdir' | 'nifti' | 'nrrd' | 'mha' | 'analyze' | 'unknown'

export interface DetectedFile {
  file: File
  format: FileFormat
}

export function detectFormat(file: File): FileFormat {
  const name = file.name.toLowerCase()
  const ext = '.' + name.split('.').pop()

  // Skip known non-medical files
  if (NON_MEDICAL_EXTENSIONS.has(ext)) return 'unknown'
  if (name === '.ds_store') return 'unknown'

  // DICOMDIR (exact name match)
  if (name === 'dicomdir') return 'dicomdir'

  // Extension-based detection
  if (ext === '.dcm' || ext === '.dicom') return 'dicom'
  if (ext === '.nii') return 'nifti'
  if (name.endsWith('.nii.gz')) return 'nifti'
  if (ext === '.nrrd' || ext === '.nhdr') return 'nrrd'
  if (ext === '.mha' || ext === '.mhd') return 'mha'
  if (ext === '.hdr' || ext === '.img') return 'analyze'

  // No extension or unrecognized — could be DICOM (many DICOM files have no extension)
  // We'll try to detect via magic bytes later during loading
  if (!ext || ext === '.' || !name.includes('.')) return 'dicom'

  // Files with unrecognized extensions but in a DICOM folder might still be DICOM
  // Accept files that look like they could be medical data (no common non-medical extension)
  const commonNonMedical = new Set([
    '.js', '.ts', '.html', '.css', '.json', '.md', '.yaml', '.yml',
    '.svg', '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.zip', '.tar',
    '.gz', '.rar', '.mp3', '.mp4', '.wav', '.avi', '.mov',
  ])

  if (commonNonMedical.has(ext)) return 'unknown'

  // Default: try as DICOM
  return 'dicom'
}

export async function verifyDicomMagicBytes(file: File): Promise<boolean> {
  try {
    const header = await file.slice(128, 132).arrayBuffer()
    const bytes = new Uint8Array(header)
    // Check for "DICM" at offset 128
    return (
      bytes[0] === 0x44 && // D
      bytes[1] === 0x49 && // I
      bytes[2] === 0x43 && // C
      bytes[3] === 0x4d    // M
    )
  } catch {
    return false
  }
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
