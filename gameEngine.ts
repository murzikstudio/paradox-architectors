import type {
  Cell, CellType, Owner, CellObject,
  GameState, PlayerState, PlannedAction,
  ExecutionResult, GameEvent, AbilityType,
} from '../types'
import { selectMatchAbilities } from './abilities'

// ================================================================
// Constants
// ================================================================
export const GRID_SIZE        = 7
export const MAX_TURNS        = 20
export const PLANNING_SECONDS = 10
export const ENERGY_PER_TURN  = 3
export const ENERGY_PER_NODE  = 1   // per controlled energy_node
export const CORE_HP          = 100
export const CONTROL_POINTS   = 3   // on the map
export const SCORE_PER_CP     = 5   // points per controlled CP per turn
export const BOMB_DAMAGE      = 25
export const MINE_DAMAGE      = 15
export const CORE_WIN_HP      = 0

// ================================================================
// Map Blueprint  (7×7)
// C = control_point, E = energy_node, . = empty
// B1 = player1 base, B2 = player2 base
// ================================================================
const MAP_BLUEPRINT: CellType[][] = [
  ['base',  'empty', 'empty', 'energy_node', 'empty', 'empty', 'empty'],
  ['empty', 'empty', 'empty', 'empty',       'empty', 'empty', 'empty'],
  ['empty', 'empty', 'control_point', 'empty', 'empty','empty','empty'],
  ['energy_node','empty','empty','control_point','empty','empty','energy_node'],
  ['empty', 'empty', 'empty', 'empty', 'control_point','empty','empty'],
  ['empty', 'empty', 'empty', 'empty', 'empty',       'empty', 'empty'],
  ['empty', 'empty', 'empty', 'energy_node', 'empty', 'empty', 'base'],
]

// ================================================================
// Factory helpers
// ================================================================

export function createInitialGrid(): Cell[][] {
  return MAP_BLUEPRINT.map((row, y) =>
    row.map((type, x) => ({
      x,
      y,
      type,
      owner: (type === 'base')
        ? (y === 0 ? 'player1' : 'player2') as Owner
        : null,
      objects: [],
    }))
  )
}

export function createPlayerState(id: string): PlayerState {
  return {
    id,
    energy:           ENERGY_PER_TURN,
    coreHP:           CORE_HP,
    score:            0,
    pendingActions:   [],
    actionsSubmitted: false,
  }
}

export function createGameState(
  matchId:  string,
  p1Id:     string,
  p2Id:     string,
): GameState {
  return {
    matchId,
    phase:           'planning',
    turn:            1,
    maxTurns:        MAX_TURNS,
    planningSeconds: PLANNING_SECONDS,
    grid:            createInitialGrid(),
    player1:         createPlayerState(p1Id),
    player2:         createPlayerState(p2Id),
    winner:          null,
    winReason:       null,
    availableAbilities: selectMatchAbilities(matchId, 6),
  }
}

// ================================================================
// Utilities
// ================================================================

export function cloneGrid(grid: Cell[][]): Cell[][] {
  return grid.map(row => row.map(cell => ({
    ...cell,
    objects: cell.objects.map(o => ({ ...o })),
  })))
}

export function clonePlayerState(p: PlayerState): PlayerState {
  return { ...p, pendingActions: [...p.pendingActions] }
}

/** Returns all cells in a square area centred on (cx,cy) of given radius */
function areaAround(cx: number, cy: number, radius: number, grid: Cell[][]): Cell[] {
  const cells: Cell[] = []
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      const nx = cx + dx, ny = cy + dy
      if (nx >= 0 && nx < GRID_SIZE && ny >= 0 && ny < GRID_SIZE) {
        cells.push(grid[ny][nx])
      }
    }
  }
  return cells
}

function makeId(): string {
  return Math.random().toString(36).slice(2, 10)
}

// ================================================================
// Energy computation
// ================================================================

export function computeEnergyGain(grid: Cell[][], playerId: string, playerKey: Owner): number {
  let gain = ENERGY_PER_TURN
  for (const row of grid) {
    for (const cell of row) {
      if (cell.type === 'energy_node' && cell.owner === playerKey) {
        gain += ENERGY_PER_NODE
      }
    }
  }
  return gain
}

// ================================================================
// Execution Phase  — deterministic resolution
// ================================================================

export function resolveExecution(
  state: GameState,
  p1Actions: PlannedAction[],
  p2Actions: PlannedAction[],
): ExecutionResult {
  const grid   = cloneGrid(state.grid)
  const p1     = clonePlayerState(state.player1)
  const p2     = clonePlayerState(state.player2)
  const events: GameEvent[] = []

  // Helper to get player state + key by id
  const playerKey = (id: string): 'player1' | 'player2' =>
    id === p1.id ? 'player1' : 'player2'

  const opponent = (key: 'player1' | 'player2') =>
    key === 'player1' ? p2 : p1

  // ── Step 1: Place planned objects on grid ─────────────────────
  const allActions: Array<{ action: PlannedAction; pKey: 'player1' | 'player2' }> = [
    ...p1Actions.map(a => ({ action: a, pKey: 'player1' as const })),
    ...p2Actions.map(a => ({ action: a, pKey: 'player2' as const })),
  ]

  for (const { action, pKey } of allActions) {
    const { abilityType, targetX, targetY } = action
    const cell = grid[targetY]?.[targetX]
    if (!cell) continue

    const obj: CellObject = { id: makeId(), type: abilityType, owner: pKey }

    switch (abilityType) {
      case 'chrono_bomb':
        obj.turnsLeft = 1  // explodes next turn if not resolved now
        cell.objects.push(obj)
        break

      case 'time_mine':
      case 'shield_wall':
        cell.objects.push(obj)
        break

      case 'quantum_clone': {
        // Mirror last placed object of this player onto symmetric cell
        const last = [...(pKey === 'player1' ? p1Actions : p2Actions)]
          .reverse()
          .find(a => a.abilityType !== 'quantum_clone')
        if (last) {
          const mx = GRID_SIZE - 1 - last.targetX
          const my = GRID_SIZE - 1 - last.targetY
          const mirrorCell = grid[my]?.[mx]
          if (mirrorCell) {
            mirrorCell.objects.push({
              id: makeId(), type: last.abilityType, owner: pKey,
            })
            events.push({ type: 'clone', x: mx, y: my, owner: pKey, message: 'Квантовый двойник!' })
          }
        }
        break
      }

      case 'teleport': {
        // Move first own object on any cell to target
        let moved = false
        outer:
        for (const row of grid) {
          for (const c of row) {
            const idx = c.objects.findIndex(o => o.owner === pKey && o.type !== 'teleport')
            if (idx !== -1) {
              const [obj2] = c.objects.splice(idx, 1)
              cell.objects.push(obj2)
              moved = true
              events.push({ type: 'teleport', x: targetX, y: targetY, owner: pKey, message: 'Телепорт!' })
              break outer
            }
          }
        }
        if (!moved) {
          // Nothing to teleport — place a marker anyway
          cell.objects.push(obj)
        }
        break
      }

      case 'acceleration':
      case 'gravity_rift':
      case 'time_storm':
        // Area effects applied in Step 2
        cell.objects.push(obj)
        break
    }
  }

  // ── Step 2: Resolve area effects ─────────────────────────────

  for (const row of grid) {
    for (const cell of row) {
      const areaEffects = cell.objects.filter(o =>
        o.type === 'gravity_rift' || o.type === 'time_storm' || o.type === 'acceleration'
      )

      for (const fx of areaEffects) {
        const area = areaAround(cell.x, cell.y, 1, grid)

        if (fx.type === 'gravity_rift') {
          // Pull objects toward this cell
          for (const ac of area) {
            if (ac === cell) continue
            const toMove = ac.objects.filter(o => o.id !== fx.id)
            ac.objects = ac.objects.filter(o => o.id === fx.id || !toMove.includes(o))
            cell.objects.push(...toMove)
            if (toMove.length > 0) {
              events.push({ type: 'slow', x: cell.x, y: cell.y, owner: fx.owner, message: 'Гравитационный разлом!' })
            }
          }
          cell.flashEffect = 'slow'
        }

        if (fx.type === 'time_storm') {
          // Delay enemy objects in area (mark with +1 turnsLeft)
          for (const ac of area) {
            for (const o of ac.objects) {
              if (o.owner !== fx.owner) {
                o.turnsLeft = (o.turnsLeft ?? 0) + 1
                events.push({ type: 'slow', x: ac.x, y: ac.y, message: 'Временной шторм!' })
              }
            }
          }
          cell.flashEffect = 'slow'
        }

        if (fx.type === 'acceleration') {
          // Own bombs in area act this turn (remove turnsLeft)
          for (const ac of area) {
            for (const o of ac.objects) {
              if (o.owner === fx.owner && o.turnsLeft !== undefined) {
                o.turnsLeft = 0
                events.push({ type: 'fast', x: ac.x, y: ac.y, owner: fx.owner, message: 'Ускорение!' })
              }
            }
          }
          cell.flashEffect = 'fast'
        }

        // Remove used area-effect object
        cell.objects = cell.objects.filter(o => o.id !== fx.id)
      }
    }
  }

  // ── Step 3: Resolve chrono bombs (turnsLeft === 0) ────────────

  for (const row of grid) {
    for (const cell of row) {
      const bombs = cell.objects.filter(o => o.type === 'chrono_bomb' && (o.turnsLeft ?? 1) === 0)
      for (const bomb of bombs) {
        const area = areaAround(cell.x, cell.y, 1, grid)
        for (const ac of area) {
          // Destroy enemy objects
          const enemies = ac.objects.filter(o => o.owner !== bomb.owner)
          ac.objects = ac.objects.filter(o => o.owner === bomb.owner)

          // Capture control points & energy nodes
          if (ac.type === 'control_point' || ac.type === 'energy_node') {
            ac.owner = bomb.owner
            events.push({ type: 'capture', x: ac.x, y: ac.y, owner: bomb.owner, message: 'Захвачено!' })
          }

          // Hit enemy base
          if (ac.type === 'base' && ac.owner !== bomb.owner) {
            const dmg = BOMB_DAMAGE - (enemies.some(e => e.type === 'shield_wall') ? BOMB_DAMAGE : 0)
            const opp = opponent(bomb.owner)
            opp.coreHP = Math.max(0, opp.coreHP - dmg)
            events.push({ type: 'core_hit', x: ac.x, y: ac.y, value: dmg, message: `Ядро: -${dmg} HP` })
          }

          ac.flashEffect = 'explosion'
        }
        events.push({ type: 'explosion', x: cell.x, y: cell.y, owner: bomb.owner, message: 'Взрыв!' })
        cell.objects = cell.objects.filter(o => o.id !== bomb.id)
      }

      // Decrement remaining bombs
      cell.objects = cell.objects.map(o =>
        o.type === 'chrono_bomb' ? { ...o, turnsLeft: (o.turnsLeft ?? 1) - 1 } : o
      )
    }
  }

  // ── Step 4: Resolve time mines ────────────────────────────────

  for (const row of grid) {
    for (const cell of row) {
      const mines = cell.objects.filter(o => o.type === 'time_mine')
      for (const mine of mines) {
        const hasEnemy = cell.objects.some(o => o.owner !== mine.owner && o.type !== 'time_mine')
        if (hasEnemy) {
          // Destroy enemy objects, deal damage
          cell.objects = cell.objects.filter(o => o.owner === mine.owner || o.type === 'time_mine')
          const opp = opponent(mine.owner)
          opp.coreHP = Math.max(0, opp.coreHP - MINE_DAMAGE)
          cell.flashEffect = 'explosion'
          events.push({
            type: 'mine_triggered', x: cell.x, y: cell.y, owner: mine.owner,
            value: MINE_DAMAGE, message: `Мина! -${MINE_DAMAGE} HP`,
          })
          // Remove triggered mine
          cell.objects = cell.objects.filter(o => o.id !== mine.id)
        }
      }
    }
  }

  // ── Step 5: Scoring — control points ─────────────────────────

  let cp1 = 0, cp2 = 0
  for (const row of grid) {
    for (const cell of row) {
      if (cell.type === 'control_point') {
        if (cell.owner === 'player1') cp1++
        else if (cell.owner === 'player2') cp2++
      }
    }
  }
  if (cp1 > 0) p1.score += cp1 * SCORE_PER_CP
  if (cp2 > 0) p2.score += cp2 * SCORE_PER_CP

  // ── Step 6: Grant energy for next turn ───────────────────────

  p1.energy += computeEnergyGain(grid, p1.id, 'player1')
  p2.energy += computeEnergyGain(grid, p2.id, 'player2')
  p1.energy = Math.min(p1.energy, 15)  // cap
  p2.energy = Math.min(p2.energy, 15)

  // Reset submission flags
  p1.actionsSubmitted = false
  p2.actionsSubmitted = false
  p1.pendingActions = []
  p2.pendingActions = []

  return { gridAfter: grid, player1After: p1, player2After: p2, events }
}

// ================================================================
// Win-condition check
// ================================================================

export function checkWinCondition(
  state: GameState,
): { winner: string | null; reason: string | null } {
  const { player1, player2, turn, maxTurns } = state

  // Core destroyed
  if (player1.coreHP <= 0) return { winner: player2.id, reason: 'Ядро уничтожено' }
  if (player2.coreHP <= 0) return { winner: player1.id, reason: 'Ядро уничтожено' }

  // Time expired → compare score
  if (turn >= maxTurns) {
    if (player1.score > player2.score) return { winner: player1.id, reason: 'Победа по очкам' }
    if (player2.score > player1.score) return { winner: player2.id, reason: 'Победа по очкам' }
    // Tie → compare HP
    if (player1.coreHP > player2.coreHP) return { winner: player1.id, reason: 'Победа по HP ядра' }
    if (player2.coreHP > player1.coreHP) return { winner: player2.id, reason: 'Победа по HP ядра' }
    return { winner: null, reason: 'Ничья' }
  }

  return { winner: null, reason: null }
}

// ================================================================
// Rating change (ELO-like)
// ================================================================
const K = 32

export function calcRatingChange(
  ratingA: number,
  ratingB: number,
  resultA: 'win' | 'loss' | 'draw',
): number {
  const expected = 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400))
  const actual   = resultA === 'win' ? 1 : resultA === 'loss' ? 0 : 0.5
  return Math.round(K * (actual - expected))
}

// ================================================================
// XP gain per match
// ================================================================
export function calcXpGain(won: boolean, turns: number): number {
  const base = won ? 80 : 25
  return base + Math.floor(turns * 1.5)
}
