import { wadouri } from '@cornerstonejs/dicom-image-loader'
import * as dicomParser from 'dicom-parser'
import type { DicomStudy, DicomSeries, DicomInstance } from '@/types'

interface DicomHeaderInfo {
  file: File
  imageId: string
  studyInstanceUid: string
  seriesInstanceUid: string
  sopInstanceUid: string
  instanceNumber: number
  seriesNumber: number
  seriesDescription: string
  studyDescription: string
  studyDate: string
  patientName: string
  patientId: string
  accessionNumber: string
  modality: string
  rows: number
  columns: number
  imagePositionZ: number
}

function getString(dataSet: dicomParser.DataSet, tag: string): string {
  try {
    return dataSet.string(tag) || ''
  } catch {
    return ''
  }
}

function getInt(dataSet: dicomParser.DataSet, tag: string, fallback = 0): number {
  try {
    return dataSet.intString(tag) ?? fallback
  } catch {
    return fallback
  }
}

function getFloat(dataSet: dicomParser.DataSet, tag: string, fallback = 0): number {
  try {
    return dataSet.floatString(tag) ?? fallback
  } catch {
    return fallback
  }
}

async function parseFileHeader(file: File): Promise<DicomHeaderInfo | null> {
  try {
    // Read enough bytes for the header (usually first 40KB is sufficient)
    const headerSize = Math.min(file.size, 40 * 1024)
    const arrayBuffer = await file.slice(0, headerSize).arrayBuffer()
    const byteArray = new Uint8Array(arrayBuffer)

    const dataSet = dicomParser.parseDicom(byteArray, {
      untilTag: 'x7fe00010', // Stop before pixel data
    })

    // Register file with Cornerstone's file manager
    const imageId = wadouri.fileManager.add(file)

    // Extract image position for Z-sorting
    let imagePositionZ = 0
    try {
      const posStr = getString(dataSet, 'x00200032') // ImagePositionPatient
      if (posStr) {
        const parts = posStr.split('\\')
        if (parts.length >= 3) {
          imagePositionZ = parseFloat(parts[2]) || 0
        }
      }
    } catch { /* ignore */ }

    return {
      file,
      imageId,
      studyInstanceUid: getString(dataSet, 'x0020000d'),
      seriesInstanceUid: getString(dataSet, 'x0020000e'),
      sopInstanceUid: getString(dataSet, 'x00080018'),
      instanceNumber: getInt(dataSet, 'x00200013', 0),
      seriesNumber: getInt(dataSet, 'x00200011', 0),
      seriesDescription: getString(dataSet, 'x0008103e') || `Series ${getInt(dataSet, 'x00200011', 0)}`,
      studyDescription: getString(dataSet, 'x00081030'),
      studyDate: getString(dataSet, 'x00080020'),
      patientName: getString(dataSet, 'x00100010'),
      patientId: getString(dataSet, 'x00100020'),
      accessionNumber: getString(dataSet, 'x00080050'),
      modality: getString(dataSet, 'x00080060'),
      rows: getInt(dataSet, 'x00280010', 0),
      columns: getInt(dataSet, 'x00280011', 0),
      imagePositionZ,
    }
  } catch {
    // If parsing fails, still try to register and use the file
    try {
      const imageId = wadouri.fileManager.add(file)
      return {
        file,
        imageId,
        studyInstanceUid: 'unknown-study',
        seriesInstanceUid: 'unknown-series',
        sopInstanceUid: `unknown-${Math.random().toString(36).slice(2)}`,
        instanceNumber: 0,
        seriesNumber: 0,
        seriesDescription: 'Unknown Series',
        studyDescription: 'Unknown Study',
        studyDate: '',
        patientName: 'Unknown',
        patientId: '',
        accessionNumber: '',
        modality: 'OT',
        rows: 0,
        columns: 0,
        imagePositionZ: 0,
      }
    } catch {
      return null
    }
  }
}

export async function loadDicomFiles(
  files: File[],
  onProgress?: (loaded: number, total: number) => void,
): Promise<DicomStudy[]> {
  const total = files.length
  const headers: DicomHeaderInfo[] = []

  // Parse all file headers
  const batchSize = 50
  for (let i = 0; i < files.length; i += batchSize) {
    const batch = files.slice(i, i + batchSize)
    const results = await Promise.all(batch.map((f) => parseFileHeader(f)))

    for (const r of results) {
      if (r) headers.push(r)
    }

    onProgress?.(Math.min(i + batchSize, total), total)
  }

  // Group by Study -> Series
  const studyMap = new Map<string, Map<string, DicomHeaderInfo[]>>()

  for (const header of headers) {
    let seriesMap = studyMap.get(header.studyInstanceUid)
    if (!seriesMap) {
      seriesMap = new Map()
      studyMap.set(header.studyInstanceUid, seriesMap)
    }

    let instances = seriesMap.get(header.seriesInstanceUid)
    if (!instances) {
      instances = []
      seriesMap.set(header.seriesInstanceUid, instances)
    }

    instances.push(header)
  }

  // Build structured study objects
  const studies: DicomStudy[] = []

  for (const [studyUid, seriesMap] of studyMap) {
    const firstHeader = [...seriesMap.values()][0]?.[0]
    if (!firstHeader) continue

    const seriesList: DicomSeries[] = []

    for (const [seriesUid, instances] of seriesMap) {
      // Sort instances by instanceNumber, fallback to imagePositionZ
      instances.sort((a, b) => {
        if (a.instanceNumber !== b.instanceNumber) {
          return a.instanceNumber - b.instanceNumber
        }
        return a.imagePositionZ - b.imagePositionZ
      })

      const first = instances[0]

      seriesList.push({
        seriesInstanceUid: seriesUid,
        seriesDescription: first.seriesDescription,
        seriesNumber: first.seriesNumber,
        modality: first.modality,
        rows: first.rows,
        columns: first.columns,
        instances: instances.map((h) => ({
          imageId: h.imageId,
          instanceNumber: h.instanceNumber,
          sopInstanceUid: h.sopInstanceUid,
          file: h.file,
        })),
        imageIds: instances.map((h) => h.imageId),
        thumbnailImageId: instances[Math.floor(instances.length / 2)]?.imageId,
      })
    }

    // Sort series by series number
    seriesList.sort((a, b) => a.seriesNumber - b.seriesNumber)

    studies.push({
      studyInstanceUid: studyUid,
      studyDescription: firstHeader.studyDescription,
      studyDate: firstHeader.studyDate,
      patientName: firstHeader.patientName,
      patientId: firstHeader.patientId,
      accessionNumber: firstHeader.accessionNumber,
      series: seriesList,
    })
  }

  return studies
}
