import { useState, useEffect, useCallback, useRef } from 'react'
import type { RealtimeChannel } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import {
  createGameState,
  resolveExecution,
  checkWinCondition,
  calcRatingChange,
  calcXpGain,
  PLANNING_SECONDS,
} from '../lib/gameEngine'
import { ABILITY_DEFS } from '../lib/abilities'
import type { GameState, PlannedAction, AbilityType } from '../types'
import { useAuth } from '../contexts/AuthContext'

// ================================================================
// Types
// ================================================================
type HookPhase = 'idle' | 'matchmaking' | 'playing' | 'ended'

export interface UseGameReturn {
  hookPhase:       HookPhase
  gameState:       GameState | null
  myKey:           'player1' | 'player2' | null
  planningLeft:    number
  pendingActions:  PlannedAction[]
  selectedAbility: AbilityType | null
  eventLog:        string[]
  findMatch:       () => Promise<void>
  cancelMatch:     () => Promise<void>
  selectAbility:   (t: AbilityType | null) => void
  placeAbility:    (x: number, y: number) => void
  undoLastAction:  () => void
  submitActions:   () => Promise<void>
}

// Broadcast event types
type BroadcastPayload =
  | { type: 'player_joined';  playerId: string }
  | { type: 'actions_ready';  playerId: string; actions: PlannedAction[] }
  | { type: 'state_sync';     state: GameState }

// ================================================================
// Hook
// ================================================================
export function useGame(): UseGameReturn {
  const { user, profile, refreshProfile } = useAuth()

  const [hookPhase,       setHookPhase]       = useState<HookPhase>('idle')
  const [gameState,       setGameState]        = useState<GameState | null>(null)
  const [myKey,           setMyKey]            = useState<'player1' | 'player2' | null>(null)
  const [planningLeft,    setPlanningLeft]      = useState(PLANNING_SECONDS)
  const [pendingActions,  setPendingActions]    = useState<PlannedAction[]>([])
  const [selectedAbility, setSelectedAbility]  = useState<AbilityType | null>(null)
  const [eventLog,        setEventLog]          = useState<string[]>([])

  const channelRef    = useRef<RealtimeChannel | null>(null)
  const matchIdRef    = useRef<string | null>(null)
  const timerRef      = useRef<ReturnType<typeof setInterval> | null>(null)
  const opponentActionsRef = useRef<PlannedAction[] | null>(null)
  const myActionsRef  = useRef<PlannedAction[]>([])
  const gameStateRef  = useRef<GameState | null>(null)
  const myKeyRef      = useRef<'player1' | 'player2' | null>(null)

  // Keep refs in sync with state (avoids stale closures in callbacks)
  useEffect(() => { gameStateRef.current  = gameState  }, [gameState])
  useEffect(() => { myKeyRef.current      = myKey      }, [myKey])

  const addEvent = useCallback((msg: string) => {
    setEventLog(prev => [msg, ...prev].slice(0, 20))
  }, [])

  // ── Clean-up ───────────────────────────────────────────────────
  const cleanup = useCallback(() => {
    if (timerRef.current)  clearInterval(timerRef.current)
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current)
      channelRef.current = null
    }
    matchIdRef.current           = null
    opponentActionsRef.current   = null
    myActionsRef.current         = []
  }, [])

  // ── Execution phase trigger ────────────────────────────────────
  const triggerExecution = useCallback(async (
    state: GameState,
    myActions: PlannedAction[],
    oppActions: PlannedAction[],
  ) => {
    setGameState(prev => prev ? { ...prev, phase: 'execution' } : prev)

    const myK = myKeyRef.current!
    const p1Actions = myK === 'player1' ? myActions : oppActions
    const p2Actions = myK === 'player2' ? myActions : oppActions

    // Short pause so the execution animation is visible
    await new Promise(r => setTimeout(r, 500))

    const result = resolveExecution(state, p1Actions, p2Actions)
    result.events.forEach(e => addEvent(e.message))

    const { winner, reason } = checkWinCondition({
      ...state,
      grid:    result.gridAfter,
      player1: result.player1After,
      player2: result.player2After,
    })

    const nextTurn = state.turn + 1
    const newState: GameState = {
      ...state,
      grid:    result.gridAfter,
      player1: result.player1After,
      player2: result.player2After,
      turn:    nextTurn,
      phase:   winner ? 'ended' : nextTurn > state.maxTurns ? 'ended' : 'planning',
      winner:  winner ?? (nextTurn > state.maxTurns ? null : null),
      winReason: reason,
    }

    setGameState(newState)
    opponentActionsRef.current = null
    myActionsRef.current = []
    setPendingActions([])
    setSelectedAbility(null)

    if (newState.phase === 'ended') {
      setHookPhase('ended')
      await recordMatchEnd(newState, winner)
    } else {
      // Start next planning phase
      startPlanningTimer(newState)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [addEvent])

  // ── Planning countdown ─────────────────────────────────────────
  const startPlanningTimer = useCallback((state: GameState) => {
    if (timerRef.current) clearInterval(timerRef.current)
    setPlanningLeft(PLANNING_SECONDS)

    timerRef.current = setInterval(() => {
      setPlanningLeft(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current!)
          // Auto-submit whatever we have
          const myActions = myActionsRef.current
          submitToChannel(myActions, state)
          return 0
        }
        return prev - 1
      })
    }, 1000)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ── Broadcast own actions to opponent ─────────────────────────
  const submitToChannel = useCallback((actions: PlannedAction[], state: GameState) => {
    if (!channelRef.current || !user) return
    // Mark that we've submitted
    if (gameStateRef.current) {
      (gameStateRef.current as GameState & { _mySubmitted?: boolean })._mySubmitted = true
    }
    channelRef.current.send({
      type:    'broadcast',
      event:   'actions_ready',
      payload: { type: 'actions_ready', playerId: user.id, actions },
    })
    // Check if opponent already submitted
    if (opponentActionsRef.current) {
      triggerExecution(state, actions, opponentActionsRef.current)
    }
  }, [user, triggerExecution])

  // ── Record match result in Supabase ───────────────────────────
  const recordMatchEnd = useCallback(async (state: GameState, winnerId: string | null) => {
    if (!matchIdRef.current || !user || !profile) return
    const isP1   = myKeyRef.current === 'player1'
    const myId   = user.id
    const oppId  = isP1 ? state.player2.id : state.player1.id
    const won    = winnerId === myId
    const draw   = winnerId === null

    // Update match row
    await supabase.from('matches').update({
      status:   'finished',
      winner:   winnerId,
      turns:    state.turn,
      ended_at: new Date().toISOString(),
    }).eq('id', matchIdRef.current)

    // Compute rating delta
    const myRating  = profile.rating
    // Estimate opponent rating as 1000 (we don't have it readily)
    const oppRating = 1000
    const delta     = draw ? 0 : calcRatingChange(myRating, oppRating, won ? 'win' : 'loss')
    const xp        = calcXpGain(won, state.turn)
    const newRating = Math.max(0, myRating + delta)
    const newXp     = profile.experience + xp
    const xpThreshold = Math.floor(100 * Math.pow(1.4, profile.level - 1))
    const leveled   = newXp >= xpThreshold
    const newLevel  = leveled ? profile.level + 1 : profile.level

    await supabase.from('profiles').update({
      rating:     newRating,
      experience: leveled ? newXp - xpThreshold : newXp,
      level:      newLevel,
      wins:       won  ? profile.wins   + 1 : profile.wins,
      losses:     !won && !draw ? profile.losses + 1 : profile.losses,
    }).eq('id', myId)

    await refreshProfile()
    addEvent(won ? `🏆 Победа! Рейтинг: ${delta >= 0 ? '+' : ''}${delta}` : draw ? '🤝 Ничья' : `😞 Поражение. Рейтинг: ${delta}`)
    void oppId  // suppress lint
  }, [user, profile, refreshProfile, addEvent])

  // ── Matchmaking ───────────────────────────────────────────────
  const findMatch = useCallback(async () => {
    if (!user || !profile) return
    setHookPhase('matchmaking')

    // Look for a waiting match
    const { data: waiting } = await supabase
      .from('matches')
      .select('*')
      .eq('status', 'waiting')
      .is('player2', null)
      .neq('player1', user.id)
      .order('created_at', { ascending: true })
      .limit(1)
      .single()

    let matchId: string

    if (waiting) {
      // Join existing match
      matchId = waiting.id
      await supabase.from('matches').update({
        player2: user.id,
        status:  'active',
      }).eq('id', matchId)

      matchIdRef.current = matchId
      setMyKey('player2')
      myKeyRef.current = 'player2'
      joinChannel(matchId, 'player2', waiting.player1)
    } else {
      // Create new match, wait for opponent
      const { data: created } = await supabase.from('matches').insert({
        player1: user.id,
        status:  'waiting',
      }).select().single()

      if (!created) { setHookPhase('idle'); return }
      matchId = created.id
      matchIdRef.current = matchId
      setMyKey('player1')
      myKeyRef.current = 'player1'
      joinChannel(matchId, 'player1', null)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, profile])

  // ── Join Supabase Realtime channel ────────────────────────────
  const joinChannel = useCallback((
    matchId: string,
    myK: 'player1' | 'player2',
    opponentId: string | null,
  ) => {
    const channel = supabase.channel(`match:${matchId}`, {
      config: { broadcast: { self: false } },
    })

    channel.on('broadcast', { event: 'player_joined' }, ({ payload }: { payload: BroadcastPayload }) => {
      if (payload.type !== 'player_joined') return
      // P1 creates the game state and syncs it
      if (myK === 'player1') {
        const state = createGameState(matchId, user!.id, payload.playerId)
        gameStateRef.current = state
        setGameState(state)
        setHookPhase('playing')
        channel.send({
          type:    'broadcast',
          event:   'state_sync',
          payload: { type: 'state_sync', state },
        })
        startPlanningTimer(state)
      }
    })

    channel.on('broadcast', { event: 'state_sync' }, ({ payload }: { payload: BroadcastPayload }) => {
      if (payload.type !== 'state_sync') return
      if (myK === 'player2') {
        gameStateRef.current = payload.state
        setGameState(payload.state)
        setHookPhase('playing')
        startPlanningTimer(payload.state)
      }
    })

    channel.on('broadcast', { event: 'actions_ready' }, ({ payload }: { payload: BroadcastPayload }) => {
      if (payload.type !== 'actions_ready') return
      // Store opponent's actions
      opponentActionsRef.current = payload.actions
      // If our timer already fired (we submitted first), trigger execution now
      const state = gameStateRef.current
      if (state && state.phase === 'planning') {
        const myActions = myActionsRef.current
        // Check if we already sent our actions by seeing if timer was cleared
        // We use a flag set when we submitted
        if ((gameStateRef.current as GameState & { _mySubmitted?: boolean })?._mySubmitted) {
          triggerExecution(state, myActions, payload.actions)
        }
      }
    })

    channel.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        if (myK === 'player2') {
          // Tell P1 we're here
          channel.send({
            type:    'broadcast',
            event:   'player_joined',
            payload: { type: 'player_joined', playerId: user!.id },
          })
        } else if (opponentId) {
          // P1 rejoining (opponent already in match)
          const state = createGameState(matchId, user!.id, opponentId)
          gameStateRef.current = state
          setGameState(state)
          setHookPhase('playing')
          channel.send({
            type:    'broadcast',
            event:   'state_sync',
            payload: { type: 'state_sync', state },
          })
          startPlanningTimer(state)
        }
      }
    })

    channelRef.current = channel
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, startPlanningTimer])

  const cancelMatch = useCallback(async () => {
    if (matchIdRef.current) {
      await supabase.from('matches').update({ status: 'abandoned' }).eq('id', matchIdRef.current)
    }
    cleanup()
    setHookPhase('idle')
    setGameState(null)
    setMyKey(null)
  }, [cleanup])

  // ── Ability placement ─────────────────────────────────────────

  const selectAbility = useCallback((t: AbilityType | null) => {
    setSelectedAbility(t)
  }, [])

  const placeAbility = useCallback((x: number, y: number) => {
    const state = gameStateRef.current
    const key   = myKeyRef.current
    if (!state || !key || state.phase !== 'planning' || !selectedAbility) return

    const player  = state[key]
    const def     = ABILITY_DEFS[selectedAbility]
    const cost    = def.energyCost
    const already = pendingActions.reduce((acc, a) =>
      acc + ABILITY_DEFS[a.abilityType].energyCost, 0)

    if (player.energy - already < cost) {
      addEvent('⚡ Недостаточно энергии!')
      return
    }

    const action: PlannedAction = { abilityType: selectedAbility, targetX: x, targetY: y }
    const next = [...pendingActions, action]
    setPendingActions(next)
    myActionsRef.current = next
    addEvent(`Размещено: ${def.emoji} ${def.nameRu}`)
    setSelectedAbility(null)
  }, [selectedAbility, pendingActions, addEvent])

  const undoLastAction = useCallback(() => {
    setPendingActions(prev => {
      const next = prev.slice(0, -1)
      myActionsRef.current = next
      return next
    })
  }, [])

  const submitActions = useCallback(async () => {
    const state = gameStateRef.current
    if (!state || state.phase !== 'planning') return
    clearInterval(timerRef.current!)
    const actions = myActionsRef.current
    submitToChannel(actions, state)
  }, [submitToChannel])

  // Cleanup on unmount
  useEffect(() => cleanup, [cleanup])

  return {
    hookPhase,
    gameState,
    myKey,
    planningLeft,
    pendingActions,
    selectedAbility,
    eventLog,
    findMatch,
    cancelMatch,
    selectAbility,
    placeAbility,
    undoLastAction,
    submitActions,
  }
}
