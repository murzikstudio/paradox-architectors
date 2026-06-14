import React from 'react'
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { Navbar }          from './components/layout/Navbar'
import { LoadingSpinner }  from './components/ui'

// Pages
import { HomePage }        from './pages/HomePage'
import { LoginPage }       from './pages/LoginPage'
import { GamePage }        from './pages/GamePage'
import { ProfilePage }     from './pages/ProfilePage'
import { LeaderboardPage } from './pages/LeaderboardPage'
import { ShopPage }        from './pages/ShopPage'

// ── Protected route wrapper ────────────────────────────────────
function Protected({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return (
    <div className="min-h-screen bg-paradox-bg flex items-center justify-center">
      <LoadingSpinner size="lg" label="Загрузка..." />
    </div>
  )
  if (!user) return <Navigate to="/login" replace />
  return <>{children}</>
}

// ── App shell with navbar ──────────────────────────────────────
function AppShell() {
  const { loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen bg-paradox-bg flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="text-5xl animate-float">⚡</div>
          <LoadingSpinner size="lg" label="Инициализация..." />
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-paradox-bg font-game">
      <Routes>
        {/* Login: no navbar */}
        <Route path="/login" element={<LoginPage />} />

        {/* Auth callback (Supabase redirects here after OAuth) */}
        <Route path="/auth/callback" element={<Navigate to="/" replace />} />

        {/* Main app: with navbar */}
        <Route
          path="/*"
          element={
            <>
              <Navbar />
              <main>
                <Routes>
                  <Route path="/"            element={<HomePage />} />
                  <Route path="/leaderboard" element={<LeaderboardPage />} />
                  <Route path="/shop"        element={<ShopPage />} />
                  <Route path="/play"        element={
                    <Protected><GamePage /></Protected>
                  } />
                  <Route path="/profile"     element={
                    <Protected><ProfilePage /></Protected>
                  } />
                  {/* Catch-all */}
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </main>

              {/* Footer */}
              <footer className="border-t border-paradox-border/30 py-6 px-4 text-center">
                <p className="text-xs text-gray-600 font-game">
                  ⚡ Архитекторы Парадоксов · MVP v{import.meta.env.VITE_APP_VERSION ?? '0.1.0'}
                  {' · '}
                  <a
                    href="https://github.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-gray-400 transition-colors"
                  >
                    GitHub
                  </a>
                </p>
              </footer>
            </>
          }
        />
      </Routes>
    </div>
  )
}

// ── Root ───────────────────────────────────────────────────────
export default function App() {
  return (
    <AuthProvider>
      {/*
        HashRouter is required for GitHub Pages:
        GitHub Pages serves index.html only at the root,
        so client-side routing must use the hash fragment.
      */}
      <HashRouter>
        <AppShell />
      </HashRouter>
    </AuthProvider>
  )
}
