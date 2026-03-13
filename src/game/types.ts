export type Direction = 'up' | 'down' | 'left' | 'right';
export type GameStatus = 'playing' | 'player_won' | 'ai_won';
export type Difficulty = 'easy' | 'normal' | 'hard';

export interface Position {
  x: number;
  y: number;
}

export interface Arm {
  length: number;        // 1 = retracted, 3 = extended (punching)
  punchCooldown: number; // ms until next punch allowed
  punchTimer: number;    // ms until arm retracts
}

export interface Boxer {
  pos: Position;         // top-left of the 2×2 body
  facing: 'up' | 'down'; // fixed for the whole match
  hp: number;
  moveCooldown: number;
  stunTimer: number;     // ms remaining; cannot punch while > 0
  arms: [Arm, Arm];     // [arm0 (screen-left), arm1 (screen-right)]
}

export interface GameState {
  player: Boxer;
  ai: Boxer;
  status: GameStatus;
  difficulty: Difficulty;
}
