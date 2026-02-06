export function formatPatientName(raw: string | undefined): string {
  if (!raw) return 'Unknown'
  // DICOM format: LastName^FirstName^MiddleName
  return raw.replace(/\^/g, ' ').trim() || 'Unknown'
}

export function formatStudyDate(raw: string | undefined): string {
  if (!raw || raw.length < 8) return ''
  // DICOM format: YYYYMMDD
  const year = raw.substring(0, 4)
  const month = raw.substring(4, 6)
  const day = raw.substring(6, 8)
  return `${year}-${month}-${day}`
}

export function formatModality(raw: string | undefined): string {
  return raw?.toUpperCase() || 'Unknown'
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`
}

export function formatWindowLevel(ww: number, wl: number): string {
  return `W: ${Math.round(ww)} L: ${Math.round(wl)}`
}

export function formatSlicePosition(current: number, total: number): string {
  return `${current + 1} / ${total}`
}
