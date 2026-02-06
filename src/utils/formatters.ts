export function formatPatientName(raw: string | undefined): string {
  if (!raw) return 'Unknown'
  return raw.replace(/\^/g, ' ').trim() || 'Unknown'
}

export function formatStudyDate(raw: string | undefined): string {
  if (!raw || raw.length < 8) return ''
  const year = raw.substring(0, 4)
  const month = raw.substring(4, 6)
  const day = raw.substring(6, 8)
  return `${year}-${month}-${day}`
}
