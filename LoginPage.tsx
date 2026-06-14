import React, { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { Button } from '../components/ui'

export function LoginPage() {
  const { user, signInGoogle, loading } = useAuth()
  const navigate = useNavigate()

  // Redirect if already logged in
  useEffect(() => {
    if (!loading && user) navigate('/')
  }, [user, loading, navigate])

  return (
    <div className="min-h-screen bg-paradox-bg flex items-center justify-center p-4 relative overflow-hidden">
      {/* Animated background orbs */}
      <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-paradox-primary/10 rounded-full blur-3xl animate-float pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-paradox-glow/10 rounded-full blur-3xl animate-float pointer-events-none" style={{ animationDelay: '1.5s' }} />

      <div className="relative z-10 w-full max-w-sm flex flex-col items-center gap-8 animate-fade-in">
        {/* Logo */}
        <div className="text-center">
          <div className="text-6xl mb-4 animate-float">⚡</div>
          <h1 className="text-3xl font-game font-bold text-white tracking-wide">
            Архитекторы
          </h1>
          <h2 className="text-2xl font-game font-bold text-paradox-primary">
            Парадоксов
          </h2>
          <p className="text-gray-400 text-sm mt-3 font-game leading-relaxed">
            Тактическая PvP игра с управлением временем.<br />
            Планируй — исполняй — побеждай.
          </p>
        </div>

        {/* Feature highlights */}
        <div className="w-full grid grid-cols-3 gap-2">
          {[
            { icon: '⏰', label: 'Одновременное\nпланирование' },
            { icon: '🗺️', label: 'Контроль\nтерритории' },
            { icon: '🏆', label: 'Рейтинговые\nматчи' },
          ].map(f => (
            <div key={f.label} className="bg-paradox-card border border-paradox-border rounded-xl p-3 text-center">
              <div className="text-2xl mb-1">{f.icon}</div>
              <p className="text-xs text-gray-400 font-game leading-tight whitespace-pre-line">{f.label}</p>
            </div>
          ))}
        </div>

        {/* Login card */}
        <div className="w-full bg-paradox-card border border-paradox-border rounded-2xl p-6 flex flex-col gap-4 shadow-2xl shadow-black/50">
          <h3 className="font-game font-bold text-white text-center">Войти в игру</h3>

          <Button
            variant="glow"
            size="lg"
            className="w-full"
            onClick={signInGoogle}
            loading={loading}
            icon={
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
            }
          >
            Войти через Google
          </Button>

          <p className="text-xs text-gray-500 text-center font-game leading-relaxed">
            Продолжая, вы соглашаетесь на хранение ваших данных.<br />
            Монетизация — только косметика. Без pay-to-win.
          </p>
        </div>

        <p className="text-xs text-gray-600 font-game">MVP v{import.meta.env.VITE_APP_VERSION ?? '0.1.0'}</p>
      </div>
    </div>
  )
}
