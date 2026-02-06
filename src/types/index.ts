export interface DicomInstance {
  imageId: string
  instanceNumber: number
  sopInstanceUid: string
  file: File
}

export interface DicomSeries {
  seriesInstanceUid: string
  seriesDescription: string
  seriesNumber: number
  modality: string
  instances: DicomInstance[]
  imageIds: string[]
  rows: number
  columns: number
  thumbnailImageId?: string
}

export interface DicomStudy {
  studyInstanceUid: string
  studyDescription: string
  studyDate: string
  patientName: string
  patientId: string
  accessionNumber: string
  series: DicomSeries[]
}

export type ViewMode = 'consumer' | 'professional'

export type LayoutType = '1x1' | '1x2' | '2x2'

export type ToolName =
  | 'WindowLevel'
  | 'Zoom'
  | 'Pan'
  | 'StackScroll'
  | 'Length'
  | 'Angle'
  | 'Probe'
  | 'RectangleROI'
  | 'EllipticalROI'
  | 'ArrowAnnotate'

export interface ViewportState {
  id: string
  seriesInstanceUid: string | null
  orientation: 'axial' | 'coronal' | 'sagittal'
}

export type LoadingPhase = 'idle' | 'reading' | 'parsing' | 'grouping' | 'rendering' | 'done'

export interface LoadingState {
  phase: LoadingPhase
  filesRead: number
  totalFiles: number
  currentFile?: string
}

export interface WindowLevelPreset {
  name: string
  window: number
  level: number
}
