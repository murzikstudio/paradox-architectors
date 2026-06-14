import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { Button, Card } from '../components/ui'
import { getRank, xpForNextLevel } from '../types'

export function HomePage() {
  const { user, profile } = useAuth()
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-paradox-bg bg-grid-pattern bg-grid-sm">
      {/* Hero section */}
      <section className="relative overflow-hidden py-16 px-4">
        {/* Background glow */}
        <div className="absolute inset-0 bg-hex-pattern pointer-events-none" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-paradox-primary/8 blur-3xl rounded-full pointer-events-none" />

        <div className="relative max-w-4xl mx-auto text-center">
          <div className="text-5xl sm:text-7xl mb-4 animate-float">⚡</div>
          <h1 className="text-3xl sm:text-5xl font-game font-extrabold text-white mb-3 tracking-wide">
            Архитекторы{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-paradox-primary to-paradox-accent">
              Парадоксов
            </span>
          </h1>
          <p className="text-gray-400 text-lg font-game mb-8 max-w-xl mx-auto">
            Управляй временем. Предугадывай противника. Захватывай ядро.
          </p>

          {user ? (
            <Button variant="glow" size="lg" onClick={() => navigate('/play')} icon="⚔️">
              Найти матч
            </Button>
          ) : (
            <Button variant="glow" size="lg" onClick={() => navigate('/login')} icon="🚀">
              Начать играть
            </Button>
          )}
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-4 pb-16 flex flex-col gap-8">

        {/* Profile quick card */}
        {user && profile && (
          <Card className="p-5 flex items-center gap-4" onClick={() => navigate('/profile')}>
            {profile.avatar_url
              ? <img src={profile.avatar_url} alt="" className="w-14 h-14 rounded-full border-2 border-paradox-primary/50" />
              : (
                <div className="w-14 h-14 rounded-full bg-paradox-primary/20 border-2 border-paradox-primary/50 flex items-center justify-center text-2xl font-game font-bold text-paradox-primary">
                  {profile.username[0].toUpperCase()}
                </div>
              )
            }
            <div className="flex-1 min-w-0">
              <p className="font-game font-bold text-white text-lg truncate">{profile.username}</p>
              <div className="flex items-center gap-3 mt-0.5 flex-wrap">
                {(() => {
                  const rank = getRank(profile.rating)
                  return (
                    <span className="text-sm font-game" style={{ color: rank.color }}>
                      {rank.emoji} {rank.nameRu}
                    </span>
                  )
                })()}
                <span className="text-xs text-gray-500 font-mono">{profile.rating} MMR</span>
                <span className="text-xs text-gray-500 font-game">Ур. {profile.level}</span>
              </div>
              {/* XP bar */}
              <div className="mt-2 h-1.5 bg-paradox-border rounded-full overflow-hidden w-full max-w-xs">
                <div
                  className="h-full bg-paradox-primary rounded-full transition-all"
                  style={{ width: `${Math.min(100, (profile.experience / xpForNextLevel(profile.level)) * 100)}%` }}
                />
              </div>
            </div>
            <div className="text-right shrink-0">
              <p className="text-paradox-success font-bold font-mono text-xl">{profile.wins}</p>
              <p className="text-xs text-gray-500 font-game">побед</p>
            </div>
          </Card>
        )}

        {/* Game mechanics highlight */}
        <section>
          <h2 className="text-xl font-game font-bold text-white mb-4">Как играть</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              {
                step: '1',
                icon: '⏰',
                title: 'Фаза планирования',
                desc: 'За 10 секунд тайно расставь способности на карте 7×7. Противник не видит твои действия.',
                color: 'border-paradox-primary/40',
              },
              {
                step: '2',
                icon: '💥',
                title: 'Фаза исполнения',
                desc: 'Все действия обоих игроков происходят одновременно. Взрывы, захваты, телепорты — всё сразу!',
                color: 'border-paradox-accent/40',
              },
              {
                step: '3',
                icon: '🏆',
                title: 'Победа',
                desc: 'Уничтожь ядро противника или набери больше очков, захватывая контрольные точки.',
                color: 'border-paradox-success/40',
              },
            ].map(item => (
              <Card key={item.step} className={`p-4 border ${item.color}`}>
                <div className="flex items-center gap-2 mb-3">
                  <span className="w-6 h-6 rounded-full bg-paradox-border text-xs font-game font-bold text-gray-400 flex items-center justify-center">
                    {item.step}
                  </span>
                  <span className="text-2xl">{item.icon}</span>
                </div>
                <h3 className="font-game font-bold text-white mb-1 text-sm">{item.title}</h3>
                <p className="text-gray-400 text-xs font-game leading-relaxed">{item.desc}</p>
              </Card>
            ))}
          </div>
        </section>

        {/* Abilities preview */}
        <section>
          <h2 className="text-xl font-game font-bold text-white mb-4">Способности</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { emoji: '💣', name: 'Хронобомба',     desc: '⚡2 — Взрыв 3×3 через ход' },
              { emoji: '⚡', name: 'Временная мина', desc: '⚡1 — Триггер на врага' },
              { emoji: '🔮', name: 'Квантовый двойник',desc: '⚡3 — Зеркалирует действие' },
              { emoji: '🌀', name: 'Гравит. разлом',  desc: '⚡2 — Притягивает объекты' },
              { emoji: '🌪️', name: 'Временной шторм', desc: '⚡3 — Задержка врагов' },
              { emoji: '⚡', name: 'Ускорение',       desc: '⚡2 — Двойное действие' },
              { emoji: '🌌', name: 'Телепорт',        desc: '⚡1 — Перемещает объект' },
              { emoji: '🛡️', name: 'Щит времени',    desc: '⚡2 — Защита клетки' },
            ].map(a => (
              <Card key={a.name} className="p-3 hover:border-paradox-primary/40 transition-colors">
                <span className="text-2xl">{a.emoji}</span>
                <p className="text-xs font-game font-semibold text-white mt-1">{a.name}</p>
                <p className="text-xs text-gray-500 mt-0.5">{a.desc}</p>
              </Card>
            ))}
          </div>
        </section>

        {/* Quick nav */}
        <div className="flex gap-3 flex-wrap">
          <Link to="/leaderboard">
            <Button variant="secondary" size="sm" icon="🏆">Таблица лидеров</Button>
          </Link>
          <Link to="/shop">
            <Button variant="secondary" size="sm" icon="🛒">Магазин</Button>
          </Link>
          {user && (
            <Link to="/profile">
              <Button variant="secondary" size="sm" icon="👤">Профиль</Button>
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}
