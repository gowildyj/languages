import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import App from './App.tsx'
import './core/progress/activity.ts'
import './core/audio/awake.ts'
import './core/audio/follow.ts'
import { startSync } from './core/sync/controller.ts'
import { prefsStore } from './core/storage/prefs.ts'
import { startUpdateChecks } from './core/update/app.ts'
import './style.css'

// Theme lives on <html> so every token (and the page background) follows it; set before first paint.
const applyTheme = () => { document.documentElement.dataset.theme = prefsStore.get().theme }
applyTheme()
prefsStore.subscribe(applyTheme)

startUpdateChecks()
startSync()

createRoot(document.getElementById('root')!).render(
  <StrictMode><HashRouter><App /></HashRouter></StrictMode>,
)
