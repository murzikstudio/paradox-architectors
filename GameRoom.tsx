import React from 'react'
import { useNavigate } from 'react-router-dom'
import { GameBoard }          from './GameBoard'
import { AbilityPanel }       from './AbilityPanel'
import { GameHUD }            from './GameHUD'
import { Button, Card }       from '../ui'
import { useAuth }            from '../../contexts/AuthContext'
import { ABILITY_DEFS }       from '../../lib/abilities'
import type { UseGameReturn } from '../../hooks/useGame'

interface GameRoomProps {
  game: UseGameReturn & { myKey: NonNullable<UseGameReturn['myKey']> }
}

export function GameRoom({ game }: GameRoomProps) {
  const {
    gameState, myKey, planningLeft,
    pendingActions, selectedAbility,
    eventLog,
    selectAbility, placeAbility,
    undoLastAction, submitActions,
    cancelMatch,
  } = game

  const { profile } = useAuth()
  const navigate     = useNavigate()

  if (!gameState) return null

  const me  = gameState[myKey]
  const opp = gameState[myKey === 'player1' ? 'player2' : 'player1']

  const spentEnergy = pendingActions.reduce(
    (acc, a) => acc + ABILITY_DEFS[a.abilityType].energyCost, 0
  )

  const myUsername = profile?.username ?? 'Вы'

  return (
    <div className="min-h-screen bg-paradox-bg bg-grid-pattern bg-grid-sm p-3 md:p-4">
      <div className="max-w-5xl mx-auto flex flex-col gap-3">

        <div className="flex items-center justify-between">
          <h1 className="font-game font-bold text-white text-sm sm:text-base">
            ⚔️ Матч{' '}
            <span className="text-gray-500 text-xs font-mono">#{gameState.matchId.slice(0, 8)}</span>
          </h1>
          {gameState.phase !== 'ended' && (
            <Button variant="ghost" size="sm" onClick={cancelMatch} className="text-gray-500 text-xs">
              ✕ Сдаться
            </Button>
          )}
        </div>

        <div className="flex flex-col lg:flex-row gap-3">
          <Card className="flex-1 p-3 min-w-0">
            <GameBoard
              grid={gameState.grid}
              myKey={myKey}
              selectedAbility={selectedAbility}
              pendingActions={pendingActions}
              onCellClick={placeAbility}
            />
          </Card>

          <div className="flex flex-col gap-3 lg:w-64 shrink-0">
            <Card className="p-3">
              <GameHUD
                state={gameState}
                myKey={myKey}
                planningLeft={planningLeft}
                myUsername={myUsername}
                oppUsername="Соперник"
              />
            </Card>

            {gameState.phase !== 'ended' && (
              <Card className="p-3">
                <h3 className="text-xs font-game font-semibold text-gray-400 mb-2 uppercase tracking-wider">
                  Способности
                </h3>
                <AbilityPanel
                  availableAbilities={gameState.availableAbilities}
                  selectedAbility={selectedAbility}
                  onSelect={selectAbility}
                  currentEnergy={me.energy}
                  spentEnergy={spentEnergy}
                  pendingCount={pendingActions.length}
                  onUndo={undoLastAction}
                  onSubmit={submitActions}
                  submitted={me.actionsSubmitted}
                  phase={gameState.phase}
                />
              </Card>
            )}

            {gameState.phase === 'ended' && (
              <Card className="p-4 text-center border-paradox-gold/30" glow>
                <div className="text-3xl mb-2">
                  {gameState.winner === me.id ? '🏆' : gameState.winner ? '😞' : '🤝'}
                </div>
                <p className="font-game font-bold text-white mb-1">
                  {gameState.winner === me.id ? 'Победа!' : gameState.winner ? 'Поражение' : 'Ничья'}
                </p>
                <p className="text-xs text-gray-400 mb-3">
                  Ход {gameState.turn} · Очки: {me.score} — {opp.score}
                </p>
                <div className="flex gap-2">
                  <Button variant="primary" size="sm" className="flex-1" onClick={() => navigate('/play')}>
                    Ещё матч
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => navigate('/')}>
                    В меню
                  </Button>
                </div>
              </Card>
            )}

            {eventLog.length > 0 && (
              <Card className="p-3">
                <h3 className="text-xs font-game font-semibold text-gray-400 mb-2 uppercase tracking-wider">
                  События
                </h3>
                <div className="flex flex-col gap-1 max-h-40 overflow-y-auto scrollbar-thin">
                  {eventLog.map((e, i) => (
                    <p key={i} className={`text-xs font-game ${i === 0 ? 'text-white' : 'text-gray-500'}`}>
                      {e}
                    </p>
                  ))}
                </div>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
