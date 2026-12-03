import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell.tsx'
import { UpdateNotice } from './components/layout/UpdateNotice.tsx'
import { CoursePage } from './features/course/CoursePage.tsx'
import { LanguagePicker } from './features/languages/LanguagePicker.tsx'
import { ListenPage } from './features/listening/ListenPage.tsx'
import { CardsPage } from './features/cards/CardsPage.tsx'
import { ModuleIndexPage } from './features/module/ModuleIndexPage.tsx'
import { UnitPage } from './features/module/UnitPage.tsx'
import { QuizPlayPage } from './features/practice/QuizPlayPage.tsx'
import { QuizScopePage } from './features/practice/QuizScopePage.tsx'
import { QuizSetupPage } from './features/practice/QuizSetupPage.tsx'
import { ReviewPage } from './features/review/ReviewPage.tsx'
import { SettingsPage } from './features/settings/SettingsPage.tsx'
import { usePrefs } from './hooks/stores.ts'

function Start() {
  const { language } = usePrefs()
  return <Navigate replace to={language ? `/learn/${language}` : '/languages'} />
}

export default function App() {
  return <>
  <UpdateNotice />
  <AppShell>
    <Routes>
      <Route path="/" element={<Start />} />
      <Route path="/languages" element={<LanguagePicker />} />
      <Route path="/learn/:locale" element={<CoursePage />} />
      <Route path="/learn/:locale/:module" element={<ModuleIndexPage />} />
      <Route path="/learn/:locale/:module/:unit" element={<UnitPage />} />
      <Route path="/cards/:locale/:module/:unit" element={<CardsPage />} />
      <Route path="/practice" element={<QuizScopePage />} />
      <Route path="/practice/:locale" element={<QuizScopePage />} />
      <Route path="/practice/:locale/setup" element={<QuizSetupPage />} />
      <Route path="/practice/:locale/play" element={<QuizPlayPage />} />
      <Route path="/listen" element={<ListenPage />} />
      <Route path="/review" element={<ReviewPage />} />
      <Route path="/settings" element={<SettingsPage />} />
      <Route path="*" element={<Navigate replace to="/" />} />
    </Routes>
  </AppShell>
  </>
}
