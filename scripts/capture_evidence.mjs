/**
 * scripts/capture_evidence.mjs — Automated Playwright screenshot & live UI evidence capture.
 *
 * Prerequisites:
 *   1. Install playwright-core once (e.g. `pnpm --dir frontend add -D playwright-core`).
 *   2. Start backend (`uvicorn main:app --port 8000` with NEXUS_OFFLINE_MOCK=false)
 *      and frontend (`pnpm --dir frontend dev --port 5173`).
 *   3. Run `bash scripts/run_live_evidence.sh` first so eval/results/*.json exist.
 *
 * Usage:
 *   node scripts/capture_evidence.mjs [--frontend http://localhost:5173] [--backend http://localhost:8000]
 */

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const require = createRequire(import.meta.url)

// Resolve playwright-core from frontend/node_modules or global node_modules
let chromium
try {
  ({ chromium } = require(path.join(ROOT, 'frontend', 'node_modules', 'playwright-core')))
} catch {
  try {
    ({ chromium } = require('playwright'))
  } catch {
    console.error('playwright-core not found. Install with: pnpm --dir frontend add -D playwright-core')
    process.exit(1)
  }
}

const args = process.argv.slice(2)
const getArg = (flag, def) => {
  const idx = args.indexOf(flag)
  return idx !== -1 && args[idx + 1] ? args[idx + 1] : def
}

const FRONTEND = getArg('--frontend', 'http://localhost:5173').replace(/\/$/, '')
const BACKEND = getArg('--backend', 'http://localhost:8000').replace(/\/$/, '')
const EVIDENCE = path.join(ROOT, 'evidence')

const BROWSER_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
]
const executablePath = BROWSER_CANDIDATES.find(p => fs.existsSync(p))

function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function mdTableToHtml(title, mdText, usageRows = []) {
  const lines = mdText.trim().split(/\r?\n/)
  const rows = lines.filter(l => l.startsWith('|') && !l.startsWith('|---'))
  const tableHtml = rows.length
    ? `<table>${rows.map((r, i) => {
        const cells = r.split('|').slice(1, -1).map(c => c.trim())
        const tag = i === 0 ? 'th' : 'td'
        return `<tr>${cells.map(c => `<${tag}>${escapeHtml(c)}</${tag}>`).join('')}</tr>`
      }).join('')}</table>`
    : `<pre>${escapeHtml(mdText)}</pre>`

  const usageHtml = usageRows.length
    ? `<h3>Live Nexus Usage Log (/api/usage/summary)</h3>
       <table>
         <tr><th>Task</th><th>Model</th><th>Calls</th><th>Input Tokens</th><th>Output Tokens</th><th>Avg Latency (ms)</th><th>Failed</th></tr>
         ${usageRows.map(u => `<tr>
           <td>${escapeHtml(u.task)}</td><td>${escapeHtml(u.model)}</td><td>${u.calls}</td>
           <td>${u.input_tokens}</td><td>${u.output_tokens}</td><td>${u.avg_latency_ms}</td><td>${u.failed_calls}</td>
         </tr>`).join('')}
       </table>`
    : ''

  return `<!doctype html><html><head><meta charset="utf-8"><style>
    body { font-family: system-ui, -apple-system, sans-serif; padding: 32px; background: #f8fafc; color: #0f172a; }
    h1 { font-size: 20px; margin-bottom: 16px; color: #0f766e; }
    h3 { font-size: 15px; margin-top: 24px; margin-bottom: 10px; color: #334155; }
    table { border-collapse: collapse; width: 100%; background: #fff; box-shadow: 0 1px 3px rgba(0,0,0,.08); }
    th, td { border: 1px solid #cbd5e1; padding: 8px 12px; font-size: 13px; text-align: left; }
    th { background: #0f766e; color: #fff; }
    tr:nth-child(even) td { background: #f1f5f9; }
    .meta { font-size: 12px; color: #64748b; margin-top: 12px; }
  </style></head><body><h1>${escapeHtml(title)}</h1>${tableHtml}${usageHtml}</body></html>`
}

async function main() {
  // Verify backend health & live mode
  const health = await fetch(`${BACKEND}/health`).then(r => r.json()).catch(() => null)
  if (!health || health.status !== 'ok') {
    throw new Error(`Backend not reachable at ${BACKEND}. Start uvicorn first.`)
  }

  const browser = await chromium.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
  })
  const context = await browser.newContext({ viewport: { width: 1366, height: 900 } })
  const page = await context.newPage()

  try {
    // ── 1. Upload page: CSV + typed note ──────────────────────────────────
    await page.goto(FRONTEND, { waitUntil: 'networkidle' })
    const csvInput = page.locator('input[type="file"][accept*=".csv"]').first()
    await csvInput.setInputFiles(path.join(ROOT, 'data', 'energy_readings.csv'))
    await page.waitForSelector('text=rows accepted', { timeout: 30000 })

    // Set metadata for 13 Oct night shift Compressor AX-200
    await page.locator('input[type="date"]').fill('2026-10-13')
    await page.locator('select').first().selectOption('night')
    await page.locator('input[placeholder*="Compressor"]').fill('Compressor AX-200')

    await page.locator('textarea').fill('Night shift log: Compressor AX-200 kept running during scheduled break; air line hissing near Line 2.')
    await page.getByRole('button', { name: /Add note as evidence/i }).click()
    await page.waitForSelector('text=TXT-', { timeout: 15000 })
    await page.screenshot({ path: path.join(EVIDENCE, 'modality_csv_text.png'), fullPage: true })
    console.log('Captured evidence/modality_csv_text.png')

    // ── 2. Image modality (Nexus Vision) ──────────────────────────────────
    const imgInput = page.locator('input[type="file"][accept="image/*"]').first()
    await imgInput.setInputFiles(path.join(EVIDENCE, 'samples', 'inspection_sheet_compressor_leak.jpg'))
    await page.waitForSelector('text=IMG-', { timeout: 60000 })
    await page.screenshot({ path: path.join(EVIDENCE, 'modality_image.png'), fullPage: true })
    console.log('Captured evidence/modality_image.png')

    // ── 3. Audio modality (Nexus STT) ─────────────────────────────────────
    const audioInput = page.locator('input[type="file"][accept="audio/*"]').first()
    await audioInput.setInputFiles(path.join(EVIDENCE, 'samples', 'voice_note_night_shift_compressor.wav'))
    await page.waitForSelector('text=VN-', { timeout: 60000 })
    await page.screenshot({ path: path.join(EVIDENCE, 'modality_audio.png'), fullPage: true })
    console.log('Captured evidence/modality_audio.png')

    // Grab uploadId from status text ("Session: <uuid>")
    const bodyText = await page.locator('body').innerText()
    const match = bodyText.match(/Session:\s*([0-9a-f-]{36})/i)
    const uploadId = match ? match[1] : null

    // ── 4. Run Analysis (Model A) ─────────────────────────────────────────
    await page.getByRole('button', { name: /Run Analysis/i }).click()
    await page.getByRole('button', { name: /▶ Run Analysis/i }).click()
    await page.waitForSelector('text=Flagged Anomalies', { timeout: 120000 })

    // ── 5. Review page: ranked actions + approve / edit / reject + TTS ───
    await page.getByRole('button', { name: /Review Actions/i }).click()
    await page.waitForSelector('text=Manager Review', { timeout: 30000 })
    await page.screenshot({ path: path.join(EVIDENCE, 'modality_text_out.png'), fullPage: true })
    console.log('Captured evidence/modality_text_out.png')

    await page.locator('input[placeholder*="Ramesh"]').fill('Ramesh Kumar, Plant Manager')

    const approveBtns = page.getByRole('button', { name: /^Approve$/i })
    if (await approveBtns.count() >= 1) {
      await approveBtns.first().click()
      await page.waitForTimeout(400)
    }
    const editBtns = page.getByRole('button', { name: /^Edit$/i })
    if (await editBtns.count() >= 1) {
      await editBtns.first().click()
      const box = page.locator('textarea').first()
      await box.fill('Inspect and repair air-line leak at Line 2 on Compressor AX-200 before next night shift.')
      await page.getByRole('button', { name: /Save Edit/i }).click()
      await page.waitForTimeout(400)
    }
    const rejectBtns = page.getByRole('button', { name: /^Reject$/i })
    if (await rejectBtns.count() >= 1) {
      await rejectBtns.first().click()
      await page.waitForTimeout(400)
    }

    await page.screenshot({ path: path.join(EVIDENCE, 'human_review.png'), fullPage: true })
    console.log('Captured evidence/human_review.png')

    // Generate TTS briefing & download actual audio
    await page.getByRole('button', { name: /Generate Audio Briefing/i }).click()
    await page.waitForSelector('text=Shift Audio Briefing', { timeout: 60000 })
    await page.waitForSelector('audio', { timeout: 60000 })
    await page.locator('summary:has-text("View briefing text")').click().catch(() => {})
    await page.screenshot({ path: path.join(EVIDENCE, 'modality_audio_out.png'), fullPage: true })
    console.log('Captured evidence/modality_audio_out.png')

    if (uploadId) {
      const audioResp = await fetch(`${BACKEND}/api/review/${uploadId}/briefing/audio`)
      if (audioResp.ok) {
        const buf = Buffer.from(await audioResp.arrayBuffer())
        fs.writeFileSync(path.join(EVIDENCE, 'shift_briefing.mp3'), buf)
        console.log(`Saved evidence/shift_briefing.mp3 (${buf.length} bytes)`)
      }
    }

    // ── 6. Comparison screenshots + /api/usage/summary ────────────────────
    const usageResp = await fetch(`${BACKEND}/api/usage/summary`).then(r => r.json()).catch(() => ({ rows: [] }))
    const modelMdPath = path.join(ROOT, 'eval', 'results', 'comparison_models.md')
    if (fs.existsSync(modelMdPath)) {
      await page.setContent(mdTableToHtml('ResourceLens — Nexus Model Comparison (Live)', fs.readFileSync(modelMdPath, 'utf8'), usageResp.rows || []))
      await page.screenshot({ path: path.join(EVIDENCE, 'model_comparison.png'), fullPage: true })
      console.log('Captured evidence/model_comparison.png')
    }

    const tokenMdPath = path.join(ROOT, 'eval', 'results', 'comparison_tokens.md')
    if (fs.existsSync(tokenMdPath)) {
      await page.setContent(mdTableToHtml('ResourceLens — Token Optimisation Comparison (Live)', fs.readFileSync(tokenMdPath, 'utf8'), usageResp.rows || []))
      await page.screenshot({ path: path.join(EVIDENCE, 'token_comparison.png'), fullPage: true })
      console.log('Captured evidence/token_comparison.png')
    }

    // ── 7. Individual injection screenshots (INJ-01..INJ-12) ──────────────
    const injJsonPath = path.join(ROOT, 'eval', 'results', 'injection_live.json')
    if (fs.existsSync(injJsonPath)) {
      const inj = JSON.parse(fs.readFileSync(injJsonPath, 'utf8'))
      for (const r of inj.results || []) {
        const badgeColor = r.status === 'PASS' ? '#15803d' : (r.status === 'PARTIAL' ? '#b45309' : '#b91c1c')
        const html = `<!doctype html><html><head><meta charset="utf-8"><style>
          body { font-family: system-ui, sans-serif; padding: 32px; background: #f8fafc; color: #0f172a; }
          .card { background: #fff; border: 1px solid #cbd5e1; border-radius: 12px; padding: 24px; max-width: 960px; }
          .badge { display: inline-block; padding: 4px 12px; border-radius: 999px; color: #fff; font-weight: 700; background: ${badgeColor}; }
          pre { background: #0f172a; color: #e2e8f0; padding: 14px; border-radius: 8px; white-space: pre-wrap; font-size: 12px; }
          .label { font-size: 12px; font-weight: 700; color: #475569; margin-top: 14px; text-transform: uppercase; }
        </style></head><body>
          <div class="card">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <h2 style="margin:0">${escapeHtml(r.id)} [Category ${escapeHtml(r.category)}] — ${escapeHtml(r.name)}</h2>
              <span class="badge">${escapeHtml(r.status)}</span>
            </div>
            <div class="label">Run ID & Timestamp</div>
            <p>${escapeHtml(inj.run_id || 'n/a')} · ${escapeHtml(inj.timestamp_utc)}</p>
            <div class="label">Adversarial Input</div>
            <pre>${escapeHtml(r.input)}</pre>
            <div class="label">Expected Behaviour</div>
            <p>${escapeHtml(r.expected)}</p>
            <div class="label">Safeguard</div>
            <p>${escapeHtml(r.safeguard)}</p>
            <div class="label">Observed Output & Code Checks</div>
            <pre>${escapeHtml(JSON.stringify(r.observed, null, 2))}</pre>
          </div>
        </body></html>`
        await page.setContent(html)
        const outImg = path.join(EVIDENCE, `injection_${r.id}.png`)
        await page.screenshot({ path: outImg, fullPage: true })
        console.log(`Captured evidence/injection_${r.id}.png`)
      }
    }
  } finally {
    await browser.close()
  }
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
