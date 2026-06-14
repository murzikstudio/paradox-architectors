import React from 'react'
import clsx from 'clsx'
import type { GameState } from '../../types'
import { CORE_HP, MAX_TURNS } from '../../lib/gameEngine'

interface GameHUDProps {
  state:        GameState
  myKey:        'player1' | 'player2'
  planningLeft: number
  myUsername:   string
  oppUsername:  string
}

export function GameHUD({ state, myKey, planningLeft, myUsername, oppUsername }: GameHUDProps) {
  const oppKey  = myKey === 'player1' ? 'player2' : 'player1'
  const me      = state[myKey]
  const opp     = state[oppKey]
  const isPlanning   = state.phase === 'planning'
  const isExecution  = state.phase === 'execution'

  const meHpPct  = (me.coreHP  / CORE_HP) * 100
  const oppHpPct = (opp.coreHP / CORE_HP) * 100
  const turnPct  = (state.turn / state.maxTurns) * 100

  return (
    <div className="flex flex-col gap-2">
      {/* Phase indicator */}
      <div className={clsx(
        'rounded-xl border p-3 text-center transition-all',
        isPlanning   && 'border-paradox-primary/60 bg-paradox-primary/10',
        isExecution  && 'border-paradox-accent/60  bg-paradox-accent/10  animate-pulse',
        state.phase === 'ended' && 'border-paradox-gold/60 bg-paradox-gold/10',
      )}>
        {isPlanning  && (
          <>
            <div className="text-paradox-primary font-game font-bold text-sm">⏰ ПЛАНИРОВАНИЕ</div>
            <div className="text-2xl font-mono font-bold text-white mt-1">{planningLeft}с</div>
            {/* countdown bar */}
            <div className="mt-1 h-1.5 bg-paradox-border rounded-full overflow-hidden">
              <div
                className="h-full bg-paradox-primary transition-all duration-1000 ease-linear rounded-full"
                style={{ width: `${(planningLeft / 10) * 100}%` }}
              />
            </div>
          </>
        )}
        {isExecution && <div className="text-paradox-accent font-game font-bold">⚡ ИСПОЛНЕНИЕ</div>}
        {state.phase === 'waiting'  && <div className="text-gray-400 font-game text-sm">⌛ Ожидание...</div>}
        {state.phase === 'ended'    && (
          <div className="font-game font-bold text-paradox-gold">
            🏁 {state.winner === me.id ? '🏆 Победа!' : state.winner ? '😞 Поражение' : '🤝 Ничья'}
            {state.winReason && <div className="text-xs text-gray-400 mt-0.5">{state.winReason}</div>}
          </div>
        )}
      </div>

      {/* Turn counter */}
      <div className="flex items-center gap-2 text-xs text-gray-400 font-game">
        <span>Ход {state.turn}/{state.maxTurns}</span>
        <div className="flex-1 h-1 bg-paradox-border rounded-full overflow-hidden">
          <div
            className="h-full bg-paradox-glow/50 rounded-full transition-all duration-500"
            style={{ width: `${turnPct}%` }}
          />
        </div>
      </div>

      {/* Player vs Player stats */}
      <div className="grid grid-cols-2 gap-2">
        {/* Me */}
        <PlayerCard
          username={myUsername}
          coreHP={me.coreHP}
          hpPct={meHpPct}
          score={me.score}
          isMe
          color="violet"
        />
        {/* Opponent */}
        <PlayerCard
          username={oppUsername}
          coreHP={opp.coreHP}
          hpPct={oppHpPct}
          score={opp.score}
          isMe={false}
          color="rose"
        />
      </div>

      {/* Control points */}
      <ControlPointsBar grid={state.grid} />
    </div>
  )
}

// ── Sub-components ────────────────────────────────────────────────

function PlayerCard({
  username, coreHP, hpPct, score, isMe, color,
}: {
  username: string; coreHP: number; hpPct: number; score: number; isMe: boolean; color: 'violet' | 'rose'
}) {
  const barColor = color === 'violet' ? 'bg-violet-500' : 'bg-rose-500'
  const borderColor = color === 'violet' ? 'border-violet-600/40' : 'border-rose-600/40'

  return (
    <div className={clsx('bg-paradox-surface/60 border rounded-xl p-2.5 flex flex-col gap-1.5', borderColor)}>
      <div className="flex items-center gap-1.5">
        <span className="text-sm">{isMe ? '🏰' : '🏯'}</span>
        <span className="text-xs font-game font-semibold text-white truncate flex-1">{username}</span>
        {isMe && <span className="text-xs text-gray-500 shrink-0">Вы</span>}
      </div>

      {/* HP bar */}
      <div className="flex items-center gap-1.5">
        <span className="text-xs text-red-400 font-mono w-8 shrink-0">{coreHP}</span>
        <div className="flex-1 h-2 bg-paradox-border rounded-full overflow-hidden">
          <div
            className={clsx('h-full rounded-full transition-all duration-500', barColor)}
            style={{ width: `${hpPct}%` }}
          />
        </div>
      </div>

      {/* Score */}
      <div className="text-xs text-gray-400 font-game">
        Очки: <span className="text-white font-semibold">{score}</span>
      </div>
    </div>
  )
}

function ControlPointsBar({ grid }: { grid: import('../../types').Cell[][] }) {
  const cps = grid.flatMap(row => row.filter(c => c.type === 'control_point'))
  const p1  = cps.filter(c => c.owner === 'player1').length
  const p2  = cps.filter(c => c.owner === 'player2').length
  const neu = cps.filter(c => !c.owner).length

  return (
    <div className="flex items-center gap-2 text-xs font-game">
      <span className="text-violet-400 font-bold">{p1}</span>
      <div className="flex-1 flex gap-0.5 h-2">
        {cps.map((cp, i) => (
          <div
            key={i}
            className={clsx(
              'flex-1 rounded-full transition-colors duration-500',
              cp.owner === 'player1' ? 'bg-violet-500' :
              cp.owner === 'player2' ? 'bg-rose-500' :
              'bg-paradox-border',
            )}
          />
        ))}
      </div>
      <span className="text-rose-400 font-bold">{p2}</span>
      {neu > 0 && <span className="text-gray-500">({neu} нейтр.)</span>}
    </div>
  )
}
