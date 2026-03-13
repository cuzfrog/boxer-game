import type { Direction, GameState, Position, Boxer, Arm, Difficulty } from './types';

export const RING_SIZE = 25;
export const BODY_SIZE = 2;
export const MAX_HP = 10;
export const PUNCH_DURATION_MS = 300;

export const DIFFICULTY_SETTINGS: Record<Difficulty, {
  playerMoveMs: number; playerPunchMs: number;
  aiMoveMs: number;     aiPunchMs: number;
}> = {
  easy:   { playerMoveMs: 300, playerPunchMs: 500,  aiMoveMs: 900,  aiPunchMs: 2000 },
  normal: { playerMoveMs: 400, playerPunchMs: 700,  aiMoveMs: 600,  aiPunchMs: 1400 },
  hard:   { playerMoveMs: 500, playerPunchMs: 1000, aiMoveMs: 400,  aiPunchMs: 900  },
};

const DELTAS: Record<Direction, Position> = {
  up:    { x:  0, y: -1 },
  down:  { x:  0, y:  1 },
  left:  { x: -1, y:  0 },
  right: { x:  1, y:  0 },
};

/** Returns the 4 tile positions occupied by the 2×2 body */
export function getBodyTiles(pos: Position): Position[] {
  return [
    { x: pos.x,     y: pos.y     },
    { x: pos.x + 1, y: pos.y     },
    { x: pos.x,     y: pos.y + 1 },
    { x: pos.x + 1, y: pos.y + 1 },
  ];
}

/** Dominant-axis direction from self toward opponent (used only for AI movement) */
export function getFacing(self: Position, opponent: Position): Direction {
  const dx = opponent.x - self.x;
  const dy = opponent.y - self.y;
  if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? 'right' : 'left';
  return dy >= 0 ? 'down' : 'up';
}

/**
 * Returns arm tiles for one arm. The arm connects diagonally from a front
 * corner of the 2×2 body, then extends straight vertically.
 *
 * Facing up:   arm0 at col pos.x-1 (from top-left  corner), arm1 at col pos.x+2 (from top-right  corner)
 * Facing down: arm0 at col pos.x-1 (from bot-left  corner), arm1 at col pos.x+2 (from bot-right corner)
 *
 * For i=1 the diagonal offset is baked in (y is ±1 from the body edge),
 * and for i=2,3 the arm continues straight in the same column.
 */
export function getArmTiles(pos: Position, facing: 'up' | 'down', armIndex: 0 | 1, length: number): Position[] {
  const col = armIndex === 0 ? pos.x - 1 : pos.x + 2;
  const tiles: Position[] = [];
  if (facing === 'up') {
    for (let i = 1; i <= length; i++) tiles.push({ x: col, y: pos.y - i });
  } else {
    for (let i = 1; i <= length; i++) tiles.push({ x: col, y: pos.y + BODY_SIZE - 1 + i });
  }
  return tiles;
}

/** True if any tile in A shares coordinates with any tile in B */
export function tilesOverlap(a: Position[], b: Position[]): boolean {
  return a.some(ta => b.some(tb => ta.x === tb.x && ta.y === tb.y));
}

/** True if the 2×2 body fits entirely within the ring */
export function inRing(pos: Position): boolean {
  return (
    pos.x >= 0 && pos.y >= 0 &&
    pos.x + BODY_SIZE <= RING_SIZE &&
    pos.y + BODY_SIZE <= RING_SIZE
  );
}

/**
 * The row-based "footprint" of a boxer: body rows plus the base arm row (arm at length 1).
 * Facing up:   arm at pos.y-1, body at pos.y and pos.y+1  → rows [pos.y-1, pos.y, pos.y+1]
 * Facing down: body at pos.y and pos.y+1, arm at pos.y+2  → rows [pos.y, pos.y+1, pos.y+2]
 */
export function getFootprintRows(pos: Position, facing: 'up' | 'down'): number[] {
  return facing === 'up'
    ? [pos.y - 1, pos.y, pos.y + 1]
    : [pos.y, pos.y + 1, pos.y + 2];
}

/**
 * Returns new position if the move is legal, otherwise null.
 * A boxer cannot move such that their footprint rows overlap with the opponent's footprint rows.
 */
export function tryMove(
  pos: Position, dir: Direction, facing: 'up' | 'down', opponentPos: Position,
): Position | null {
  const newPos = { x: pos.x + DELTAS[dir].x, y: pos.y + DELTAS[dir].y };
  if (!inRing(newPos)) return null;
  const opponentFacing: 'up' | 'down' = facing === 'up' ? 'down' : 'up';
  const myRows  = getFootprintRows(newPos, facing);
  const oppRows = getFootprintRows(opponentPos, opponentFacing);
  if (myRows.some(r => oppRows.includes(r))) return null;
  return newPos;
}

export function oppositeDir(dir: Direction): Direction {
  const map: Record<Direction, Direction> = { up: 'down', down: 'up', left: 'right', right: 'left' };
  return map[dir];
}

/** Nudge defender backward (opposite their facing) until not overlapping arm tiles */
function knockback(def: Boxer, atkPos: Position, armTiles: Position[]): Position {
  const backDir = oppositeDir(def.facing);
  let pos = def.pos;
  for (let i = 0; i < 3; i++) {
    if (!tilesOverlap(getBodyTiles(pos), armTiles)) break;
    const next = tryMove(pos, backDir, def.facing, atkPos);
    if (!next) break;
    pos = next;
  }
  return pos;
}

/**
 * Initiates a punch with the given arm.
 * Blocked if: the arm is on cooldown, or the other arm is still extended.
 */
export function punch(state: GameState, attacker: 'player' | 'ai', armIndex: 0 | 1): GameState {
  const defKey = attacker === 'player' ? 'ai' : 'player';
  const atk = state[attacker];
  const def = state[defKey];
  const other = (1 - armIndex) as 0 | 1;

  if (atk.arms[armIndex].punchCooldown > 0) return state;
  if (atk.arms[other].punchTimer > 0) return state;
  if (atk.stunTimer > 0) return state;

  const settings = DIFFICULTY_SETTINGS[state.difficulty];
  const punchMs = attacker === 'player' ? settings.playerPunchMs : settings.aiPunchMs;

  const armTiles = getArmTiles(atk.pos, atk.facing, armIndex, 3);

  const newArm: Arm = { length: 3, punchCooldown: punchMs, punchTimer: PUNCH_DURATION_MS };
  const newArms: [Arm, Arm] = armIndex === 0
    ? [newArm, atk.arms[1]]
    : [atk.arms[0], newArm];
  const newAtk: Boxer = { ...atk, arms: newArms };

  if (!tilesOverlap(armTiles, getBodyTiles(def.pos))) {
    return { ...state, [attacker]: newAtk };
  }

  const newDefPos = knockback(def, atk.pos, armTiles);
  const newHp     = def.hp - 1;
  // 50% chance of stun lasting 100–500 ms
  const stunTimer = Math.random() < 0.5 ? 100 + Math.random() * 400 : 0;
  const newDef: Boxer = { ...def, hp: newHp, pos: newDefPos, stunTimer };
  const status = newHp <= 0
    ? (attacker === 'player' ? 'player_won' : 'ai_won')
    : state.status;

  return { ...state, [attacker]: newAtk, [defKey]: newDef, status };
}

/** Decrement all cooldown/timers by dt ms; retract arm when punchTimer expires */
export function tickTimers(state: GameState, dt: number): GameState {
  function tickArm(arm: Arm): Arm {
    const punchTimer = Math.max(0, arm.punchTimer - dt);
    return {
      length: punchTimer > 0 ? arm.length : 1,
      punchCooldown: Math.max(0, arm.punchCooldown - dt),
      punchTimer,
    };
  }
  function tick(b: Boxer): Boxer {
    return {
      ...b,
      moveCooldown: Math.max(0, b.moveCooldown - dt),
      stunTimer: Math.max(0, b.stunTimer - dt),
      arms: [tickArm(b.arms[0]), tickArm(b.arms[1])],
    };
  }
  return { ...state, player: tick(state.player), ai: tick(state.ai) };
}

function makeBoxer(x: number, y: number, facing: 'up' | 'down'): Boxer {
  const arm: Arm = { length: 1, punchCooldown: 0, punchTimer: 0 };
  return { pos: { x, y }, facing, hp: MAX_HP, moveCooldown: 0, stunTimer: 0, arms: [{ ...arm }, { ...arm }] };
}

export function createInitialState(difficulty: Difficulty = 'normal'): GameState {
  return {
    player: makeBoxer(11, 21, 'up'),   // bottom center, always faces up
    ai:     makeBoxer(11, 2,  'down'), // top center, always faces down
    status: 'playing',
    difficulty,
  };
}
