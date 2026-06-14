import React, { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import clsx from 'clsx'
import { useAuth } from '../../contexts/AuthContext'
import { getRank } from '../../types'

export function Navbar() {
  const { user, profile, signOut } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)

  const links = [
    { to: '/',            label: 'Главная',   icon: '🏠' },
    { to: '/play',        label: 'Играть',    icon: '⚔️'  },
    { to: '/leaderboard', label: 'Рейтинг',   icon: '🏆' },
    { to: '/shop',        label: 'Магазин',   icon: '🛒' },
  ]

  const rank = profile ? getRank(profile.rating) : null

  return (
    <nav className="sticky top-0 z-40 bg-paradox-surface/90 backdrop-blur-md border-b border-paradox-border">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-4">

        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 shrink-0">
          <span className="text-xl">⚡</span>
          <span className="font-game font-bold text-white text-sm hidden sm:block">
            Арх. <span className="text-paradox-primary">Парадоксов</span>
          </span>
        </Link>

        {/* Desktop nav links */}
        <div className="hidden md:flex items-center gap-1">
          {links.map(l => (
            <Link
              key={l.to}
              to={l.to}
              className={clsx(
                'px-3 py-1.5 rounded-lg text-sm font-game font-medium transition-all',
                location.pathname === l.to
                  ? 'bg-paradox-primary/20 text-paradox-primary'
                  : 'text-gray-400 hover:text-white hover:bg-white/5',
              )}
            >
              <span className="mr-1">{l.icon}</span>
              {l.label}
            </Link>
          ))}
        </div>

        {/* Right side: profile or login */}
        <div className="flex items-center gap-2">
          {user && profile ? (
            <>
              <button
                onClick={() => navigate('/profile')}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-white/5 transition-all"
              >
                {profile.avatar_url
                  ? <img src={profile.avatar_url} alt="" className="w-6 h-6 rounded-full" />
                  : <span className="w-6 h-6 rounded-full bg-paradox-primary/30 flex items-center justify-center text-xs">
                      {profile.username[0].toUpperCase()}
                    </span>
                }
                <span className="text-sm font-game text-gray-300 hidden sm:block max-w-[90px] truncate">
                  {profile.username}
                </span>
                {rank && (
                  <span className="text-xs hidden sm:block" title={rank.nameRu}>
                    {rank.emoji}
                  </span>
                )}
              </button>
              <button
                onClick={signOut}
                className="text-gray-500 hover:text-paradox-danger transition-colors text-sm px-2 py-1 rounded-lg hover:bg-paradox-danger/10"
                title="Выйти"
              >
                ↩
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="px-3 py-1.5 bg-paradox-primary/20 border border-paradox-primary/40 text-paradox-primary rounded-lg text-sm font-game font-semibold hover:bg-paradox-primary/30 transition-all"
            >
              Войти
            </Link>
          )}

          {/* Mobile menu toggle */}
          <button
            className="md:hidden text-gray-400 hover:text-white p-1"
            onClick={() => setMenuOpen(v => !v)}
          >
            {menuOpen ? '✕' : '☰'}
          </button>
        </div>
      </div>

      {/* Mobile dropdown */}
      {menuOpen && (
        <div className="md:hidden border-t border-paradox-border bg-paradox-surface px-4 py-2 flex flex-col gap-1">
          {links.map(l => (
            <Link
              key={l.to}
              to={l.to}
              onClick={() => setMenuOpen(false)}
              className={clsx(
                'px-3 py-2 rounded-lg text-sm font-game font-medium transition-all',
                location.pathname === l.to
                  ? 'bg-paradox-primary/20 text-paradox-primary'
                  : 'text-gray-400 hover:text-white',
              )}
            >
              {l.icon} {l.label}
            </Link>
          ))}
        </div>
      )}
    </nav>
  )
}
