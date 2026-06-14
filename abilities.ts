import type { AbilityDefinition, AbilityType } from '../types'

// ================================================================
// Ability Definitions
// ================================================================
export const ABILITY_DEFS: Record<AbilityType, AbilityDefinition> = {
  chrono_bomb: {
    type:        'chrono_bomb',
    nameRu:      'Хронобомба',
    description: 'Взрывает область 3×3 через 1 ход. Наносит урон ядру и захватывает точки.',
    energyCost:  2,
    emoji:       '💣',
    colorClass:  'border-orange-500 shadow-orange-500/30',
    bgClass:     'bg-orange-500/40',
    areaSize:    3,
  },
  time_mine: {
    type:        'time_mine',
    nameRu:      'Временна́я мина',
    description: 'Активируется при появлении вражеской способности рядом. Наносит 15 урона.',
    energyCost:  1,
    emoji:       '⚡',
    colorClass:  'border-yellow-400 shadow-yellow-400/30',
    bgClass:     'bg-yellow-400/40',
    areaSize:    1,
  },
  quantum_clone: {
    type:        'quantum_clone',
    nameRu:      'Квантовый двойник',
    description: 'Копирует последнее размещённое действие на симметричную клетку.',
    energyCost:  3,
    emoji:       '🔮',
    colorClass:  'border-purple-400 shadow-purple-400/30',
    bgClass:     'bg-purple-400/40',
    areaSize:    1,
  },
  gravity_rift: {
    type:        'gravity_rift',
    nameRu:      'Гравитационный разлом',
    description: 'Притягивает все объекты в области 3×3 к центральной клетке.',
    energyCost:  2,
    emoji:       '🌀',
    colorClass:  'border-cyan-400 shadow-cyan-400/30',
    bgClass:     'bg-cyan-400/40',
    areaSize:    3,
  },
  time_storm: {
    type:        'time_storm',
    nameRu:      'Временной шторм',
    description: 'Задерживает все вражеские действия в области 3×3 на 1 ход.',
    energyCost:  3,
    emoji:       '🌪️',
    colorClass:  'border-blue-400 shadow-blue-400/30',
    bgClass:     'bg-blue-400/40',
    areaSize:    3,
  },
  acceleration: {
    type:        'acceleration',
    nameRu:      'Ускорение',
    description: 'Ускоряет все ваши объекты в области 3×3: они действуют дважды за ход.',
    energyCost:  2,
    emoji:       '⚡',
    colorClass:  'border-green-400 shadow-green-400/30',
    bgClass:     'bg-green-400/40',
    areaSize:    3,
  },
  teleport: {
    type:        'teleport',
    nameRu:      'Телепорт',
    description: 'Мгновенно перемещает выбранный объект на другую клетку.',
    energyCost:  1,
    emoji:       '🌌',
    colorClass:  'border-indigo-400 shadow-indigo-400/30',
    bgClass:     'bg-indigo-400/40',
    areaSize:    1,
  },
  shield_wall: {
    type:        'shield_wall',
    nameRu:      'Щит времени',
    description: 'Защищает клетку от любого урона в течение 1 хода.',
    energyCost:  2,
    emoji:       '🛡️',
    colorClass:  'border-teal-400 shadow-teal-400/30',
    bgClass:     'bg-teal-400/40',
    areaSize:    1,
  },
}

/** Full pool: all ability types */
export const ABILITY_POOL: AbilityType[] = Object.keys(ABILITY_DEFS) as AbilityType[]

/**
 * Pick N random abilities from the pool (no duplicates).
 * Uses a seeded selection based on matchId for reproducibility.
 */
export function selectMatchAbilities(matchId: string, count = 6): AbilityType[] {
  // Simple deterministic shuffle based on matchId characters
  const seed = matchId.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)
  const pool = [...ABILITY_POOL]
  for (let i = pool.length - 1; i > 0; i--) {
    const j = (seed * (i + 1) * 2654435761) % (i + 1)
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  return pool.slice(0, Math.min(count, pool.length))
}
