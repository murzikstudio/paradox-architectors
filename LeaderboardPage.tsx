import React, { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth }  from '../contexts/AuthContext'
import { Card, LoadingSpinner } from '../components/ui'
import { getRank } from '../types'

interface LeaderRow {
  player_id:  string
  rating:     number
  rank:       number
  username:   string
  avatar_url: string | null
  wins:       number
  losses:     number
  level:      number
}

export function LeaderboardPage() {
  const { user } = useAuth()
  const [rows,    setRows]    = useState<LeaderRow[]>([])
  const [loading, setLoading] = useState(true)
  const [season]              = useState(1)

  useEffect(() => { load() }, []) // eslint-disable-line

  const load = async () => {
    setLoading(true)
    // Join leaderboard with profiles
    const { data, error } = await supabase
      .from('profiles')
      .select('id, username, avatar_url, rating, wins, losses, level')
      .order('rating', { ascending: false })
      .limit(50)

    if (!error && data) {
      setRows(
        data.map((p, i) => ({
          player_id:  p.id,
          rating:     p.rating,
          rank:       i + 1,
          username:   p.username,
          avatar_url: p.avatar_url,
          wins:       p.wins,
          losses:     p.losses,
          level:      p.level,
        }))
      )
    }
    setLoading(false)
  }

  const myRow = rows.find(r => r.player_id === user?.id)

  return (
    <div className="min-h-screen bg-paradox-bg bg-grid-pattern bg-grid-sm p-4">
      <div className="max-w-2xl mx-auto flex flex-col gap-4 animate-fade-in">

        {/* Header */}
        <div className="text-center py-4">
          <h1 className="text-2xl font-game font-bold text-white">🏆 Таблица лидеров</h1>
          <p className="text-gray-400 text-sm font-game mt-1">Сезон {season} · Топ-50 игроков</p>
        </div>

        {/* My rank callout */}
        {myRow && (
          <Card className="p-4 border-paradox-primary/40 bg-paradox-primary/10">
            <div className="flex items-center gap-3">
              <span className="text-2xl font-mono font-bold text-paradox-primary w-10 text-center">
                #{myRow.rank}
              </span>
              <span className="text-sm font-game text-white">Ваше место в рейтинге</span>
              <span className="ml-auto text-sm font-mono text-paradox-accent font-bold">
                {myRow.rating} MMR
              </span>
            </div>
          </Card>
        )}

        {/* Top 3 podium */}
        {!loading && rows.length >= 3 && (
          <div className="grid grid-cols-3 gap-2">
            {[rows[1], rows[0], rows[2]].map((row, i) => {
              if (!row) return <div key={i} />
              const pos    = i === 0 ? 2 : i === 1 ? 1 : 3
              const height = pos === 1 ? 'h-24' : pos === 2 ? 'h-20' : 'h-16'
              const color  = pos === 1 ? 'text-paradox-gold border-paradox-gold/40' :
                             pos === 2 ? 'text-gray-300 border-gray-500/40' :
                             'text-amber-700 border-amber-800/40'
              return (
                <Card key={row.player_id} className={`flex flex-col items-center justify-end pb-3 pt-2 border ${color}`}>
                  <span className="text-xl mb-1">{pos === 1 ? '👑' : pos === 2 ? '🥈' : '🥉'}</span>
                  {row.avatar_url
                    ? <img src={row.avatar_url} alt="" className="w-8 h-8 rounded-full mb-1" />
                    : <div className="w-8 h-8 rounded-full bg-paradox-border flex items-center justify-center text-xs font-bold text-white mb-1">{row.username[0]}</div>
                  }
                  <p className="text-xs font-game font-semibold text-white truncate max-w-full px-1 text-center">
                    {row.username.length > 10 ? row.username.slice(0, 10) + '…' : row.username}
                  </p>
                  <p className="text-xs font-mono text-gray-400">{row.rating}</p>
                </Card>
              )
            })}
          </div>
        )}

        {/* Full table */}
        <Card className="overflow-hidden">
          {/* Table header */}
          <div className="grid grid-cols-[40px_1fr_80px_60px] gap-2 px-4 py-2 border-b border-paradox-border text-xs font-game text-gray-500 uppercase tracking-wider">
            <span>#</span>
            <span>Игрок</span>
            <span className="text-right">MMR</span>
            <span className="text-right">W/L</span>
          </div>

          {loading ? (
            <div className="flex justify-center py-10">
              <LoadingSpinner label="Загрузка..." />
            </div>
          ) : rows.length === 0 ? (
            <p className="text-center text-gray-500 font-game py-10 text-sm">
              Пока никого нет. Станьте первым!
            </p>
          ) : (
            <div className="divide-y divide-paradox-border/50">
              {rows.map(row => {
                const rank = getRank(row.rating)
                const isMe = row.player_id === user?.id

                return (
                  <div
                    key={row.player_id}
                    className={`grid grid-cols-[40px_1fr_80px_60px] gap-2 items-center px-4 py-2.5 transition-colors ${
                      isMe ? 'bg-paradox-primary/10' : 'hover:bg-white/2'
                    }`}
                  >
                    {/* Rank number */}
                    <span className={`text-sm font-mono font-bold text-center ${
                      row.rank === 1 ? 'text-paradox-gold' :
                      row.rank === 2 ? 'text-gray-300' :
                      row.rank === 3 ? 'text-amber-700' :
                      'text-gray-500'
                    }`}>
                      {row.rank <= 3 ? ['👑','🥈','🥉'][row.rank - 1] : row.rank}
                    </span>

                    {/* Player */}
                    <div className="flex items-center gap-2 min-w-0">
                      {row.avatar_url
                        ? <img src={row.avatar_url} alt="" className="w-6 h-6 rounded-full shrink-0" />
                        : <div className="w-6 h-6 rounded-full bg-paradox-border flex items-center justify-center text-xs font-bold text-white shrink-0">
                            {row.username[0]}
                          </div>
                      }
                      <div className="min-w-0">
                        <p className={`text-sm font-game font-medium truncate ${isMe ? 'text-paradox-primary' : 'text-white'}`}>
                          {row.username}
                          {isMe && <span className="text-xs text-paradox-primary ml-1">← вы</span>}
                        </p>
                        <p className="text-xs" style={{ color: rank.color }}>
                          {rank.emoji} {rank.nameRu} · Ур.{row.level}
                        </p>
                      </div>
                    </div>

                    {/* MMR */}
                    <p className="text-sm font-mono font-bold text-right" style={{ color: rank.color }}>
                      {row.rating}
                    </p>

                    {/* W/L */}
                    <p className="text-xs font-mono text-right text-gray-400">
                      <span className="text-paradox-success">{row.wins}</span>
                      <span className="text-gray-600">/</span>
                      <span className="text-paradox-danger">{row.losses}</span>
                    </p>
                  </div>
                )
              })}
            </div>
          )}
        </Card>

        <p className="text-xs text-gray-600 text-center font-game">
          Обновляется после каждого матча. Сезон заканчивается через ~2 месяца.
        </p>
      </div>
    </div>
  )
}
