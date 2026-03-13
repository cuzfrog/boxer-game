import type { GameState, Direction } from './types';
import {
  getFacing, getArmTiles, getBodyTiles, tilesOverlap,
  tryMove, punch, MOVE_INTERVAL_MS,
} from './logic';

/** Direction that reduces Manhattan distance to the player */
function chaseDir(state: GameState): Direction | null {
  const { ai, player } = state;
  const dirs: Direction[] = ['up', 'down', 'left', 'right'];
  let best: Direction | null = null;
  let bestDist = Math.abs(ai.pos.x - player.pos.x) + Math.abs(ai.pos.y - player.pos.y);

  for (const dir of dirs) {
    const newPos = tryMove(ai.pos, dir, player.pos);
    if (!newPos) continue;
    const dist = Math.abs(newPos.x - player.pos.x) + Math.abs(newPos.y - player.pos.y);
    if (dist < bestDist) { bestDist = dist; best = dir; }
  }
  return best;
}

/** Run one AI decision cycle (called every game tick) */
export function aiTick(state: GameState): GameState {
  let s = state;
  const { ai, player } = s;

  // Punch if the extended arm would reach the player
  if (ai.punchCooldown <= 0) {
    const facing = getFacing(ai.pos, player.pos);
    const armTiles = getArmTiles(ai.pos, facing, 3);
    if (tilesOverlap(armTiles, getBodyTiles(player.pos))) {
      return punch(s, 'ai');
    }
  }

  // Move toward player
  if (ai.moveCooldown <= 0) {
    const dir = chaseDir(s);
    if (dir) {
      const newPos = tryMove(ai.pos, dir, player.pos);
      if (newPos) {
        s = { ...s, ai: { ...s.ai, pos: newPos, moveCooldown: MOVE_INTERVAL_MS } };
      }
    }
  }

  return s;
}
