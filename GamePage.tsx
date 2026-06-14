import React, { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth }    from '../contexts/AuthContext'
import { useGame }    from '../hooks/useGame'
import { GameRoom }   from '../components/game/GameRoom'
import { Button, Card, LoadingSpinner } from '../components/ui'

export function GamePage() {
  const { user, profile } = useAuth()
  const navigate = useNavigate()
  const game     = useGame()

  const { hookPhase, gameState, myKey, findMatch, cancelMatch } = game

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!user) navigate('/login')
  }, [user, navigate])

  if (!user || !profile) return null

  // ── Active game ───────────────────────────────────────────────
  if (hookPhase === 'playing' && gameState && myKey) {
    return <GameRoom game={{ ...game, myKey }} />
  }

  // ── Lobby / matchmaking UI ────────────────────────────────────
  return (
    <div className="min-h-screen bg-paradox-bg bg-grid-pattern bg-grid-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md flex flex-col gap-4 animate-fade-in">

        {/* Header */}
        <div className="text-center">
          <h1 className="text-2xl font-game font-bold text-white">⚔️ Найти матч</h1>
          <p className="text-gray-400 text-sm font-game mt-1">1v1 · 5–6 минут · MMR</p>
        </div>

        {/* Player card */}
        <Card className="p-4 flex items-center gap-3">
          {profile.avatar_url
            ? <img src={profile.avatar_url} alt="" className="w-10 h-10 rounded-full" />
            : (
              <div className="w-10 h-10 rounded-full bg-paradox-primary/20 flex items-center justify-center font-game font-bold text-paradox-primary">
                {profile.username[0]}
              </div>
            )
          }
          <div className="flex-1">
            <p className="font-game font-semibold text-white">{profile.username}</p>
            <p className="text-xs text-gray-400 font-mono">{profile.rating} MMR</p>
          </div>
          <span className="text-xl">{['🥉','🥈','🥇','💎','💠','👑','⚡'][
            Math.min(6, Math.floor(Math.max(0, profile.rating - 900) / 200))
          ]}</span>
        </Card>

        {/* Match states */}
        {hookPhase === 'idle' && (
          <>
            <Button
              variant="glow"
              size="lg"
              className="w-full"
              onClick={findMatch}
              icon="🔍"
            >
              Найти соперника
            </Button>

            {/* Game info */}
            <Card className="p-4">
              <h3 className="font-game font-semibold text-white mb-3 text-sm">Правила матча</h3>
              <div className="flex flex-col gap-2">
                {[
                  { icon: '⏰', text: 'Фаза планирования: 10 секунд' },
                  { icon: '💥', text: 'Исполнение: одновременно' },
                  { icon: '🗺️', text: 'Карта: 7×7, 3 точки захвата' },
                  { icon: '❤️', text: 'HP ядра: 100. Уничтожь или набери очки' },
                  { icon: '📊', text: 'Максимум 20 ходов (~6 минут)' },
                ].map(item => (
                  <div key={item.text} className="flex items-start gap-2 text-xs font-game text-gray-400">
                    <span className="shrink-0">{item.icon}</span>
                    <span>{item.text}</span>
                  </div>
                ))}
              </div>
            </Card>
          </>
        )}

        {hookPhase === 'matchmaking' && (
          <Card className="p-8 flex flex-col items-center gap-4" glow>
            <LoadingSpinner size="lg" />
            <div className="text-center">
              <p className="font-game font-semibold text-white text-lg">Поиск соперника...</p>
              <p className="text-gray-400 text-sm font-game mt-1">
                Ищем игрока с похожим рейтингом
              </p>
            </div>
            {/* Animated dots */}
            <div className="flex gap-1">
              {[0, 1, 2].map(i => (
                <div
                  key={i}
                  className="w-2 h-2 bg-paradox-primary rounded-full animate-bounce"
                  style={{ animationDelay: `${i * 0.2}s` }}
                />
              ))}
            </div>
            <Button variant="secondary" size="sm" onClick={cancelMatch}>
              Отмена
            </Button>
          </Card>
        )}

        {hookPhase === 'ended' && (
          <Card className="p-6 text-center">
            <p className="font-game font-semibold text-white mb-3">Матч завершён</p>
            <Button variant="glow" size="md" onClick={findMatch} icon="🔍">
              Новый матч
            </Button>
          </Card>
        )}
      </div>
    </div>
  )
}
