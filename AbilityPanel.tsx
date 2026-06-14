import React from 'react'
import clsx from 'clsx'
import type { AbilityType } from '../../types'
import { ABILITY_DEFS } from '../../lib/abilities'
import { Button } from '../ui'

interface AbilityPanelProps {
  availableAbilities: AbilityType[]
  selectedAbility:    AbilityType | null
  onSelect:           (type: AbilityType | null) => void
  currentEnergy:      number
  spentEnergy:        number
  pendingCount:       number
  onUndo:             () => void
  onSubmit:           () => void
  submitted:          boolean
  phase:              string
}

export function AbilityPanel({
  availableAbilities,
  selectedAbility,
  onSelect,
  currentEnergy,
  spentEnergy,
  pendingCount,
  onUndo,
  onSubmit,
  submitted,
  phase,
}: AbilityPanelProps) {
  const availableEnergy = currentEnergy - spentEnergy
  const isPlanningPhase = phase === 'planning'

  return (
    <div className="flex flex-col gap-3">
      {/* Energy bar */}
      <div className="flex items-center gap-2">
        <span className="text-amber-400 text-sm">⚡</span>
        <div className="flex-1 flex gap-1">
          {Array.from({ length: Math.max(currentEnergy, 1) }).map((_, i) => (
            <div
              key={i}
              className={clsx(
                'flex-1 h-3 rounded-sm transition-all',
                i < availableEnergy
                  ? 'bg-amber-400 shadow-sm shadow-amber-400/50'
                  : i < currentEnergy
                    ? 'bg-amber-900/60'
                    : 'bg-paradox-border/30',
              )}
            />
          ))}
        </div>
        <span className="text-amber-400 font-mono text-xs font-bold w-12 text-right">
          {availableEnergy}/{currentEnergy}
        </span>
      </div>

      {/* Ability grid */}
      <div className="grid grid-cols-3 gap-2">
        {availableAbilities.map(type => {
          const def      = ABILITY_DEFS[type]
          const selected = selectedAbility === type
          const canAfford = def.energyCost <= availableEnergy

          return (
            <button
              key={type}
              disabled={!isPlanningPhase || submitted || (!canAfford && !selected)}
              onClick={() => onSelect(selected ? null : type)}
              className={clsx(
                'flex flex-col items-center gap-1 p-2 rounded-xl border text-center transition-all',
                'disabled:opacity-40 disabled:cursor-not-allowed',
                selected
                  ? 'border-paradox-primary bg-paradox-primary/20 shadow-lg shadow-paradox-primary/30 scale-105'
                  : canAfford
                    ? `border-paradox-border hover:${def.colorClass} hover:border-opacity-100 bg-paradox-card/60 cursor-pointer`
                    : 'border-paradox-border/30 bg-paradox-surface/40 cursor-not-allowed',
                def.colorClass,
              )}
              title={def.description}
            >
              <span className="text-xl leading-none">{def.emoji}</span>
              <span className="text-xs font-game font-semibold text-white leading-tight line-clamp-2">
                {def.nameRu}
              </span>
              <span className={clsx(
                'text-xs font-mono font-bold',
                canAfford ? 'text-amber-400' : 'text-red-400',
              )}>
                ⚡{def.energyCost}
              </span>
            </button>
          )
        })}
      </div>

      {/* Selected ability info */}
      {selectedAbility && (
        <div className="bg-paradox-surface/60 border border-paradox-border/50 rounded-xl p-3 text-xs text-gray-400 font-game">
          <span className="text-white font-semibold">{ABILITY_DEFS[selectedAbility].nameRu}</span>
          {' — '}
          {ABILITY_DEFS[selectedAbility].description}
        </div>
      )}

      {/* Action buttons */}
      <div className="flex gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={onUndo}
          disabled={!isPlanningPhase || pendingCount === 0 || submitted}
          className="flex-1"
        >
          ↩ Отменить
        </Button>
        <Button
          variant={submitted ? 'secondary' : 'glow'}
          size="sm"
          onClick={onSubmit}
          disabled={!isPlanningPhase || submitted}
          className="flex-2 flex-1"
        >
          {submitted ? '✓ Готово' : '⚔️ Выполнить'}
        </Button>
      </div>

      {pendingCount > 0 && !submitted && (
        <p className="text-xs text-center text-gray-500 font-game">
          {pendingCount} {pendingCount === 1 ? 'действие' : 'действий'} запланировано
        </p>
      )}
    </div>
  )
}
