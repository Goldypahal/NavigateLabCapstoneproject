import React from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { SessionProvider } from './context/SessionContext.jsx'
import { ToastProvider } from './components/ui/Toast.jsx'
import AppShell from './components/AppShell.jsx'

import OverviewPage from './pages/Overview.jsx'
import UploadPage from './pages/Upload.jsx'
import EnergyPage from './pages/Energy.jsx'
import WaterPage from './pages/Water.jsx'
import AnalysisPage from './pages/Analysis.jsx'
import EvidencePage from './pages/Evidence.jsx'
import ReviewPage from './pages/Review.jsx'
import VerifyPage from './pages/Verify.jsx'
import ReportsPage from './pages/Reports.jsx'

export default function App() {
  return (
    <SessionProvider>
      <ToastProvider>
        <BrowserRouter>
          <AppShell>
            <Routes>
              <Route path="/" element={<UploadPage />} />
              <Route path="/overview" element={<OverviewPage />} />
              <Route path="/energy" element={<EnergyPage />} />
              <Route path="/water" element={<WaterPage />} />
              <Route path="/analysis" element={<AnalysisPage />} />
              <Route path="/evidence" element={<EvidencePage />} />
              <Route path="/review" element={<ReviewPage />} />
              <Route path="/verify" element={<VerifyPage />} />
              <Route path="/reports" element={<ReportsPage />} />
            </Routes>
          </AppShell>
        </BrowserRouter>
      </ToastProvider>
    </SessionProvider>
  )
}
