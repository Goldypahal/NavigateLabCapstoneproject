import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { getAnomalies, getActions, getThresholds } from '../api/client.js'

const SessionContext = createContext(null)

const STORAGE_KEY = 'resourcelens_session_v1'

function loadStored() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

export function SessionProvider({ children }) {
  const initial = loadStored()
  const [uploadId, setUploadId] = useState(initial.uploadId || null)
  const [track, setTrack] = useState(initial.track || 'energy')
  const [csvLogs, setCsvLogs] = useState(initial.csvLogs || [])
  const [evidenceLog, setEvidenceLog] = useState(initial.evidenceLog || [])
  const [runInfo, setRunInfo] = useState(initial.runInfo || null)
  const [verifications, setVerifications] = useState(initial.verifications || [])
  const [managerName, setManagerName] = useState(initial.managerName || '')
  const [anomalies, setAnomalies] = useState([])
  const [actions, setActions] = useState([])
  const [thresholds, setThresholds] = useState(null)
  const [workspaceLoading, setWorkspaceLoading] = useState(false)
  const [theme, setTheme] = useState(() => localStorage.getItem('rl_theme') || 'dark')

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    document.documentElement.classList.toggle('dark', theme === 'dark')
    localStorage.setItem('rl_theme', theme)
  }, [theme])

  useEffect(() => {
    try {
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ uploadId, track, csvLogs, evidenceLog, runInfo, verifications, managerName })
      )
    } catch {
      // ignore storage quota errors
    }
  }, [uploadId, track, csvLogs, evidenceLog, runInfo, verifications, managerName])

  useEffect(() => {
    getThresholds().then(setThresholds).catch(() => {})
  }, [])

  const refreshWorkspace = useCallback(async (id = uploadId) => {
    if (!id) {
      setAnomalies([])
      setActions([])
      return
    }
    setWorkspaceLoading(true)
    try {
      const [anomRes, actRes] = await Promise.allSettled([getAnomalies(id), getActions(id)])
      if (anomRes.status === 'fulfilled') setAnomalies(anomRes.value || [])
      else setAnomalies([])
      if (actRes.status === 'fulfilled') setActions(actRes.value || [])
      else setActions([])
    } finally {
      setWorkspaceLoading(false)
    }
  }, [uploadId])

  useEffect(() => {
    refreshWorkspace(uploadId)
  }, [uploadId, refreshWorkspace])

  function resetSession() {
    setUploadId(null)
    setCsvLogs([])
    setEvidenceLog([])
    setRunInfo(null)
    setVerifications([])
    setAnomalies([])
    setActions([])
    sessionStorage.removeItem(STORAGE_KEY)
  }

  return (
    <SessionContext.Provider
      value={{
        uploadId,
        setUploadId,
        track,
        setTrack,
        csvLogs,
        setCsvLogs,
        evidenceLog,
        setEvidenceLog,
        runInfo,
        setRunInfo,
        verifications,
        setVerifications,
        managerName,
        setManagerName,
        anomalies,
        setAnomalies,
        actions,
        setActions,
        thresholds,
        workspaceLoading,
        refreshWorkspace,
        resetSession,
        theme,
        toggleTheme: () => setTheme(t => (t === 'dark' ? 'light' : 'dark')),
      }}
    >
      {children}
    </SessionContext.Provider>
  )
}

export function useSession() {
  const ctx = useContext(SessionContext)
  if (!ctx) throw new Error('useSession must be used inside SessionProvider')
  return ctx
}
