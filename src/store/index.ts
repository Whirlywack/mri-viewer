import { create } from 'zustand'
import type {
  DicomStudy,
  ViewMode,
  LayoutType,
  ToolName,
  LoadingState,
} from '@/types'

interface ViewerStore {
  // Studies
  studies: DicomStudy[]
  activeStudyUid: string | null
  activeSeriesUid: string | null

  // Viewport
  layout: LayoutType

  // Tools
  activeTool: ToolName

  // UI
  mode: ViewMode
  leftPanelOpen: boolean
  rightPanelOpen: boolean
  metadataPanelOpen: boolean

  // Loading
  loading: LoadingState
  hasLoadedFiles: boolean

  // Actions
  setStudies: (studies: DicomStudy[]) => void
  addStudy: (study: DicomStudy) => void
  setActiveStudy: (uid: string) => void
  setActiveSeries: (uid: string) => void
  setLayout: (layout: LayoutType) => void
  setActiveTool: (tool: ToolName) => void
  setMode: (mode: ViewMode) => void
  toggleMode: () => void
  toggleLeftPanel: () => void
  toggleRightPanel: () => void
  toggleMetadataPanel: () => void
  setLoading: (loading: Partial<LoadingState>) => void
  setHasLoadedFiles: (loaded: boolean) => void
  reset: () => void
}

const initialLoadingState: LoadingState = {
  phase: 'idle',
  filesRead: 0,
  totalFiles: 0,
}

export const useViewerStore = create<ViewerStore>((set, get) => ({
  studies: [],
  activeStudyUid: null,
  activeSeriesUid: null,
  layout: '1x1',
  activeTool: 'StackScroll',
  mode: 'consumer',
  leftPanelOpen: true,
  rightPanelOpen: false,
  metadataPanelOpen: false,
  loading: initialLoadingState,
  hasLoadedFiles: false,

  setStudies: (studies) => set({ studies }),

  addStudy: (study) =>
    set((state) => ({
      studies: [...state.studies, study],
      activeStudyUid: state.activeStudyUid ?? study.studyInstanceUid,
      activeSeriesUid:
        state.activeSeriesUid ??
        study.series[0]?.seriesInstanceUid ??
        null,
    })),

  setActiveStudy: (uid) => {
    const study = get().studies.find((s) => s.studyInstanceUid === uid)
    set({
      activeStudyUid: uid,
      activeSeriesUid: study?.series[0]?.seriesInstanceUid ?? null,
    })
  },

  setActiveSeries: (uid) => set({ activeSeriesUid: uid }),

  setLayout: (layout) => set({ layout }),

  setActiveTool: (tool) => set({ activeTool: tool }),

  setMode: (mode) => set({ mode }),

  toggleMode: () =>
    set((state) => ({
      mode: state.mode === 'consumer' ? 'professional' : 'consumer',
    })),

  toggleLeftPanel: () =>
    set((state) => ({ leftPanelOpen: !state.leftPanelOpen })),

  toggleRightPanel: () =>
    set((state) => ({ rightPanelOpen: !state.rightPanelOpen })),

  toggleMetadataPanel: () =>
    set((state) => ({ metadataPanelOpen: !state.metadataPanelOpen })),

  setLoading: (loading) =>
    set((state) => ({
      loading: { ...state.loading, ...loading },
    })),

  setHasLoadedFiles: (loaded) => set({ hasLoadedFiles: loaded }),

  reset: () =>
    set({
      studies: [],
      activeStudyUid: null,
      activeSeriesUid: null,
      loading: initialLoadingState,
      hasLoadedFiles: false,
    }),
}))
