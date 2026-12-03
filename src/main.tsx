import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import App from './App.tsx'
import './core/progress/activity.ts'
import { startSync } from './core/sync/controller.ts'
import { startUpdateChecks } from './core/update/app.ts'
import './style.css'

startUpdateChecks()
startSync()

createRoot(document.getElementById('root')!).render(
  <StrictMode><HashRouter><App /></HashRouter></StrictMode>,
)
