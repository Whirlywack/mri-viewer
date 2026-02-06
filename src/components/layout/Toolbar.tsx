import {
  Move,
  ZoomIn,
  Hand,
  Ruler,
  TriangleAlert,
  Crosshair,
  Sun,
  RotateCcw,
  Maximize,
  Camera,
  Columns2,
  Grid2x2,
  PanelLeftOpen,
  PanelLeftClose,
  Info,
  ChevronDown,
  Monitor,
  Stethoscope,
} from 'lucide-react'
import { useViewerStore } from '@/store'
import { setActiveToolInGroup } from '@/core/toolGroups'
import { getRenderingEngine } from '@/core/rendering'
import { VIEWPORT_IDS, WL_PRESETS } from '@/core/constants'
import type { ToolName, LayoutType } from '@/types'
import { useState, useRef, useEffect } from 'react'

interface ToolButtonProps {
  icon: React.ReactNode
  label: string
  shortcut?: string
  active?: boolean
  onClick: () => void
}

function ToolButton({ icon, label, shortcut, active, onClick }: ToolButtonProps) {
  return (
    <button
      onClick={onClick}
      title={`${label}${shortcut ? ` (${shortcut.toUpperCase()})` : ''}`}
      className={`flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
        active
          ? 'bg-sky-600 text-white'
          : 'text-slate-400 hover:bg-slate-700 hover:text-slate-200'
      }`}
    >
      {icon}
    </button>
  )
}

function Divider() {
  return <div className="mx-1 h-6 w-px bg-slate-700" />
}

export function Toolbar() {
  const activeTool = useViewerStore((s) => s.activeTool)
  const mode = useViewerStore((s) => s.mode)
  const layout = useViewerStore((s) => s.layout)
  const leftPanelOpen = useViewerStore((s) => s.leftPanelOpen)
  const metadataPanelOpen = useViewerStore((s) => s.metadataPanelOpen)
  const setActiveTool = useViewerStore((s) => s.setActiveTool)
  const toggleMode = useViewerStore((s) => s.toggleMode)
  const toggleLeftPanel = useViewerStore((s) => s.toggleLeftPanel)
  const toggleMetadataPanel = useViewerStore((s) => s.toggleMetadataPanel)
  const setLayout = useViewerStore((s) => s.setLayout)

  const [showWLPresets, setShowWLPresets] = useState(false)
  const wlRef = useRef<HTMLDivElement>(null)

  // Close WL presets on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (wlRef.current && !wlRef.current.contains(e.target as Node)) {
        setShowWLPresets(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleToolClick = (tool: ToolName) => {
    setActiveTool(tool)
    setActiveToolInGroup(tool)
  }

  const handleReset = () => {
    try {
      const engine = getRenderingEngine()
      const viewport = engine.getStackViewport(VIEWPORT_IDS.main)
      if (viewport) {
        viewport.resetCamera()
        viewport.resetProperties()
        viewport.render()
      }
    } catch { /* ignore */ }
  }

  const handleScreenshot = () => {
    try {
      const engine = getRenderingEngine()
      const viewport = engine.getStackViewport(VIEWPORT_IDS.main)
      if (viewport) {
        const canvas = viewport.getCanvas()
        const link = document.createElement('a')
        link.download = 'mri-screenshot.png'
        link.href = canvas.toDataURL('image/png')
        link.click()
      }
    } catch { /* ignore */ }
  }

  const handleFullscreen = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen()
    } else {
      document.documentElement.requestFullscreen()
    }
  }

  const applyWLPreset = (ww: number, wl: number) => {
    try {
      const engine = getRenderingEngine()
      const viewport = engine.getStackViewport(VIEWPORT_IDS.main)
      if (viewport) {
        viewport.setProperties({ voiRange: { lower: wl - ww / 2, upper: wl + ww / 2 } })
        viewport.render()
      }
    } catch { /* ignore */ }
    setShowWLPresets(false)
  }

  const isPro = mode === 'professional'

  return (
    <div className="flex h-12 items-center gap-1 border-b border-slate-800 bg-slate-900 px-3">
      {/* Left panel toggle */}
      <ToolButton
        icon={leftPanelOpen ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}
        label="Toggle Series Panel"
        onClick={toggleLeftPanel}
      />

      <Divider />

      {/* Navigation tools */}
      <ToolButton
        icon={<Move size={18} />}
        label="Scroll"
        shortcut="s"
        active={activeTool === 'StackScroll'}
        onClick={() => handleToolClick('StackScroll')}
      />
      <div className="relative" ref={wlRef}>
        <ToolButton
          icon={<Sun size={18} />}
          label="Window/Level"
          shortcut="w"
          active={activeTool === 'WindowLevel'}
          onClick={() => handleToolClick('WindowLevel')}
        />
        {isPro && (
          <button
            onClick={() => setShowWLPresets(!showWLPresets)}
            className="absolute -bottom-0.5 -right-0.5 rounded-sm bg-slate-700 p-0.5 text-slate-400 hover:text-slate-200"
          >
            <ChevronDown size={8} />
          </button>
        )}
        {showWLPresets && (
          <div className="absolute left-0 top-full z-50 mt-1 w-40 rounded-lg border border-slate-700 bg-slate-800 py-1 shadow-xl">
            {WL_PRESETS.map((preset) => (
              <button
                key={preset.name}
                onClick={() => applyWLPreset(preset.window, preset.level)}
                className="flex w-full items-center px-3 py-1.5 text-left text-xs text-slate-300 hover:bg-slate-700"
              >
                {preset.name}
                <span className="ml-auto text-slate-500">
                  {preset.window}/{preset.level}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
      <ToolButton
        icon={<ZoomIn size={18} />}
        label="Zoom"
        shortcut="z"
        active={activeTool === 'Zoom'}
        onClick={() => handleToolClick('Zoom')}
      />
      <ToolButton
        icon={<Hand size={18} />}
        label="Pan"
        shortcut="p"
        active={activeTool === 'Pan'}
        onClick={() => handleToolClick('Pan')}
      />

      {/* Measurement tools (pro mode) */}
      {isPro && (
        <>
          <Divider />
          <ToolButton
            icon={<Ruler size={18} />}
            label="Length"
            shortcut="l"
            active={activeTool === 'Length'}
            onClick={() => handleToolClick('Length')}
          />
          <ToolButton
            icon={<TriangleAlert size={18} />}
            label="Angle"
            shortcut="a"
            active={activeTool === 'Angle'}
            onClick={() => handleToolClick('Angle')}
          />
          <ToolButton
            icon={<Crosshair size={18} />}
            label="Probe"
            active={activeTool === 'Probe'}
            onClick={() => handleToolClick('Probe')}
          />
        </>
      )}

      <Divider />

      {/* Actions */}
      <ToolButton
        icon={<RotateCcw size={18} />}
        label="Reset"
        shortcut="r"
        onClick={handleReset}
      />
      <ToolButton
        icon={<Camera size={18} />}
        label="Screenshot"
        onClick={handleScreenshot}
      />
      <ToolButton
        icon={<Maximize size={18} />}
        label="Fullscreen"
        shortcut="f"
        onClick={handleFullscreen}
      />

      {/* Pro: Layout options */}
      {isPro && (
        <>
          <Divider />
          <ToolButton
            icon={<Monitor size={18} />}
            label="Single View"
            active={layout === '1x1'}
            onClick={() => setLayout('1x1')}
          />
          <ToolButton
            icon={<Columns2 size={18} />}
            label="Side by Side"
            active={layout === '1x2'}
            onClick={() => setLayout('1x2')}
          />
          <ToolButton
            icon={<Grid2x2 size={18} />}
            label="Grid View"
            active={layout === '2x2'}
            onClick={() => setLayout('2x2')}
          />
        </>
      )}

      {/* Spacer */}
      <div className="flex-1" />

      {/* Metadata toggle */}
      {isPro && (
        <ToolButton
          icon={<Info size={18} />}
          label="DICOM Tags"
          active={metadataPanelOpen}
          onClick={toggleMetadataPanel}
        />
      )}

      <Divider />

      {/* Mode toggle */}
      <button
        onClick={toggleMode}
        className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
          isPro
            ? 'bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600/30'
            : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
        }`}
      >
        {isPro ? (
          <>
            <Stethoscope size={14} />
            Pro
          </>
        ) : (
          <>
            <Monitor size={14} />
            Simple
          </>
        )}
      </button>
    </div>
  )
}
