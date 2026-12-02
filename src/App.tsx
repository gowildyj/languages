import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell.tsx'
import { HomePage } from './features/home/HomePage.tsx'
import { LanguagePage } from './features/language/LanguagePage.tsx'
import { ListenPage } from './features/listening/ListenPage.tsx'
import { ModulePage } from './features/module/ModulePage.tsx'
import { ReviewPage } from './features/review/ReviewPage.tsx'

export default function App() {
  return <AppShell>
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/learn/:locale" element={<LanguagePage />} />
      <Route path="/learn/:locale/:module" element={<ModulePage />} />
      <Route path="/listen" element={<ListenPage />} />
      <Route path="/review" element={<ReviewPage />} />
      <Route path="*" element={<Navigate replace to="/" />} />
    </Routes>
  </AppShell>
}
