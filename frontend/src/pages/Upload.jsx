import React, { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  FileText,
  Image as ImageIcon,
  Mic,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Zap,
  Droplets,
  Layers,
  UploadCloud,
  ArrowRight,
  Info,
} from 'lucide-react'
import { uploadCSV, uploadEvidence } from '../api/client.js'
import { useSession } from '../context/SessionContext.jsx'
import { useToast } from '../components/ui/Toast.jsx'

const MAX_BYTES = 50 * 1024 * 1024

function TrackToggle({ track, setTrack }) {
  const options = [
    { id: 'energy', label: 'Energy', icon: Zap, activeCls: 'border-[#F59E0B] bg-[#F59E0B]/15 text-[#F59E0B]' },
    { id: 'water', label: 'Water', icon: Droplets, activeCls: 'border-[#2DD4BF] bg-[#2DD4BF]/15 text-[#2DD4BF]' },
    { id: 'both', label: 'Both Tracks', icon: Layers, activeCls: 'border-[#38BDF8] bg-[#38BDF8]/15 text-[#38BDF8]' },
  ]
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Select resource track">
      {options.map(({ id, label, icon: Icon, activeCls }) => (
        <button
          key={id}
          type="button"
          onClick={() => setTrack(id)}
          aria-pressed={track === id}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${
            track === id
              ? activeCls
              : 'border-[var(--rl-border)] bg-[var(--rl-surface)] text-[var(--rl-muted)] hover:text-[var(--rl-text)]'
          }`}
        >
          <Icon className="w-4 h-4" aria-hidden="true" />
          <span>{label}</span>
        </button>
      ))}
    </div>
  )
}

function FileDropZone({ label, accept, icon: Icon, onFile, hint, accent = 'cyan', busy = false }) {
  const ref = useRef()
  const [dragging, setDragging] = useState(false)
  const [files, setFiles] = useState([])

  function handle(fs) {
    const arr = Array.from(fs || [])
    if (!arr.length) return
    setFiles(prev => [...prev, ...arr])
    arr.forEach(f => onFile(f))
  }

  const borderHover =
    accent === 'amber'
      ? 'hover:border-[#F59E0B]/60'
      : accent === 'teal'
        ? 'hover:border-[#2DD4BF]/60'
        : 'hover:border-[#38BDF8]/60'

  return (
    <div
      role="button"
      tabIndex={0}
      onDragOver={e => { e.preventDefault(); setDragging(true) }}
      onDragLeave={() => setDragging(false)}
      onDrop={e => { e.preventDefault(); setDragging(false); handle(e.dataTransfer.files) }}
      onClick={() => ref.current?.click()}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ref.current?.click() } }}
      className={`border-2 border-dashed rounded-xl p-5 cursor-pointer transition-colors text-center bg-[var(--rl-surface)] ${
        dragging ? 'border-[#38BDF8] bg-[#38BDF8]/10' : `border-[var(--rl-border)] ${borderHover}`
      }`}
    >
      <input ref={ref} type="file" accept={accept} multiple hidden onChange={e => handle(e.target.files)} />
      {busy ? (
        <Loader2 className="w-7 h-7 mx-auto mb-2 text-[#38BDF8] animate-spin" />
      ) : (
        <Icon className="w-7 h-7 mx-auto mb-2 text-[var(--rl-muted)]" aria-hidden="true" />
      )}
      <p className="text-sm font-medium text-[var(--rl-text)]">{label}</p>
      <p className="text-xs text-[var(--rl-muted)] mt-1">{hint}</p>
      {files.length > 0 && (
        <div className="mt-3 space-y-1">
          {files.map((f, i) => (
            <div key={i} className="inline-flex items-center gap-1.5 text-xs text-[#22C55E] mx-1">
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{f.name}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function StatusAlert({ msg, type }) {
  if (!msg) return null
  const cls =
    type === 'error'
      ? 'bg-[#F87171]/10 border-[#F87171]/35 text-[#F87171]'
      : type === 'warn'
        ? 'bg-[#FBBF24]/10 border-[#FBBF24]/35 text-[#FBBF24]'
        : 'bg-[#22C55E]/10 border-[#22C55E]/35 text-[#22C55E]'
  return (
    <div role="status" className={`flex items-start gap-2.5 p-3 rounded-lg border text-xs ${cls}`}>
      {type === 'error' ? (
        <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
      ) : (
        <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" />
      )}
      <span className="text-[var(--rl-text)] leading-relaxed">{msg}</span>
    </div>
  )
}

export default function UploadPage() {
  const navigate = useNavigate()
  const { addToast } = useToast()
  const {
    uploadId,
    setUploadId,
    track,
    setTrack,
    csvLogs,
    setCsvLogs,
    setEvidenceLog,
    refreshWorkspace,
  } = useSession()

  const [csvStatuses, setCsvStatuses] = useState([])
  const [evidenceStatuses, setEvidenceStatuses] = useState([])
  const [csvLoading, setCsvLoading] = useState(false)
  const [evLoading, setEvLoading] = useState(false)
  const [previewUrl, setPreviewUrl] = useState(null)

  const [evDate, setEvDate] = useState(new Date().toISOString().split('T')[0])
  const [evShift, setEvShift] = useState('night')
  const [evEquipment, setEvEquipment] = useState('')
  const [noteText, setNoteText] = useState('')

  async function handleCSV(file, targetTrack) {
    if (!file.name.toLowerCase().endsWith('.csv') && file.type !== 'text/csv') {
      const msg = `[${targetTrack.toUpperCase()}] Rejected "${file.name}": only .csv files are accepted.`
      setCsvStatuses(prev => [...prev, { msg, type: 'error' }])
      addToast(msg, 'error')
      return
    }
    if (file.size > MAX_BYTES) {
      const msg = `[${targetTrack.toUpperCase()}] Rejected "${file.name}": exceeds 50 MB limit.`
      setCsvStatuses(prev => [...prev, { msg, type: 'error' }])
      addToast(msg, 'error')
      return
    }

    setCsvLoading(true)
    try {
      const res = await uploadCSV(file, targetTrack, uploadId)
      if (res.errors?.length) {
        const msg = `[${targetTrack.toUpperCase()}] ${res.errors.join('; ')}`
        setCsvStatuses(prev => [...prev, { msg, type: 'error' }])
        addToast('CSV validation failed — see row errors.', 'error')
      } else {
        const uid = res.upload_id
        if (!uploadId) setUploadId(uid)
        const msg = `✓ [${targetTrack.toUpperCase()}] ${res.rows_accepted} rows accepted (${file.name}). Session: ${uid}`
        setCsvStatuses(prev => [
          ...prev,
          { msg, type: res.warnings?.length ? 'warn' : 'success' },
        ])
        if (res.warnings?.length) {
          setCsvStatuses(prev => [
            ...prev,
            { msg: `Warnings: ${res.warnings.join('; ')}`, type: 'warn' },
          ])
        }
        setCsvLogs(prev => [
          ...prev,
          { track: targetTrack, filename: file.name, rows: res.rows_accepted, warnings: res.warnings || [], uploadId: uid },
        ])
        addToast(`${file.name} ingested (${res.rows_accepted} rows).`, 'success')
        refreshWorkspace(uid)
      }
    } catch (e) {
      const msg = `[${targetTrack.toUpperCase()}] Upload failed: ${e.response?.data?.detail || e.message}`
      setCsvStatuses(prev => [...prev, { msg, type: 'error' }])
      addToast(msg, 'error')
    } finally {
      setCsvLoading(false)
    }
  }

  async function handleEvidence(file, text) {
    if (!uploadId) {
      const msg = 'Upload a meter CSV first to establish an investigation session.'
      setEvidenceStatuses(prev => [...prev, { msg, type: 'error' }])
      addToast(msg, 'error')
      return
    }
    if (file && file.size > MAX_BYTES) {
      const msg = `Rejected "${file.name}": exceeds 50 MB limit.`
      setEvidenceStatuses(prev => [...prev, { msg, type: 'error' }])
      return
    }
    if (file && file.type.startsWith('image/')) {
      setPreviewUrl(URL.createObjectURL(file))
    }

    const label = file ? file.name : 'typed note'
    setEvLoading(true)
    try {
      const res = await uploadEvidence(file, uploadId, {
        date: evDate,
        shift: evShift,
        equipment: evEquipment.trim() || undefined,
        text: text || undefined,
      })
      const needsReview =
        res.low_confidence_fields.length > 0 || /failed|could not|offline|manually/i.test(res.message)
      const msg = `${res.source_id} · ${label} (${evShift || 'any'} shift, ${evEquipment || 'general'}) — ${res.message}`
      setEvidenceStatuses(prev => [...prev, { msg, type: needsReview ? 'warn' : 'success' }])
      setEvidenceLog(prev => [
        ...prev,
        {
          source_id: res.source_id,
          upload_id: res.upload_id,
          evidence_type: res.evidence_type,
          filename: res.filename || null,
          date: evDate,
          shift: evShift || null,
          equipment: evEquipment.trim() || null,
          text: text || null,
          low_confidence_fields: res.low_confidence_fields || [],
          message: res.message,
        },
      ])
      addToast(`${res.source_id} recorded.`, needsReview ? 'info' : 'success')
    } catch (e) {
      const msg = `Failed: ${label} — ${e.response?.data?.detail || e.message}`
      setEvidenceStatuses(prev => [...prev, { msg, type: 'error' }])
      addToast(msg, 'error')
    } finally {
      setEvLoading(false)
    }
  }

  async function handleNote() {
    if (!noteText.trim()) return
    await handleEvidence(null, noteText.trim())
    setNoteText('')
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--rl-text)]">
            Data Ingestion & Evidence Intake
          </h2>
          <p className="text-sm text-[var(--rl-muted)] mt-1">
            Ingest meter telemetry CSVs and tag inspection sheets, voice recordings, or shift notes.
          </p>
        </div>
        {uploadId && (
          <button type="button" className="rl-btn-primary" onClick={() => navigate('/analysis')}>
            Proceed to AI Investigation <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Step 1: Resource Track */}
      <section className="rl-card space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[var(--rl-text)]">1. Select Resource Track</h3>
          <span className="text-xs font-mono text-[var(--rl-muted)]">Deterministic validation</span>
        </div>
        <TrackToggle track={track} setTrack={setTrack} />
        <p className="text-xs text-[var(--rl-muted)]">
          {track === 'energy' && 'Energy track expects 15-minute kWh readings. Required columns: timestamp, kwh.'}
          {track === 'water' && 'Water track expects daily mass balance readings. Required columns: date, intake_kl, process_kl, discharge_kl.'}
          {track === 'both' && 'Upload the Energy CSV and Water CSV into the same session below.'}
        </p>
      </section>

      {/* Step 2: Meter Readings CSV */}
      <section className="rl-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[var(--rl-text)]">2. Meter Readings CSV</h3>
            <p className="text-xs text-[var(--rl-muted)]">
              Validates required headers, numeric fields, duplicates, and negative readings (max 50 MB).
            </p>
          </div>
          {csvLoading && (
            <span className="inline-flex items-center gap-1.5 text-xs text-[#38BDF8]">
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Validating CSV…
            </span>
          )}
        </div>

        {track === 'both' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="text-xs font-medium text-[#F59E0B] flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5" /> Energy Meter CSV (15-min kWh)
              </div>
              <FileDropZone
                label="Drop Energy CSV or click to browse"
                accept=".csv,text/csv"
                icon={FileText}
                accent="amber"
                busy={csvLoading}
                onFile={f => handleCSV(f, 'energy')}
                hint="Required: timestamp, kwh"
              />
            </div>
            <div className="space-y-2">
              <div className="text-xs font-medium text-[#2DD4BF] flex items-center gap-1.5">
                <Droplets className="w-3.5 h-3.5" /> Water Balance CSV (Daily kL)
              </div>
              <FileDropZone
                label="Drop Water CSV or click to browse"
                accept=".csv,text/csv"
                icon={FileText}
                accent="teal"
                busy={csvLoading}
                onFile={f => handleCSV(f, 'water')}
                hint="Required: date, intake_kl, process_kl, discharge_kl"
              />
            </div>
          </div>
        ) : (
          <FileDropZone
            label={`Drop ${track === 'energy' ? 'Energy' : 'Water'} CSV file or click to browse`}
            accept=".csv,text/csv"
            icon={UploadCloud}
            accent={track === 'energy' ? 'amber' : 'teal'}
            busy={csvLoading}
            onFile={f => handleCSV(f, track)}
            hint={track === 'energy' ? '15-min kWh readings (timestamp, kwh)' : 'Daily water balance (date, intake_kl, process_kl, discharge_kl)'}
          />
        )}

        <div className="space-y-2">
          {csvStatuses.map((st, i) => (
            <StatusAlert key={i} msg={st.msg} type={st.type} />
          ))}
          {csvLogs.length > 0 && csvStatuses.length === 0 && (
            <StatusAlert
              type="success"
              msg={`Active session ${uploadId}: ${csvLogs.map(c => `${c.filename} (${c.rows} rows)`).join(', ')}`}
            />
          )}
        </div>
      </section>

      {/* Step 3: Multimodal Evidence Intake */}
      <section className="rl-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[var(--rl-text)]">
              3. Operational Evidence (Inspection Sheets, Voice Notes & Shift Logs)
            </h3>
            <p className="text-xs text-[var(--rl-muted)]">
              Code filters evidence by date window (±1 day), shift, and equipment before AI explanation.
            </p>
          </div>
          {evLoading && (
            <span className="inline-flex items-center gap-1.5 text-xs text-[#38BDF8]">
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Processing with Nexus AI…
            </span>
          )}
        </div>

        {/* Metadata tagging */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-lg bg-[var(--rl-surface)] border border-[var(--rl-border)]">
          <div>
            <label htmlFor="ev-date" className="block text-xs font-medium text-[var(--rl-muted)] mb-1">
              Observation Date
            </label>
            <input
              id="ev-date"
              type="date"
              value={evDate}
              onChange={e => setEvDate(e.target.value)}
              className="rl-input w-full"
            />
          </div>
          <div>
            <label htmlFor="ev-shift" className="block text-xs font-medium text-[var(--rl-muted)] mb-1">
              Shift
            </label>
            <select
              id="ev-shift"
              value={evShift}
              onChange={e => setEvShift(e.target.value)}
              className="rl-input w-full"
            >
              <option value="day">Day (06:00 – 14:00)</option>
              <option value="evening">Evening (14:00 – 22:00)</option>
              <option value="night">Night (22:00 – 06:00)</option>
              <option value="">Any / Not Shift-Specific</option>
            </select>
          </div>
          <div>
            <label htmlFor="ev-equipment" className="block text-xs font-medium text-[var(--rl-muted)] mb-1">
              Equipment / Line Tag
            </label>
            <input
              id="ev-equipment"
              type="text"
              value={evEquipment}
              onChange={e => setEvEquipment(e.target.value)}
              placeholder="e.g. Compressor AX-200, Line-1"
              className="rl-input w-full"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <FileDropZone
              label="Inspection Sheets / Equipment Nameplates"
              accept="image/*"
              icon={ImageIcon}
              busy={evLoading}
              onFile={f => handleEvidence(f)}
              hint="JPEG, PNG, WebP · Extracted by Nexus Vision with per-field confidence"
            />
            <p className="text-[11px] text-[var(--rl-muted)] flex items-start gap-1.5">
              <Info className="w-3.5 h-3.5 text-[#38BDF8] mt-0.5 flex-shrink-0" />
              <span>Fields with confidence &lt; 0.7 are withheld as unverified until manually typed.</span>
            </p>
          </div>

          <div className="space-y-2">
            <FileDropZone
              label="Operator Voice Notes"
              accept="audio/*"
              icon={Mic}
              busy={evLoading}
              onFile={f => handleEvidence(f)}
              hint="WAV, MP3, M4A, OGG, WebM · Transcribed with timestamps by Nexus STT"
            />
            <p className="text-[11px] text-[var(--rl-muted)] flex items-start gap-1.5">
              <Info className="w-3.5 h-3.5 text-[#38BDF8] mt-0.5 flex-shrink-0" />
              <span>Voice transcripts are scanned for prompt-injection commands before AI linking.</span>
            </p>
          </div>
        </div>

        {previewUrl && (
          <div className="p-3 rounded-lg bg-[var(--rl-surface)] border border-[var(--rl-border)] flex items-center gap-3">
            <img src={previewUrl} alt="Latest uploaded inspection sheet preview" className="w-20 h-20 object-cover rounded border border-[var(--rl-border)]" />
            <div className="text-xs text-[var(--rl-muted)]">
              <div className="font-semibold text-[var(--rl-text)]">Latest Image Preview</div>
              <div>Processed server-side by Nexus Vision.</div>
            </div>
          </div>
        )}

        {/* Typed note */}
        <div className="space-y-2">
          <label htmlFor="ev-note" className="block text-xs font-medium text-[var(--rl-muted)]">
            Typed operational note (or manual text for an unreadable sheet / recording)
          </label>
          <textarea
            id="ev-note"
            value={noteText}
            onChange={e => setNoteText(e.target.value)}
            rows={3}
            placeholder="e.g. Compressor kept running during the break; air line near Line 2 hissing."
            className="rl-input w-full"
          />
          <div className="flex justify-end">
            <button
              type="button"
              className="rl-btn-secondary"
              onClick={handleNote}
              disabled={!noteText.trim() || evLoading}
            >
              Add note as evidence
            </button>
          </div>
        </div>

        <div className="space-y-2">
          {evidenceStatuses.map((s, i) => (
            <StatusAlert key={i} msg={s.msg} type={s.type} />
          ))}
        </div>
      </section>

      {uploadId && (
        <div className="flex justify-end">
          <button type="button" className="rl-btn-primary" onClick={() => navigate('/analysis')}>
            Run Analysis <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  )
}
