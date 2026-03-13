import { describe, it, expect } from 'vitest';
import {
  getBodyTiles, getFacing, getArmTiles, tilesOverlap,
  tryMove, punch, tickTimers, createInitialState,
  RING_SIZE, BODY_SIZE, PUNCH_DURATION_MS, DIFFICULTY_SETTINGS,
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
    expect(getFacing({ x: 5, y: 10 }, { x: 20, y: 10 })).toBe('right');
  });
  it('faces left when opponent is to the left', () => {
    expect(getFacing({ x: 20, y: 10 }, { x: 5, y: 10 })).toBe('left');
  });
  it('faces down when opponent is below', () => {
    expect(getFacing({ x: 10, y: 2 }, { x: 10, y: 20 })).toBe('down');
  });
  it('faces up when opponent is above', () => {
    expect(getFacing({ x: 11, y: 21 }, { x: 11, y: 2 })).toBe('up');
  });
  it('uses horizontal axis when distances are equal', () => {
    expect(getFacing({ x: 0, y: 0 }, { x: 5, y: 5 })).toBe('right');
  });
});

describe('getArmTiles', () => {
  it('arm0 facing up: diagonal connection then straight up at col pos.x-1', () => {
    expect(getArmTiles({ x: 10, y: 10 }, 'up', 0, 3)).toEqual([
      { x: 9, y: 9 }, { x: 9, y: 8 }, { x: 9, y: 7 },
    ]);
  });
  it('arm1 facing up: diagonal connection then straight up at col pos.x+2', () => {
    expect(getArmTiles({ x: 10, y: 10 }, 'up', 1, 3)).toEqual([
      { x: 12, y: 9 }, { x: 12, y: 8 }, { x: 12, y: 7 },
    ]);
  });
  it('arm0 facing down: diagonal connection then straight down at col pos.x-1', () => {
    expect(getArmTiles({ x: 10, y: 10 }, 'down', 0, 3)).toEqual([
      { x: 9, y: 12 }, { x: 9, y: 13 }, { x: 9, y: 14 },
    ]);
  });
  it('arm1 facing down: diagonal connection then straight down at col pos.x+2', () => {
    expect(getArmTiles({ x: 10, y: 10 }, 'down', 1, 2)).toEqual([
      { x: 12, y: 12 }, { x: 12, y: 13 },
    ]);
  });
  it('returns empty array when length is 0', () => {
    expect(getArmTiles({ x: 10, y: 10 }, 'up', 0, 0)).toEqual([]);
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
  // Player (facing up) at y=20, AI (facing down) at y=2 — far apart, movement is free
  it('allows horizontal movement within own half', () => {
    expect(tryMove({ x: 10, y: 20 }, 'right', 'up',   { x: 10, y: 2 })).toEqual({ x: 11, y: 20 });
    expect(tryMove({ x: 10, y: 4  }, 'right', 'down', { x: 10, y: 20 })).toEqual({ x: 11, y: 4 });
  });
  it('blocks movement outside ring edges', () => {
    expect(tryMove({ x: 0,  y: 20 }, 'left',  'up',   { x: 10, y: 2 })).toBeNull();
    expect(tryMove({ x: 5,  y: 0  }, 'up',    'down',  { x: 10, y: 20 })).toBeNull();
  });
  it('blocks movement at ring top/bottom walls', () => {
    const edge = RING_SIZE - BODY_SIZE; // 23
    expect(tryMove({ x: 5, y: edge }, 'down', 'up',   { x: 10, y: 2 })).toBeNull();
    expect(tryMove({ x: 5, y: 0   }, 'up',   'down',  { x: 10, y: 20 })).toBeNull();
  });
  it('blocks player from moving into footprint row overlap with AI', () => {
    // Player at y=17, AI at y=2. AI footprint rows: {2,3,4}. Player footprint if moving up to y=16: {15,16,17}. No overlap.
    // Move to y=13: footprint {12,13,14}. No overlap with {2,3,4}. Fine.
    // Put AI at y=10: AI footprint {10,11,12}. Player at y=17, moving up to y=16: footprint {15,16,17}. Fine.
    // Player at y=15: footprint {14,15,16}. AI footprint {10,11,12}. No overlap. Fine.
    // Player at y=14: footprint {13,14,15}. AI footprint {10,11,12}. No overlap. Fine.
    // Player at y=13: footprint {12,13,14}. AI footprint {10,11,12}. Overlap at 12! Blocked.
    expect(tryMove({ x: 5, y: 14 }, 'up', 'up', { x: 5, y: 10 })).toBeNull();
  });
  it('allows player at minimum legal distance from AI', () => {
    // Player at y=14 — footprint {13,14,15}. No overlap with AI at y=10 footprint {10,11,12}.
    expect(tryMove({ x: 5, y: 15 }, 'left', 'up', { x: 10, y: 10 })).toEqual({ x: 4, y: 15 });
  });
  it('blocks AI from moving into footprint row overlap with player', () => {
    // AI at y=10 trying to move down: would be y=11, footprint {11,12,13}. Player at y=15: footprint {14,15,16}. No overlap.
    // AI at y=11: footprint {11,12,13}. Player at y=15: footprint {14,15,16}. No overlap.
    // AI at y=12: footprint {12,13,14}. Player at y=15: footprint {14,15,16}. Overlap at 14! Blocked.
    expect(tryMove({ x: 5, y: 11 }, 'down', 'down', { x: 5, y: 15 })).toBeNull();
  });
});

describe('punch', () => {
  it('extends arm and sets cooldowns', () => {
    const state = createInitialState();
    const next  = punch(state, 'player', 0);
    expect(next.player.arms[0].length).toBe(3);
    expect(next.player.arms[0].punchTimer).toBe(PUNCH_DURATION_MS);
    expect(next.player.arms[0].punchCooldown).toBe(DIFFICULTY_SETTINGS.normal.playerPunchMs);
  });

  it('misses when opponent is out of arm range', () => {
    const state = createInitialState(); // player at y=21, ai at y=2 – far apart
    const next  = punch(state, 'player', 0);
    expect(next.ai.hp).toBe(10);
  });

  it('hits and deducts HP when arm overlaps opponent', () => {
    // Player at (11,21) facing UP. arm0 (col 10): (10,20),(10,19),(10,18).
    // AI body at (9,18): tiles (9,18),(10,18),(9,19),(10,19). Overlap at (10,18) and (10,19).
    const state = createInitialState();
    const close = { ...state, ai: { ...state.ai, pos: { x: 9, y: 18 } } };
    const next = punch(close, 'player', 0);
    expect(next.ai.hp).toBe(9);
  });

  it('blocks punch if arm is on cooldown', () => {
    const state = createInitialState();
    const withCooldown = {
      ...state,
      player: { ...state.player, arms: [{ length: 1, punchCooldown: 500, punchTimer: 0 }, state.player.arms[1]] as [typeof state.player.arms[0], typeof state.player.arms[1]],
      },
    };
    expect(punch(withCooldown, 'player', 0)).toBe(withCooldown);
  });

  it('blocks arm1 punch if arm0 is still extended', () => {
    const state = createInitialState();
    const withArm0Extended = {
      ...state,
      player: {
        ...state.player,
        arms: [{ length: 3, punchCooldown: 0, punchTimer: 200 }, state.player.arms[1]] as [typeof state.player.arms[0], typeof state.player.arms[1]],
      },
    };
    expect(punch(withArm0Extended, 'player', 1)).toBe(withArm0Extended);
  });

  it('blocks punch when stunned', () => {
    const state = createInitialState();
    const stunned = { ...state, player: { ...state.player, stunTimer: 200 } };
    expect(punch(stunned, 'player', 0)).toBe(stunned);
  });

  it('may apply stun to defender on hit', () => {
    // Run many times; expect stun to appear sometimes (50% chance)
    const state = createInitialState();
    const close = { ...state, ai: { ...state.ai, pos: { x: 9, y: 18 } } };
    const results = Array.from({ length: 40 }, () => punch(close, 'player', 0));
    const stunned = results.filter(r => r.ai.stunTimer > 0);
    const unstunned = results.filter(r => r.ai.stunTimer === 0);
    expect(stunned.length).toBeGreaterThan(0);
    expect(unstunned.length).toBeGreaterThan(0);
  });

  it('stun duration is between 100 and 500 ms', () => {
    const state = createInitialState();
    const close = { ...state, ai: { ...state.ai, pos: { x: 9, y: 18 } } };
    for (let i = 0; i < 20; i++) {
      const next = punch(close, 'player', 0);
      if (next.ai.stunTimer > 0) {
        expect(next.ai.stunTimer).toBeGreaterThanOrEqual(100);
        expect(next.ai.stunTimer).toBeLessThanOrEqual(500);
      }
    }
  });
  it('sets game status to player_won when AI hp reaches 0', () => {
    // Same hit geometry: arm0 (col 10) hits AI at (9,18)
    const state = createInitialState();
    const close = {
      ...state,
      ai: { ...state.ai, pos: { x: 9, y: 18 }, hp: 1 },
    };
    const next = punch(close, 'player', 0);
    expect(next.status).toBe('player_won');
  });
});

describe('tickTimers', () => {
  it('decrements stunTimer by dt and clamps at 0', () => {
    const base = createInitialState();
    const state = { ...base, player: { ...base.player, stunTimer: 250 } };
    expect(tickTimers(state, 100).player.stunTimer).toBe(150);
    expect(tickTimers(state, 300).player.stunTimer).toBe(0);
  });

  it('decrements moveCooldown and arm punchCooldown by dt', () => {
    const state = {
      ...createInitialState(),
      player: {
        ...createInitialState().player,
        moveCooldown: 400,
        arms: [
          { length: 1, punchCooldown: 800, punchTimer: 0 },
          { length: 1, punchCooldown: 600, punchTimer: 0 },
        ] as [typeof createInitialState.prototype, typeof createInitialState.prototype],
      },
    };
    const next = tickTimers(state as ReturnType<typeof createInitialState>, 100);
    expect(next.player.moveCooldown).toBe(300);
    expect(next.player.arms[0].punchCooldown).toBe(700);
    expect(next.player.arms[1].punchCooldown).toBe(500);
  });

  it('clamps cooldowns at 0', () => {
    const base = createInitialState();
    const state = {
      ...base,
      player: { ...base.player, moveCooldown: 50, arms: [{ length: 1, punchCooldown: 30, punchTimer: 0 }, { length: 1, punchCooldown: 0, punchTimer: 0 }] as [typeof base.player.arms[0], typeof base.player.arms[1]] },
    };
    const next = tickTimers(state, 200);
    expect(next.player.moveCooldown).toBe(0);
    expect(next.player.arms[0].punchCooldown).toBe(0);
  });

  it('retracts arm when punchTimer expires', () => {
    const base = createInitialState();
    const state = {
      ...base,
      player: { ...base.player, arms: [{ length: 3, punchCooldown: 0, punchTimer: 50 }, base.player.arms[1]] as [typeof base.player.arms[0], typeof base.player.arms[1]] },
    };
    const next = tickTimers(state, 100);
    expect(next.player.arms[0].punchTimer).toBe(0);
    expect(next.player.arms[0].length).toBe(1);
  });

  it('keeps arm extended while punchTimer is active', () => {
    const base = createInitialState();
    const state = {
      ...base,
      player: { ...base.player, arms: [{ length: 3, punchCooldown: 0, punchTimer: 200 }, base.player.arms[1]] as [typeof base.player.arms[0], typeof base.player.arms[1]] },
    };
    const next = tickTimers(state, 100);
    expect(next.player.arms[0].punchTimer).toBe(100);
    expect(next.player.arms[0].length).toBe(3);
  });
});

describe('createInitialState', () => {
  it('places player at bottom and AI at top', () => {
    const state = createInitialState();
    expect(state.player.pos.y).toBeGreaterThan(state.ai.pos.y);
  });

  it('respects difficulty setting', () => {
    expect(createInitialState('easy').difficulty).toBe('easy');
    expect(createInitialState('hard').difficulty).toBe('hard');
  });

  it('both boxers start with full HP and retracted arms', () => {
    const { player, ai } = createInitialState();
    for (const boxer of [player, ai]) {
      expect(boxer.hp).toBe(10);
      expect(boxer.arms[0].length).toBe(1);
      expect(boxer.arms[1].length).toBe(1);
    }
  });
});

describe('DIFFICULTY_SETTINGS', () => {
  it('easy gives player faster move/punch than AI', () => {
    const e = DIFFICULTY_SETTINGS.easy;
    expect(e.playerMoveMs).toBeLessThan(e.aiMoveMs);
    expect(e.playerPunchMs).toBeLessThan(e.aiPunchMs);
  });
  it('hard gives AI faster move/punch than player', () => {
    const h = DIFFICULTY_SETTINGS.hard;
    expect(h.aiMoveMs).toBeLessThan(h.playerMoveMs);
    expect(h.aiPunchMs).toBeLessThan(h.playerPunchMs);
  });
});
