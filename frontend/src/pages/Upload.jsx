import React, { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Upload, FileText, Image, Mic, CheckCircle, AlertCircle, Loader2, Zap, Droplets } from 'lucide-react'
import { uploadCSV, uploadEvidence } from '../api/client.js'

function TrackToggle({ track, setTrack }) {
  return (
    <div className="flex gap-2 p-1 bg-gray-100 rounded-lg w-fit">
      <button
        onClick={() => setTrack('energy')}
        className={`flex items-center gap-1.5 px-4 py-2 rounded-md text-sm font-medium transition-colors
          ${track === 'energy' ? 'bg-white shadow-sm text-blue-700' : 'text-gray-500 hover:text-gray-700'}`}
      >
        <Zap className="w-4 h-4" /> Energy
      </button>
      <button
        onClick={() => setTrack('water')}
        className={`flex items-center gap-1.5 px-4 py-2 rounded-md text-sm font-medium transition-colors
          ${track === 'water' ? 'bg-white shadow-sm text-cyan-700' : 'text-gray-500 hover:text-gray-700'}`}
      >
        <Droplets className="w-4 h-4" /> Water
      </button>
      <button
        onClick={() => setTrack('both')}
        className={`flex items-center gap-1.5 px-4 py-2 rounded-md text-sm font-medium transition-colors
          ${track === 'both' ? 'bg-white shadow-sm text-purple-700' : 'text-gray-500 hover:text-gray-700'}`}
      >
        Both
      </button>
    </div>
  )
}

function FileDropZone({ label, accept, icon: Icon, onFile, hint }) {
  const ref = useRef()
  const [dragging, setDragging] = useState(false)
  const [files, setFiles] = useState([])

  function handle(fs) {
    const arr = Array.from(fs)
    setFiles(prev => [...prev, ...arr])
    arr.forEach(f => onFile(f))
  }

  return (
    <div
      onDragOver={e => { e.preventDefault(); setDragging(true) }}
      onDragLeave={() => setDragging(false)}
      onDrop={e => { e.preventDefault(); setDragging(false); handle(e.dataTransfer.files) }}
      onClick={() => ref.current.click()}
      className={`border-2 border-dashed rounded-xl p-6 cursor-pointer transition-colors text-center
        ${dragging ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'}`}
    >
      <input ref={ref} type="file" accept={accept} multiple hidden onChange={e => handle(e.target.files)} />
      <Icon className="w-8 h-8 mx-auto mb-2 text-gray-400" />
      <p className="font-medium text-gray-700">{label}</p>
      <p className="text-xs text-gray-400 mt-1">{hint}</p>
      {files.length > 0 && (
        <div className="mt-3 space-y-1">
          {files.map((f, i) => (
            <div key={i} className="flex items-center justify-center gap-1.5 text-xs text-green-700">
              <CheckCircle className="w-3.5 h-3.5" /> {f.name}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function StatusBadge({ msg, type }) {
  if (!msg) return null
  const tone = type === 'error' ? 'bg-red-50 text-red-700'
    : type === 'warn' ? 'bg-amber-50 text-amber-800' : 'bg-green-50 text-green-700'
  return (
    <div className={`flex items-start gap-2 p-3 rounded-lg text-sm mt-3 ${tone}`}>
      {type === 'error' ? <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" /> : <CheckCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />}
      <span>{msg}</span>
    </div>
  )
}

export default function UploadPage({ uploadId, setUploadId, track, setTrack }) {
  const navigate = useNavigate()
  const [csvStatuses, setCsvStatuses] = useState([])
  const [evidenceStatuses, setEvidenceStatuses] = useState([])
  const [loading, setLoading] = useState(false)
  const [currentUploadId, setCurrentUploadId] = useState(uploadId)

  // Evidence metadata fields (Bug 12)
  const [evDate, setEvDate] = useState(new Date().toISOString().split('T')[0])
  const [evShift, setEvShift] = useState('night')
  const [evEquipment, setEvEquipment] = useState('')
  const [noteText, setNoteText] = useState('')

  async function handleCSV(file, targetTrack) {
    setLoading(true)
    try {
      // Pass currentUploadId so subsequent CSVs share the same upload session (Bug 5)
      const res = await uploadCSV(file, targetTrack, currentUploadId)
      if (res.errors.length) {
        setCsvStatuses(prev => [...prev, { msg: `[${targetTrack.toUpperCase()}] ${res.errors.join('; ')}`, type: 'error' }])
      } else {
        const uid = res.upload_id
        if (!currentUploadId) {
          setCurrentUploadId(uid)
          setUploadId(uid)
        }
        setCsvStatuses(prev => [...prev, {
          msg: `✓ [${targetTrack.toUpperCase()}] ${res.rows_accepted} rows accepted (${file.name}). Session: ${uid}`,
          type: 'success'
        }])
      }
    } catch (e) {
      setCsvStatuses(prev => [...prev, { msg: `[${targetTrack.toUpperCase()}] Upload failed: ${e.message}`, type: 'error' }])
    }
    setLoading(false)
  }

  async function handleEvidence(file, text) {
    if (!currentUploadId) {
      setEvidenceStatuses(prev => [...prev, { msg: 'Upload a CSV first to establish an Upload session.', type: 'error' }])
      return
    }
    const label = file ? file.name : 'typed note'
    try {
      const res = await uploadEvidence(file, currentUploadId, {
        date: evDate,
        shift: evShift,
        equipment: evEquipment.trim() || undefined,
        text: text || undefined,
      })
      const needsReview = res.low_confidence_fields.length > 0 || /failed|could not|offline|manually/i.test(res.message)
      setEvidenceStatuses(prev => [...prev, {
        msg: `${res.source_id} · ${label} (${evShift || 'any'} shift, ${evEquipment || 'general'}) — ${res.message}`,
        type: needsReview ? 'warn' : 'success',
      }])
    } catch (e) {
      setEvidenceStatuses(prev => [...prev, { msg: `Failed: ${label} — ${e.response?.data?.detail || e.message}`, type: 'error' }])
    }
  }

  async function handleNote() {
    if (!noteText.trim()) return
    await handleEvidence(null, noteText.trim())
    setNoteText('')
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Upload Factory Data</h1>
        <p className="text-gray-500 mt-1">Upload meter readings, inspection sheets and voice notes to begin investigation.</p>
      </div>

      {/* Track selector */}
      <div className="card">
        <h2 className="font-semibold text-gray-800 mb-3">1. Select Track</h2>
        <TrackToggle track={track} setTrack={setTrack} />
        <p className="text-xs text-gray-400 mt-2">
          {track === 'energy' && 'Energy track: 15-min kWh readings. Required columns: timestamp, kwh'}
          {track === 'water' && 'Water track: daily water balance. Required columns: date, intake_kl, process_kl, discharge_kl'}
          {track === 'both' && 'Upload energy CSV first, then water CSV separately.'}
        </p>
      </div>

      {/* CSV Upload */}
      <div className="card space-y-4">
        <h2 className="font-semibold text-gray-800">2. Meter Readings CSV</h2>
        {loading && (
          <div className="flex items-center gap-2 text-sm text-blue-600 mb-2">
            <Loader2 className="w-4 h-4 animate-spin" /> Validating & processing CSV…
          </div>
        )}

        {track === 'both' ? (
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-medium text-blue-700 mb-1 flex items-center gap-1">
                <Zap className="w-3.5 h-3.5" /> Energy Meter CSV (15-min kWh)
              </p>
              <FileDropZone
                label="Drop Energy CSV"
                accept=".csv,text/csv"
                icon={FileText}
                onFile={f => handleCSV(f, 'energy')}
                hint="energy_readings.csv"
              />
            </div>
            <div>
              <p className="text-xs font-medium text-cyan-700 mb-1 flex items-center gap-1">
                <Droplets className="w-3.5 h-3.5" /> Water Meter CSV (Daily Balance)
              </p>
              <FileDropZone
                label="Drop Water CSV"
                accept=".csv,text/csv"
                icon={FileText}
                onFile={f => handleCSV(f, 'water')}
                hint="water_readings.csv"
              />
            </div>
          </div>
        ) : (
          <FileDropZone
            label={`Drop ${track === 'energy' ? 'Energy' : 'Water'} CSV file here or click to browse`}
            accept=".csv,text/csv"
            icon={FileText}
            onFile={f => handleCSV(f, track)}
            hint={track === 'energy' ? '15-min kWh readings (energy_readings.csv)' : 'Daily water balance readings (water_readings.csv)'}
          />
        )}

        {csvStatuses.map((st, i) => (
          <StatusBadge key={i} msg={st.msg} type={st.type} />
        ))}
      </div>

      {/* Evidence Upload */}
      <div className="card space-y-4">
        <div>
          <h2 className="font-semibold text-gray-800 mb-1">3. Inspection Sheets & Voice Notes</h2>
          <p className="text-xs text-gray-400">
            Upload observation records. Setting shift and equipment tags enables high-precision evidence linkage.
          </p>
        </div>

        {/* Evidence Metadata Tagging */}
        <div className="grid grid-cols-3 gap-3 p-3 bg-gray-50 rounded-lg text-xs">
          <div>
            <label className="block text-gray-600 font-medium mb-1">Observation Date</label>
            <input
              type="date"
              value={evDate}
              onChange={e => setEvDate(e.target.value)}
              className="w-full border rounded px-2 py-1.5 bg-white"
            />
          </div>
          <div>
            <label className="block text-gray-600 font-medium mb-1">Shift</label>
            <select
              value={evShift}
              onChange={e => setEvShift(e.target.value)}
              className="w-full border rounded px-2 py-1.5 bg-white"
            >
              <option value="day">Day (06:00 – 14:00)</option>
              <option value="evening">Evening (14:00 – 22:00)</option>
              <option value="night">Night (22:00 – 06:00)</option>
              <option value="">Any / Not Shift-Specific</option>
            </select>
          </div>
          <div>
            <label className="block text-gray-600 font-medium mb-1">Equipment Name / Line</label>
            <input
              type="text"
              value={evEquipment}
              onChange={e => setEvEquipment(e.target.value)}
              placeholder="e.g. Compressor AX-200, Line-1"
              className="w-full border rounded px-2 py-1.5 bg-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <FileDropZone
            label="Inspection Sheets / Nameplates"
            accept="image/*"
            icon={Image}
            onFile={f => handleEvidence(f)}
            hint="JPEG, PNG, WebP · handwritten sheets"
          />
          <FileDropZone
            label="Operator Voice Notes"
            accept="audio/*"
            icon={Mic}
            onFile={f => handleEvidence(f)}
            hint="WAV, MP3, M4A · timestamped transcription"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
            Typed note (shift log entry, or what a photo / recording says if it could not be read)
          </label>
          <textarea
            value={noteText}
            onChange={e => setNoteText(e.target.value)}
            rows={3}
            placeholder="e.g. Compressor kept running during the break; air line near Line 2 hissing."
            className="w-full border rounded-lg px-3 py-2 text-sm"
          />
          <div className="flex justify-end mt-2">
            <button className="btn-secondary text-sm" onClick={handleNote} disabled={!noteText.trim()}>
              Add note as evidence
            </button>
          </div>
        </div>
        {evidenceStatuses.map((s, i) => (
          <StatusBadge key={i} msg={s.msg} type={s.type} />
        ))}
      </div>

      {/* Proceed */}
      {currentUploadId && (
        <div className="flex justify-end">
          <button className="btn-primary" onClick={() => navigate('/analysis')}>
            Run Analysis →
          </button>
        </div>
      )}
    </div>
  )
}

