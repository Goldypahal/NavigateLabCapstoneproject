import axios from 'axios'

// In development Vite proxies /api to the backend. In production set VITE_API_URL,
// e.g. https://resourcelens-api.onrender.com/api (auto-appends /api if omitted)
const _rawApiUrl = (import.meta.env.VITE_API_URL || '/api').trim().replace(/\/+$/, '')
export const API_BASE = _rawApiUrl.endsWith('/api') ? _rawApiUrl : `${_rawApiUrl}/api`

const api = axios.create({
  baseURL: API_BASE,
  timeout: 180000, // live AI analysis of several anomalies can take a while
})

// ─── Upload ──────────────────────────────────────────────────────────────────

export async function uploadCSV(file, track, uploadId) {
  const form = new FormData()
  form.append('file', file)
  form.append('track', track)
  if (uploadId) form.append('upload_id', uploadId)
  const { data } = await api.post('/upload/csv', form)
  return data
}

// file may be null for a typed note; text with a file overrides an unreadable AI reading
export async function uploadEvidence(file, uploadId, { date, shift, equipment, text } = {}) {
  const form = new FormData()
  if (file) form.append('file', file)
  if (text) form.append('text', text)
  form.append('upload_id', uploadId)
  if (date) form.append('date', date)
  if (shift) form.append('shift', shift)
  if (equipment) form.append('equipment', equipment)
  const { data } = await api.post('/upload/evidence', form)
  return data
}

// ─── Analysis ────────────────────────────────────────────────────────────────

export async function runAnalysis({ uploadId, track, model, thresholdPct, sigma, baselineWeeks }) {
  const { data } = await api.post('/analysis/run', {
    upload_id: uploadId,
    track,
    model,
    threshold_pct: thresholdPct,
    sigma,
    baseline_weeks: baselineWeeks,
  })
  return data
}

export async function getAnomalies(uploadId) {
  const { data } = await api.get(`/analysis/${uploadId}/anomalies`)
  return data
}

// ─── Review ──────────────────────────────────────────────────────────────────

export async function getActions(uploadId) {
  const { data } = await api.get(`/review/${uploadId}/actions`)
  return data
}

export async function decideAction({ actionId, decision, managerName, editedText, notes }) {
  const { data } = await api.post('/review/decide', {
    action_id: actionId,
    decision,
    manager_name: managerName,
    edited_text: editedText,
    notes,
  })
  return data
}

export async function generateBriefing(uploadId, language = 'en') {
  const { data } = await api.post(`/review/${uploadId}/briefing?language=${language}`)
  return data
}

export function getBriefingAudioUrl(uploadId) {
  return `${API_BASE}/review/${uploadId}/briefing/audio?t=${Date.now()}`
}

export async function getBriefingText(uploadId) {
  const { data } = await api.get(`/review/${uploadId}/briefing/text`)
  return data
}

// ─── Verify ──────────────────────────────────────────────────────────────────

export async function verifyFix(track, actionId, file) {
  const form = new FormData()
  form.append('action_id', actionId)
  form.append('file', file)
  const { data } = await api.post(`/verify/${track}`, form)
  return data
}

// ─── Nexus usage log (token evidence) ───────────────────────────────────────

export async function getUsageSummary(sinceId = 0) {
  const { data } = await api.get('/usage/summary', { params: { since_id: sinceId } })
  return data
}

export async function getUsageRecent(limit = 50) {
  const { data } = await api.get('/usage/recent', { params: { limit } })
  return data
}

export async function getThresholds() {
  const { data } = await api.get('/config/thresholds')
  return data
}

