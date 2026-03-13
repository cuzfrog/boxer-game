import { describe, it, expect } from 'vitest';
import {
  getBodyTiles, getFacing, getArmTiles, tilesOverlap,
  tryMove, punch, tickTimers, createInitialState,
  RING_SIZE, BODY_SIZE, PUNCH_DURATION_MS, PUNCH_INTERVAL_MS,
} from '../game/logic';
import type { Position } from '../game/types';

describe('getBodyTiles', () => {
  it('returns 4 tiles for a 2×2 body', () => {
    const tiles = getBodyTiles({ x: 5, y: 5 });
    expect(tiles).toHaveLength(4);
    expect(tiles).toContainEqual({ x: 5, y: 5 });
    expect(tiles).toContainEqual({ x: 6, y: 5 });
    expect(tiles).toContainEqual({ x: 5, y: 6 });
    expect(tiles).toContainEqual({ x: 6, y: 6 });
  });
});

describe('getFacing', () => {
  it('faces right when opponent is to the right', () => {
    expect(getFacing({ x: 10, y: 50 }, { x: 80, y: 50 })).toBe('right');
  });
  it('faces left when opponent is to the left', () => {
    expect(getFacing({ x: 80, y: 50 }, { x: 10, y: 50 })).toBe('left');
  });
  it('faces down when opponent is below (dominant axis)', () => {
    expect(getFacing({ x: 50, y: 10 }, { x: 50, y: 80 })).toBe('down');
  });
  it('faces up when opponent is above', () => {
    expect(getFacing({ x: 50, y: 80 }, { x: 50, y: 10 })).toBe('up');
  });
  it('uses horizontal axis when distances are equal', () => {
    const dir = getFacing({ x: 0, y: 0 }, { x: 5, y: 5 });
    expect(dir).toBe('right');
  });
});

describe('getArmTiles', () => {
  it('extends right by armLength tiles from front-right corner', () => {
    const tiles = getArmTiles({ x: 10, y: 10 }, 'right', 3);
    expect(tiles).toEqual([
      { x: 12, y: 10 },
      { x: 13, y: 10 },
      { x: 14, y: 10 },
    ]);
  });
  it('extends left by armLength tiles', () => {
    const tiles = getArmTiles({ x: 10, y: 10 }, 'left', 2);
    expect(tiles).toEqual([
      { x: 9, y: 10 },
      { x: 8, y: 10 },
    ]);
  });
  it('extends up by armLength tiles', () => {
    const tiles = getArmTiles({ x: 10, y: 10 }, 'up', 1);
    expect(tiles).toEqual([{ x: 10, y: 9 }]);
  });
  it('extends down by armLength tiles', () => {
    const tiles = getArmTiles({ x: 10, y: 10 }, 'down', 3);
    expect(tiles).toEqual([
      { x: 10, y: 12 },
      { x: 10, y: 13 },
      { x: 10, y: 14 },
    ]);
  });
});

describe('tilesOverlap', () => {
  it('detects overlapping tile sets', () => {
    const a: Position[] = [{ x: 1, y: 1 }, { x: 2, y: 2 }];
    const b: Position[] = [{ x: 3, y: 3 }, { x: 2, y: 2 }];
    expect(tilesOverlap(a, b)).toBe(true);
  });
  it('returns false for disjoint sets', () => {
    const a: Position[] = [{ x: 1, y: 1 }];
    const b: Position[] = [{ x: 5, y: 5 }];
    expect(tilesOverlap(a, b)).toBe(false);
  });
});

describe('tryMove', () => {
  it('allows movement into empty space', () => {
    const newPos = tryMove({ x: 50, y: 50 }, 'right', { x: 80, y: 80 });
    expect(newPos).toEqual({ x: 51, y: 50 });
  });
  it('blocks movement outside ring', () => {
    expect(tryMove({ x: 0, y: 0 }, 'left', { x: 50, y: 50 })).toBeNull();
    expect(tryMove({ x: 0, y: 0 }, 'up', { x: 50, y: 50 })).toBeNull();
    const edge = RING_SIZE - BODY_SIZE;
    expect(tryMove({ x: edge, y: edge }, 'right', { x: 20, y: 20 })).toBeNull();
    expect(tryMove({ x: edge, y: edge }, 'down', { x: 20, y: 20 })).toBeNull();
  });
  it('blocks movement into opponent body', () => {
    // Opponent at (51, 50); trying to move right from (50,50) would overlap
    const result = tryMove({ x: 49, y: 50 }, 'right', { x: 50, y: 50 });
    expect(result).toBeNull();
  });
});

describe('punch', () => {
  it('extends arm and sets cooldowns', () => {
    const state = createInitialState();
    const next = punch(state, 'player');
    expect(next.player.armLength).toBe(3);
    expect(next.player.punchTimer).toBe(PUNCH_DURATION_MS);
    expect(next.player.punchCooldown).toBe(PUNCH_INTERVAL_MS);
  });

  it('misses when opponent is out of arm range', () => {
    const state = createInitialState(); // player at x=20, ai at x=77 (far apart)
    const next = punch(state, 'player');
    expect(next.ai.hp).toBe(10); // no damage
  });

  it('hits and deducts HP when in range', () => {
    const state = createInitialState();
    // Place AI right next to player's arm reach
    const closeState = {
      ...state,
      player: { ...state.player, pos: { x: 10, y: 49 } },
      ai:     { ...state.ai,    pos: { x: 13, y: 49 } },
    };
    const next = punch(closeState, 'player');
    expect(next.ai.hp).toBe(9);
  });

  it('sets game status to player_won when AI hp reaches 0', () => {
    const state = createInitialState();
    const closeState = {
      ...state,
      player: { ...state.player, pos: { x: 10, y: 49 } },
      ai:     { ...state.ai,    pos: { x: 13, y: 49 }, hp: 1 },
    };
    const next = punch(closeState, 'player');
    expect(next.status).toBe('player_won');
  });
});

describe('tickTimers', () => {
  it('decrements cooldowns by dt', () => {
    const state = {
      ...createInitialState(),
      player: { ...createInitialState().player, punchCooldown: 500, moveCooldown: 300 },
    };
    const next = tickTimers(state, 100);
    expect(next.player.punchCooldown).toBe(400);
    expect(next.player.moveCooldown).toBe(200);
  });

  it('clamps cooldowns at 0', () => {
    const state = {
      ...createInitialState(),
      player: { ...createInitialState().player, punchCooldown: 50, moveCooldown: 10 },
    };
    const next = tickTimers(state, 200);
    expect(next.player.punchCooldown).toBe(0);
    expect(next.player.moveCooldown).toBe(0);
  });

  it('retracts arm when punchTimer expires', () => {
    const state = {
      ...createInitialState(),
      player: { ...createInitialState().player, armLength: 3, punchTimer: 50 },
    };
    const next = tickTimers(state, 100);
    expect(next.player.punchTimer).toBe(0);
    expect(next.player.armLength).toBe(1);
  });

  it('keeps arm extended while punchTimer is active', () => {
    const state = {
      ...createInitialState(),
      player: { ...createInitialState().player, armLength: 3, punchTimer: 200 },
    };
    const next = tickTimers(state, 100);
    expect(next.player.punchTimer).toBe(100);
    expect(next.player.armLength).toBe(3);
  });
});
