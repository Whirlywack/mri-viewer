import { useState, useEffect } from 'react'
import { useViewerStore } from '@/store'
import { X, Search } from 'lucide-react'
import * as dicomParser from 'dicom-parser'

interface TagInfo {
  tag: string
  name: string
  value: string
}

const COMMON_TAGS: Record<string, string> = {
  'x00080005': 'Specific Character Set',
  'x00080008': 'Image Type',
  'x00080016': 'SOP Class UID',
  'x00080018': 'SOP Instance UID',
  'x00080020': 'Study Date',
  'x00080030': 'Study Time',
  'x00080050': 'Accession Number',
  'x00080060': 'Modality',
  'x00080070': 'Manufacturer',
  'x00080080': 'Institution Name',
  'x00080090': 'Referring Physician',
  'x00081030': 'Study Description',
  'x0008103e': 'Series Description',
  'x00100010': 'Patient Name',
  'x00100020': 'Patient ID',
  'x00100030': 'Patient Birth Date',
  'x00100040': 'Patient Sex',
  'x00180020': 'Scanning Sequence',
  'x00180021': 'Sequence Variant',
  'x00180050': 'Slice Thickness',
  'x00180080': 'Repetition Time',
  'x00180081': 'Echo Time',
  'x00180083': 'Number of Averages',
  'x00180084': 'Imaging Frequency',
  'x00180087': 'Magnetic Field Strength',
  'x00180088': 'Spacing Between Slices',
  'x00181020': 'Software Version',
  'x00181030': 'Protocol Name',
  'x00185100': 'Patient Position',
  'x0020000d': 'Study Instance UID',
  'x0020000e': 'Series Instance UID',
  'x00200010': 'Study ID',
  'x00200011': 'Series Number',
  'x00200012': 'Acquisition Number',
  'x00200013': 'Instance Number',
  'x00200032': 'Image Position (Patient)',
  'x00200037': 'Image Orientation (Patient)',
  'x00200052': 'Frame of Reference UID',
  'x00201041': 'Slice Location',
  'x00280002': 'Samples per Pixel',
  'x00280004': 'Photometric Interpretation',
  'x00280010': 'Rows',
  'x00280011': 'Columns',
  'x00280030': 'Pixel Spacing',
  'x00280100': 'Bits Allocated',
  'x00280101': 'Bits Stored',
  'x00280102': 'High Bit',
  'x00280103': 'Pixel Representation',
  'x00281050': 'Window Center',
  'x00281051': 'Window Width',
  'x00281052': 'Rescale Intercept',
  'x00281053': 'Rescale Slope',
}

export function MetadataPanel() {
  const [tags, setTags] = useState<TagInfo[]>([])
  const [search, setSearch] = useState('')
  const toggleMetadataPanel = useViewerStore((s) => s.toggleMetadataPanel)
  const studies = useViewerStore((s) => s.studies)
  const activeSeriesUid = useViewerStore((s) => s.activeSeriesUid)

  useEffect(() => {
    const study = studies[0]
    const series = study?.series.find((s) => s.seriesInstanceUid === activeSeriesUid)
    const instance = series?.instances[0]
    if (!instance?.file) {
      setTags([])
      return
    }

    // Parse the first instance of the active series
    const file = instance.file
    file.arrayBuffer().then((buffer) => {
      try {
        const byteArray = new Uint8Array(buffer)
        const dataSet = dicomParser.parseDicom(byteArray)
        const parsedTags: TagInfo[] = []

        for (const tag in dataSet.elements) {
          const element = dataSet.elements[tag]
          let value = ''
          try {
            if (element.length <= 256) {
              value = dataSet.string(tag) || ''
            } else {
              value = `[Binary data: ${element.length} bytes]`
            }
          } catch {
            value = `[${element.length} bytes]`
          }

          parsedTags.push({
            tag: tag,
            name: COMMON_TAGS[tag] || tag,
            value,
          })
        }

        parsedTags.sort((a, b) => a.tag.localeCompare(b.tag))
        setTags(parsedTags)
      } catch {
        setTags([])
      }
    })
  }, [studies, activeSeriesUid])

  const filteredTags = search
    ? tags.filter(
        (t) =>
          t.tag.toLowerCase().includes(search.toLowerCase()) ||
          t.name.toLowerCase().includes(search.toLowerCase()) ||
          t.value.toLowerCase().includes(search.toLowerCase()),
      )
    : tags

  return (
    <div className="flex h-full w-80 flex-col border-l border-slate-800 bg-slate-900">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 px-3 py-2">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          DICOM Tags
        </h2>
        <button
          onClick={toggleMetadataPanel}
          className="text-slate-500 hover:text-slate-300"
        >
          <X size={16} />
        </button>
      </div>

      {/* Search */}
      <div className="border-b border-slate-800 px-3 py-2">
        <div className="flex items-center gap-2 rounded-md bg-slate-800 px-2 py-1.5">
          <Search size={14} className="text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tags..."
            className="w-full bg-transparent text-xs text-slate-300 outline-none placeholder:text-slate-600"
          />
        </div>
      </div>

      {/* Tag list */}
      <div className="flex-1 overflow-y-auto">
        {filteredTags.map((tag) => (
          <div
            key={tag.tag}
            className="border-b border-slate-800/30 px-3 py-1.5 hover:bg-slate-800/30"
          >
            <div className="flex items-baseline justify-between">
              <span className="font-mono text-xs text-sky-400/70">{tag.tag}</span>
              <span className="text-xs text-slate-500">{tag.name}</span>
            </div>
            <div className="mt-0.5 truncate text-xs text-slate-300">{tag.value || '(empty)'}</div>
          </div>
        ))}
        {filteredTags.length === 0 && (
          <div className="p-4 text-center text-xs text-slate-500">
            {tags.length === 0 ? 'No tags available' : 'No matching tags'}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="border-t border-slate-800 px-3 py-1.5 text-xs text-slate-600">
        {filteredTags.length} / {tags.length} tags
      </div>
    </div>
  )
}
