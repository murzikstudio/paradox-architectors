import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import { Card, Button, ProgressBar, Badge } from '../components/ui'
import { getRank, xpForNextLevel, RANKS } from '../types'
import type { Match } from '../types'

export function ProfilePage() {
  const { user, profile, signOut, refreshProfile } = useAuth()
  const navigate = useNavigate()
  const [matches, setMatches]   = useState<Match[]>([])
  const [loading, setLoading]   = useState(true)

  useEffect(() => {
    if (!user) { navigate('/login'); return }
    loadMatches()
  }, [user]) // eslint-disable-line

  const loadMatches = async () => {
    if (!user) return
    setLoading(true)
    const { data } = await supabase
      .from('matches')
      .select('*')
      .or(`player1.eq.${user.id},player2.eq.${user.id}`)
      .eq('status', 'finished')
      .order('ended_at', { ascending: false })
      .limit(10)
    if (data) setMatches(data as Match[])
    setLoading(false)
  }

  if (!user || !profile) return null

  const rank       = getRank(profile.rating)
  const nextRank   = RANKS.find(r => r.minRating > profile.rating)
  const xpNeeded   = xpForNextLevel(profile.level)
  const winRate    = profile.wins + profile.losses > 0
    ? Math.round((profile.wins / (profile.wins + profile.losses)) * 100)
    : 0

  return (
    <div className="min-h-screen bg-paradox-bg bg-grid-pattern bg-grid-sm p-4">
      <div className="max-w-2xl mx-auto flex flex-col gap-4 animate-fade-in">

        {/* Profile header */}
        <Card className="p-6">
          <div className="flex items-start gap-4">
            {/* Avatar */}
            <div className="relative shrink-0">
              {profile.avatar_url
                ? <img src={profile.avatar_url} alt="" className="w-20 h-20 rounded-2xl border-2 border-paradox-primary/50" />
                : (
                  <div className="w-20 h-20 rounded-2xl bg-paradox-primary/20 border-2 border-paradox-primary/50 flex items-center justify-center text-3xl font-game font-bold text-paradox-primary">
                    {profile.username[0].toUpperCase()}
                  </div>
                )
              }
              <span
                className="absolute -bottom-1 -right-1 text-lg"
                title={rank.nameRu}
              >
                {rank.emoji}
              </span>
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <h1 className="text-xl font-game font-bold text-white truncate">
                {profile.username}
              </h1>
              <div className="flex items-center gap-2 mt-1 flex-wrap">
                <span className="text-sm font-game font-semibold" style={{ color: rank.color }}>
                  {rank.nameRu}
                </span>
                <span className="text-xs text-gray-500 font-mono">{profile.rating} MMR</span>
              </div>
              <p className="text-xs text-gray-500 font-game mt-1">
                Уровень {profile.level} · Зарегистрирован: {new Date(profile.created_at).toLocaleDateString('ru')}
              </p>

              {/* XP progress */}
              <div className="mt-3">
                <ProgressBar
                  value={profile.experience}
                  max={xpNeeded}
                  label={`До уровня ${profile.level + 1}`}
                  colorClass="bg-paradox-primary"
                />
              </div>
            </div>

            <Button variant="ghost" size="sm" onClick={signOut} className="shrink-0 text-gray-500">
              Выйти
            </Button>
          </div>
        </Card>

        {/* Stats grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { label: 'Рейтинг',    value: profile.rating,  icon: '📊', color: 'text-paradox-primary' },
            { label: 'Победы',     value: profile.wins,    icon: '🏆', color: 'text-paradox-success'  },
            { label: 'Поражения',  value: profile.losses,  icon: '💔', color: 'text-paradox-danger'   },
            { label: 'Винрейт',    value: `${winRate}%`,   icon: '📈', color: 'text-paradox-accent'   },
          ].map(stat => (
            <Card key={stat.label} className="p-4 text-center">
              <div className="text-2xl mb-1">{stat.icon}</div>
              <div className={`text-xl font-mono font-bold ${stat.color}`}>{stat.value}</div>
              <div className="text-xs text-gray-500 font-game">{stat.label}</div>
            </Card>
          ))}
        </div>

        {/* Rank progress */}
        <Card className="p-4">
          <h3 className="font-game font-semibold text-white mb-3 text-sm">🏅 Путь к рангу</h3>
          <div className="flex flex-col gap-2">
            {RANKS.map((r, i) => {
              const isCurrentRank = r === rank
              const isUnlocked    = profile.rating >= r.minRating
              const next          = RANKS[i + 1]
              const progress      = next && isCurrentRank
                ? ((profile.rating - r.minRating) / (next.minRating - r.minRating)) * 100
                : isUnlocked ? 100 : 0

              return (
                <div key={r.name} className={`flex items-center gap-3 p-2 rounded-lg ${isCurrentRank ? 'bg-paradox-primary/10 border border-paradox-primary/30' : ''}`}>
                  <span className="text-lg">{r.emoji}</span>
                  <div className="flex-1">
                    <div className="flex justify-between text-xs font-game mb-1">
                      <span style={{ color: isUnlocked ? r.color : '#666' }}>{r.nameRu}</span>
                      <span className="text-gray-500">{r.minRating}+</span>
                    </div>
                    <div className="h-1.5 bg-paradox-border rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${progress}%`, backgroundColor: r.color, opacity: isUnlocked ? 1 : 0.3 }}
                      />
                    </div>
                  </div>
                  {isCurrentRank && <span className="text-xs text-paradox-primary font-game shrink-0">◄ Вы</span>}
                </div>
              )
            })}
          </div>
        </Card>

        {/* Match history */}
        <Card className="p-4">
          <h3 className="font-game font-semibold text-white mb-3 text-sm">📋 История матчей</h3>
          {loading ? (
            <p className="text-gray-500 text-sm font-game text-center py-4">Загрузка...</p>
          ) : matches.length === 0 ? (
            <p className="text-gray-500 text-sm font-game text-center py-4">
              Матчей ещё нет. <button onClick={() => navigate('/play')} className="text-paradox-primary hover:underline">Сыграть!</button>
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {matches.map(match => {
                const won  = match.winner === user.id
                const draw = !match.winner
                return (
                  <div
                    key={match.id}
                    className={`flex items-center justify-between p-3 rounded-xl border text-sm ${
                      won  ? 'border-paradox-success/30 bg-paradox-success/5' :
                      draw ? 'border-paradox-border bg-paradox-surface/40' :
                             'border-paradox-danger/30 bg-paradox-danger/5'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-base">{won ? '🏆' : draw ? '🤝' : '💔'}</span>
                      <div>
                        <span className={`font-game font-semibold text-xs ${won ? 'text-paradox-success' : draw ? 'text-gray-400' : 'text-paradox-danger'}`}>
                          {won ? 'Победа' : draw ? 'Ничья' : 'Поражение'}
                        </span>
                        {match.turns && (
                          <p className="text-xs text-gray-500">{match.turns} ходов</p>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-gray-500 font-mono">
                        {match.score_p1} — {match.score_p2}
                      </p>
                      <p className="text-xs text-gray-600">
                        {match.ended_at ? new Date(match.ended_at).toLocaleDateString('ru') : ''}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </Card>

        <Button variant="glow" size="lg" className="w-full" onClick={() => navigate('/play')} icon="⚔️">
          В бой!
        </Button>
      </div>
    </div>
  )
}
