import type { GameState, Direction } from './types';
import {
  getArmTiles, getBodyTiles, tilesOverlap,
  tryMove, punch, DIFFICULTY_SETTINGS,
} from './logic';

/**
 * Best x-position for the AI to land a punch on the player.
 * arm0 col = ai.x-1 hits player body (cols player.x, player.x+1) when ai.x = player.x+1 or player.x+2.
 * arm1 col = ai.x+2 hits player body when ai.x = player.x-2 or player.x-1.
 * Return the candidate closest to the current AI x.
 */
function attackX(aiX: number, playerX: number): number {
  const candidates = [playerX + 1, playerX + 2, playerX - 1, playerX - 2];
  return candidates.reduce((best, c) =>
    Math.abs(c - aiX) < Math.abs(best - aiX) ? c : best
  );
}

/** Direction that moves AI toward ideal attack position */
function chaseDir(state: GameState): Direction | null {
  const { ai, player } = state;
  const targetX = attackX(ai.pos.x, player.pos.x);
  const target = { x: targetX, y: player.pos.y };
  const dirs: Direction[] = ['up', 'down', 'left', 'right'];
  let best: Direction | null = null;
  let bestDist = Math.abs(ai.pos.x - target.x) + Math.abs(ai.pos.y - target.y);

  for (const dir of dirs) {
    const newPos = tryMove(ai.pos, dir, ai.facing, player.pos);
    if (!newPos) continue;
    const dist = Math.abs(newPos.x - target.x) + Math.abs(newPos.y - target.y);
    if (dist < bestDist) { bestDist = dist; best = dir; }
  }
  return best;
}

/** Run one AI decision cycle (called every game tick) */
export function aiTick(state: GameState): GameState {
  let s = state;
  const { ai, player } = s;
  const settings = DIFFICULTY_SETTINGS[s.difficulty];

  // Try to punch with either arm when in range
  for (const armIndex of [0, 1] as const) {
    const other = (1 - armIndex) as 0 | 1;
    if (ai.arms[armIndex].punchCooldown <= 0 && ai.arms[other].punchTimer <= 0) {
      const armTiles = getArmTiles(ai.pos, ai.facing, armIndex, 3);
      if (tilesOverlap(armTiles, getBodyTiles(player.pos))) {
        return punch(s, 'ai', armIndex);
      }
    }
  }

  // Move toward player
  if (ai.moveCooldown <= 0) {
    const dir = chaseDir(s);
    if (dir) {
      const newPos = tryMove(ai.pos, dir, ai.facing, player.pos);
      if (newPos) {
        s = { ...s, ai: { ...s.ai, pos: newPos, moveCooldown: settings.aiMoveMs } };
      }
    }
  }

  return s;
}
