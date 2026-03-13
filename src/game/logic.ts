import type { Direction, GameState, Position, Boxer } from './types';

export const RING_SIZE = 100;
export const BODY_SIZE = 2;
export const MAX_HP = 10;
export const MOVE_INTERVAL_MS = 500;   // 2 tiles/sec
export const PUNCH_INTERVAL_MS = 1000; // 1 punch/sec
export const PUNCH_DURATION_MS = 300;  // arm stays extended 300 ms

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

/** Dominant-axis direction from self toward opponent */
export function getFacing(self: Position, opponent: Position): Direction {
  const dx = opponent.x - self.x;
  const dy = opponent.y - self.y;
  if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? 'right' : 'left';
  return dy >= 0 ? 'down' : 'up';
}

/**
 * Arm is a 1-tile-wide line that connects at the front-corner of the body
 * and extends armLength tiles in the facing direction.
 */
export function getArmTiles(pos: Position, facing: Direction, armLength: number): Position[] {
  const tiles: Position[] = [];
  for (let i = 1; i <= armLength; i++) {
    switch (facing) {
      case 'right': tiles.push({ x: pos.x + BODY_SIZE - 1 + i, y: pos.y }); break;
      case 'left':  tiles.push({ x: pos.x - i,                  y: pos.y }); break;
      case 'up':    tiles.push({ x: pos.x,                       y: pos.y - i }); break;
      case 'down':  tiles.push({ x: pos.x,                       y: pos.y + BODY_SIZE - 1 + i }); break;
    }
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

/** Attempts one tile move; returns new position or null if blocked */
export function tryMove(pos: Position, dir: Direction, opponentPos: Position): Position | null {
  const newPos = { x: pos.x + DELTAS[dir].x, y: pos.y + DELTAS[dir].y };
  if (!inRing(newPos)) return null;
  if (tilesOverlap(getBodyTiles(newPos), getBodyTiles(opponentPos))) return null;
  return newPos;
}

export function oppositeDir(dir: Direction): Direction {
  const map: Record<Direction, Direction> = { up: 'down', down: 'up', left: 'right', right: 'left' };
  return map[dir];
}

/** Move defender backward until not overlapping arm tiles (up to 3 steps) */
function knockback(defPos: Position, atkPos: Position, armTiles: Position[]): Position {
  const backDir = oppositeDir(getFacing(defPos, atkPos));
  let pos = defPos;
  for (let i = 0; i < 3; i++) {
    if (!tilesOverlap(getBodyTiles(pos), armTiles)) break;
    const newPos = { x: pos.x + DELTAS[backDir].x, y: pos.y + DELTAS[backDir].y };
    if (!inRing(newPos)) break;
    pos = newPos;
  }
  return pos;
}

/** Initiates a punch and resolves hit/knockback in one step */
export function punch(state: GameState, attacker: 'player' | 'ai'): GameState {
  const defKey = attacker === 'player' ? 'ai' : 'player';
  const atk = state[attacker];
  const def = state[defKey];

  const facing = getFacing(atk.pos, def.pos);
  const armTiles = getArmTiles(atk.pos, facing, 3);

  const newAtk: Boxer = {
    ...atk,
    armLength: 3,
    punchTimer: PUNCH_DURATION_MS,
    punchCooldown: PUNCH_INTERVAL_MS,
  };

  if (!tilesOverlap(armTiles, getBodyTiles(def.pos))) {
    return { ...state, [attacker]: newAtk };
  }

  // Hit: knockback and deduct HP
  const newDefPos = knockback(def.pos, atk.pos, armTiles);
  const newHp = def.hp - 1;
  const newDef: Boxer = { ...def, hp: newHp, pos: newDefPos };

  const status =
    newHp <= 0
      ? attacker === 'player' ? 'player_won' : 'ai_won'
      : state.status;

  return { ...state, [attacker]: newAtk, [defKey]: newDef, status };
}

/** Decrement all cooldown timers by dt ms; retract arm when punchTimer expires */
export function tickTimers(state: GameState, dt: number): GameState {
  function tick(b: Boxer): Boxer {
    const punchTimer = Math.max(0, b.punchTimer - dt);
    return {
      ...b,
      punchCooldown: Math.max(0, b.punchCooldown - dt),
      moveCooldown:  Math.max(0, b.moveCooldown  - dt),
      punchTimer,
      armLength: punchTimer > 0 ? b.armLength : 1,
    };
  }
  return { ...state, player: tick(state.player), ai: tick(state.ai) };
}

export function createInitialState(): GameState {
  const makeBoxer = (x: number): Boxer => ({
    pos: { x, y: 49 },
    hp: MAX_HP,
    armLength: 1,
    punchCooldown: 0,
    moveCooldown: 0,
    punchTimer: 0,
  });
  return {
    player: makeBoxer(20),
    ai: makeBoxer(77),
    status: 'playing',
  };
}
