// ================================================================
// Game Types — Architects of Paradoxes
// ================================================================

// ── Grid ─────────────────────────────────────────────────────────

export type CellType = 'empty' | 'energy_node' | 'control_point' | 'base';
export type Owner    = 'player1' | 'player2' | null;

export interface Cell {
  x: number;
  y: number;
  type: CellType;
  owner: Owner;
  objects: CellObject[];
  /** Visual flash after execution */
  flashEffect?: 'explosion' | 'capture' | 'shield' | 'teleport' | 'slow' | 'fast';
}

export interface CellObject {
  id:       string;
  type:     AbilityType;
  owner:    Exclude<Owner, null>;
  /** Turns remaining before auto-resolve (for time mine, etc.) */
  turnsLeft?: number;
}

// ── Abilities ────────────────────────────────────────────────────

export type AbilityType =
  | 'chrono_bomb'
  | 'time_mine'
  | 'quantum_clone'
  | 'gravity_rift'
  | 'time_storm'
  | 'acceleration'
  | 'teleport'
  | 'shield_wall';

export interface AbilityDefinition {
  type:        AbilityType;
  nameRu:      string;
  description: string;
  energyCost:  number;
  emoji:       string;
  /** Tailwind color class for the card border/glow */
  colorClass:  string;
  /** Tailwind bg class for the board marker */
  bgClass:     string;
  /** Affects area (1 = single cell, 3 = 3×3) */
  areaSize:    1 | 3;
}

// ── Actions ──────────────────────────────────────────────────────

export interface PlannedAction {
  abilityType: AbilityType;
  targetX:     number;
  targetY:     number;
  /** Set by teleport: source cell */
  sourceX?:    number;
  sourceY?:    number;
}

// ── Player in-game state ─────────────────────────────────────────

export interface PlayerState {
  id:             string;
  energy:         number;
  coreHP:         number;
  score:          number;
  pendingActions: PlannedAction[];
  actionsSubmitted: boolean;
}

// ── Game state (broadcast via Supabase Realtime) ─────────────────

export type GamePhase = 'waiting' | 'planning' | 'execution' | 'ended';

export interface GameState {
  matchId:         string;
  phase:           GamePhase;
  turn:            number;
  maxTurns:        number;
  planningSeconds: number;
  grid:            Cell[][];
  player1:         PlayerState;
  player2:         PlayerState;
  winner:          string | null;
  winReason:       string | null;
  /** Available abilities for this match (randomly selected from pool) */
  availableAbilities: AbilityType[];
}

// ── Execution result (computed locally, deterministic) ───────────

export interface ExecutionResult {
  gridAfter:   Cell[][];
  player1After: PlayerState;
  player2After: PlayerState;
  events:      GameEvent[];
}

export interface GameEvent {
  type:    'explosion' | 'capture' | 'mine_triggered' | 'core_hit' | 'shield' | 'teleport' | 'slow' | 'fast' | 'clone';
  x:       number;
  y:       number;
  owner?:  Exclude<Owner, null>;
  value?:  number;
  message: string;
}

// ── Match / Profile types (Supabase) ─────────────────────────────

export interface Profile {
  id:          string;
  username:    string;
  avatar_url:  string | null;
  level:       number;
  experience:  number;
  rating:      number;
  wins:        number;
  losses:      number;
  created_at:  string;
}

export interface Match {
  id:         string;
  player1:    string;
  player2:    string | null;
  winner:     string | null;
  status:     'waiting' | 'active' | 'finished' | 'abandoned';
  duration:   number | null;
  turns:      number | null;
  score_p1:   number;
  score_p2:   number;
  created_at: string;
  ended_at:   string | null;
}

export interface MatchTurn {
  id:           string;
  match_id:     string;
  turn_number:  number;
  player_id:    string;
  actions:      PlannedAction[];
  submitted_at: string;
}

export interface LeaderboardEntry {
  player_id: string;
  rating:    number;
  rank:      number;
  season:    number;
  profiles:  Profile;
}

export interface Cosmetic {
  id:       string;
  name:     string;
  name_ru:  string;
  type:     'skin' | 'effect' | 'emotion' | 'title' | 'frame';
  rarity:   'common' | 'rare' | 'epic' | 'legendary';
  preview:  string;
  price:    number;
  is_free:  boolean;
}

// ── Rank system ───────────────────────────────────────────────────

export interface Rank {
  name:     string;
  nameRu:   string;
  minRating: number;
  emoji:    string;
  color:    string;
}

export const RANKS: Rank[] = [
  { name: 'Bronze',         nameRu: 'Бронза',         minRating: 0,    emoji: '🥉', color: '#cd7f32' },
  { name: 'Silver',         nameRu: 'Серебро',        minRating: 1100, emoji: '🥈', color: '#c0c0c0' },
  { name: 'Gold',           nameRu: 'Золото',         minRating: 1250, emoji: '🥇', color: '#ffd700' },
  { name: 'Platinum',       nameRu: 'Платина',        minRating: 1400, emoji: '💎', color: '#00e5ff' },
  { name: 'Diamond',        nameRu: 'Алмаз',          minRating: 1600, emoji: '💠', color: '#a855f7' },
  { name: 'Master',         nameRu: 'Мастер',         minRating: 1800, emoji: '👑', color: '#ff4d6d' },
  { name: 'ChronoArchitect',nameRu: 'Хроноархитектор',minRating: 2000, emoji: '⚡', color: '#f59e0b' },
];

export function getRank(rating: number): Rank {
  return [...RANKS].reverse().find(r => rating >= r.minRating) ?? RANKS[0];
}

export function xpForNextLevel(level: number): number {
  return Math.floor(100 * Math.pow(1.4, level - 1));
}
