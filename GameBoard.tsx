import React from 'react'
import clsx from 'clsx'
import type { Cell, Owner, AbilityType } from '../../types'
import { ABILITY_DEFS } from '../../lib/abilities'

// ================================================================
// Single Cell
// ================================================================
interface GameCellProps {
  cell:             Cell
  myKey:            Owner
  selectedAbility:  AbilityType | null
  pendingActions:   { targetX: number; targetY: number; abilityType: AbilityType }[]
  onClick:          (x: number, y: number) => void
}

function GameCell({ cell, myKey, selectedAbility, pendingActions, onClick }: GameCellProps) {
  const pending = pendingActions.filter(a => a.targetX === cell.x && a.targetY === cell.y)

  // Background by cell type
  const baseBg: Record<string, string> = {
    empty:         'bg-paradox-surface',
    energy_node:   'bg-amber-950/60',
    control_point: 'bg-cyan-950/60',
    base:          cell.owner === 'player1'
                     ? 'bg-violet-950/80'
                     : 'bg-rose-950/80',
  }

  const borderColor: Record<string, string> = {
    empty:         'border-paradox-border/40',
    energy_node:   'border-amber-600/50',
    control_point: 'border-cyan-500/60',
    base:          cell.owner === 'player1'
                     ? 'border-paradox-p1/70'
                     : 'border-paradox-p2/70',
  }

  const ownerGlow = cell.owner === 'player1'
    ? 'shadow-inner shadow-paradox-p1/20'
    : cell.owner === 'player2'
      ? 'shadow-inner shadow-paradox-p2/20'
      : ''

  const isClickable = !!selectedAbility && cell.type !== 'base'
  const flash = cell.flashEffect

  return (
    <button
      onClick={() => onClick(cell.x, cell.y)}
      disabled={!isClickable}
      title={`(${cell.x},${cell.y}) ${cell.type}${cell.owner ? ` — ${cell.owner}` : ''}`}
      className={clsx(
        'relative w-full aspect-square rounded border transition-all duration-150 select-none',
        'flex flex-col items-center justify-center gap-0.5 overflow-hidden',
        baseBg[cell.type],
        borderColor[cell.type],
        ownerGlow,
        isClickable && 'hover:brightness-150 hover:border-white/40 cursor-pointer',
        !isClickable && 'cursor-default',
        flash === 'explosion' && 'animate-explode bg-orange-500/60',
        flash === 'capture'   && 'bg-green-500/30',
        flash === 'shield'    && 'bg-teal-500/30',
        flash === 'slow'      && 'bg-blue-500/20',
        flash === 'fast'      && 'bg-green-500/20',
      )}
    >
      {/* Cell type icon */}
      {cell.type === 'energy_node'   && <span className="text-amber-400 text-xs opacity-70">⚡</span>}
      {cell.type === 'control_point' && (
        <span className={clsx(
          'text-xs font-bold font-game',
          cell.owner === 'player1' ? 'text-paradox-p1' :
          cell.owner === 'player2' ? 'text-paradox-p2' :
          'text-cyan-400 opacity-70',
        )}>
          {cell.owner ? '◆' : '◇'}
        </span>
      )}
      {cell.type === 'base' && (
        <span className={clsx(
          'text-base',
          cell.owner === 'player1' ? 'text-paradox-p1' : 'text-paradox-p2',
        )}>
          {cell.owner === 'player1' ? '🏰' : '🏯'}
        </span>
      )}

      {/* Existing objects */}
      <div className="flex flex-wrap gap-0.5 items-center justify-center max-w-full px-0.5">
        {cell.objects.map(obj => {
          const def = ABILITY_DEFS[obj.type]
          return (
            <span
              key={obj.id}
              title={`${def.nameRu} (${obj.owner})`}
              className={clsx(
                'text-xs leading-none',
                obj.owner === myKey ? 'opacity-100' : 'opacity-60',
              )}
            >
              {def.emoji}
            </span>
          )
        })}
      </div>

      {/* Pending (planned) actions overlay */}
      {pending.length > 0 && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="absolute inset-0 bg-paradox-primary/20 border-2 border-paradox-primary/70 rounded animate-pulse" />
          {pending.map((a, i) => (
            <span key={i} className="relative z-10 text-sm drop-shadow">
              {ABILITY_DEFS[a.abilityType].emoji}
            </span>
          ))}
        </div>
      )}

      {/* Selected ability hover target highlight */}
      {isClickable && (
        <div className="absolute inset-0 border-2 border-dashed border-white/20 rounded pointer-events-none" />
      )}
    </button>
  )
}

// ================================================================
// GameBoard
// ================================================================
interface GameBoardProps {
  grid:            Cell[][]
  myKey:           Owner
  selectedAbility: AbilityType | null
  pendingActions:  { targetX: number; targetY: number; abilityType: AbilityType }[]
  onCellClick:     (x: number, y: number) => void
}

export function GameBoard({ grid, myKey, selectedAbility, pendingActions, onCellClick }: GameBoardProps) {
  if (!grid?.length) return null

  return (
    <div className="select-none">
      {/* Column labels */}
      <div className="grid gap-1 mb-1" style={{ gridTemplateColumns: `16px repeat(7, 1fr)` }}>
        <div />
        {[0,1,2,3,4,5,6].map(x => (
          <div key={x} className="text-center text-xs text-gray-600 font-mono">{x}</div>
        ))}
      </div>

      {grid.map((row, y) => (
        <div key={y} className="grid gap-1 mb-1" style={{ gridTemplateColumns: `16px repeat(7, 1fr)` }}>
          {/* Row label */}
          <div className="text-xs text-gray-600 font-mono flex items-center justify-center">{y}</div>
          {row.map(cell => (
            <GameCell
              key={`${cell.x}-${cell.y}`}
              cell={cell}
              myKey={myKey}
              selectedAbility={selectedAbility}
              pendingActions={pendingActions}
              onClick={onCellClick}
            />
          ))}
        </div>
      ))}

      {/* Legend */}
      <div className="flex gap-3 mt-2 flex-wrap">
        {[
          { icon: '◇', color: 'text-cyan-400',   label: 'Точка контроля' },
          { icon: '⚡', color: 'text-amber-400',  label: 'Узел энергии'  },
          { icon: '🏰', color: 'text-violet-400', label: 'Ваша база'     },
          { icon: '🏯', color: 'text-rose-400',   label: 'База врага'    },
        ].map(item => (
          <span key={item.label} className="flex items-center gap-1 text-xs text-gray-500">
            <span className={item.color}>{item.icon}</span>
            {item.label}
          </span>
        ))}
      </div>
    </div>
  )
}
