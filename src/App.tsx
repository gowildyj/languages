import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell.tsx'
import { CoursePage } from './features/course/CoursePage.tsx'
import { LanguagePicker } from './features/languages/LanguagePicker.tsx'
import { ListenPage } from './features/listening/ListenPage.tsx'
import { ModulePage } from './features/module/ModulePage.tsx'
import { QuizPage } from './features/practice/QuizPage.tsx'
import { ReviewPage } from './features/review/ReviewPage.tsx'
import { SettingsPage } from './features/settings/SettingsPage.tsx'
import { usePrefs } from './hooks/stores.ts'

function Start() {
  const { language } = usePrefs()
  return <Navigate replace to={language ? `/learn/${language}` : '/languages'} />
}

export default function App() {
  return <AppShell>
    <Routes>
      <Route path="/" element={<Start />} />
      <Route path="/languages" element={<LanguagePicker />} />
      <Route path="/learn/:locale" element={<CoursePage />} />
      <Route path="/learn/:locale/:module" element={<ModulePage />} />
      <Route path="/practice/:locale" element={<QuizPage />} />
      <Route path="/listen" element={<ListenPage />} />
      <Route path="/review" element={<ReviewPage />} />
      <Route path="/settings" element={<SettingsPage />} />
      <Route path="*" element={<Navigate replace to="/" />} />
    </Routes>
  </AppShell>
}
