import { useEffect, useRef, useState, useCallback } from 'react';
import type { GameState, Position, Boxer } from './game/types';
import {
  createInitialState, getBodyTiles, getArmTiles, getFacing,
  tickTimers, punch, tryMove,
  RING_SIZE, MOVE_INTERVAL_MS,
} from './game/logic';
import { aiTick } from './game/ai';

const TILE = 7;                        // px per tile
const CANVAS_SIZE = RING_SIZE * TILE;  // 700 px

const KEY_TO_DIR: Record<string, 'up' | 'down' | 'left' | 'right'> = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  KeyW: 'up',    KeyS: 'down',      KeyA: 'left',      KeyD: 'right',
};

// ── renderer ─────────────────────────────────────────────────────────────────

function drawBoxer(
  ctx: CanvasRenderingContext2D,
  boxer: Boxer,
  opponentPos: Position,
  bodyColor: string,
  armColor: string,
) {
  const facing = getFacing(boxer.pos, opponentPos);
  const arm    = getArmTiles(boxer.pos, facing, boxer.armLength);
  const body   = getBodyTiles(boxer.pos);

  ctx.fillStyle = armColor;
  for (const t of arm)  ctx.fillRect(t.x * TILE, t.y * TILE, TILE - 1, TILE - 1);

  ctx.fillStyle = bodyColor;
  for (const t of body) ctx.fillRect(t.x * TILE, t.y * TILE, TILE - 1, TILE - 1);
}

function renderFrame(ctx: CanvasRenderingContext2D, state: GameState) {
  // Ring floor
  ctx.fillStyle = '#d4b896';
  ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

  // Rope guides (decorative grid lines)
  ctx.strokeStyle = 'rgba(0,0,0,0.08)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    const v = (CANVAS_SIZE * i) / 4;
    ctx.beginPath(); ctx.moveTo(v, 0); ctx.lineTo(v, CANVAS_SIZE); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, v); ctx.lineTo(CANVAS_SIZE, v); ctx.stroke();
  }

  // Border (ring ropes)
  ctx.strokeStyle = '#8B4513';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, CANVAS_SIZE - 4, CANVAS_SIZE - 4);

  drawBoxer(ctx, state.player, state.ai.pos,     '#1565C0', '#64B5F6');
  drawBoxer(ctx, state.ai,     state.player.pos,  '#B71C1C', '#EF9A9A');
}

// ── component ─────────────────────────────────────────────────────────────────

export default function App() {
  const canvasRef  = useRef<HTMLCanvasElement>(null);
  const stateRef   = useRef<GameState>(createInitialState());
  const keysRef    = useRef<Set<string>>(new Set());
  const lastTsRef  = useRef<number>(0);
  const rafRef     = useRef<number>(0);

  // Only used to trigger UI re-render on status/HP change
  const [snap, setSnap] = useState<GameState>(stateRef.current);

  // ── game loop ──────────────────────────────────────────────────────────────
  const loopRef = useRef<(ts: number) => void>(() => {});

  loopRef.current = useCallback((ts: number) => {
    const dt = lastTsRef.current === 0 ? 16 : Math.min(ts - lastTsRef.current, 100);
    lastTsRef.current = ts;

    let s = tickTimers(stateRef.current, dt);

    // Player move (one direction key, highest priority wins)
    if (s.player.moveCooldown <= 0) {
      for (const [code, dir] of Object.entries(KEY_TO_DIR)) {
        if (keysRef.current.has(code)) {
          const newPos = tryMove(s.player.pos, dir, s.ai.pos);
          if (newPos) s = { ...s, player: { ...s.player, pos: newPos, moveCooldown: MOVE_INTERVAL_MS } };
          break;
        }
      }
    }

    // Player punch
    if (keysRef.current.has('Space') && s.player.punchCooldown <= 0) {
      s = punch(s, 'player');
    }

    // AI
    s = aiTick(s);

    stateRef.current = s;

    // Render canvas
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) renderFrame(ctx, s);
    }

    // Update UI if HP or status changed
    if (
      s.player.hp !== snap.player.hp ||
      s.ai.hp     !== snap.ai.hp     ||
      s.status    !== snap.status
    ) {
      setSnap({ ...s });
    }

    if (s.status === 'playing') {
      rafRef.current = requestAnimationFrame(ts => loopRef.current(ts));
    }
  }, [snap]);

  // ── start / restart ────────────────────────────────────────────────────────
  const startLoop = useCallback(() => {
    lastTsRef.current = 0;
    cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(ts => loopRef.current(ts));
  }, []);

  // ── keyboard ───────────────────────────────────────────────────────────────
  useEffect(() => {
    const down = (e: KeyboardEvent) => { keysRef.current.add(e.code); e.preventDefault(); };
    const up   = (e: KeyboardEvent) => { keysRef.current.delete(e.code); };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup',   up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, []);

  // ── mount ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    startLoop();
    return () => cancelAnimationFrame(rafRef.current);
  }, [startLoop]);

  const restart = () => {
    stateRef.current = createInitialState();
    setSnap(stateRef.current);
    startLoop();
  };

  const { player, ai, status } = snap;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: 12, fontFamily: 'sans-serif', background: '#1a1a2e', minHeight: '100vh', color: '#eee' }}>
      <h1 style={{ margin: '0 0 8px', letterSpacing: 2 }}>🥊 BOXER GAME</h1>

      {/* HP bars */}
      <div style={{ display: 'flex', gap: 40, marginBottom: 8, width: CANVAS_SIZE, justifyContent: 'space-between' }}>
        <HpBar label="You" hp={player.hp} color="#64B5F6" />
        <HpBar label="AI"  hp={ai.hp}     color="#EF9A9A" />
      </div>

      <canvas
        ref={canvasRef}
        width={CANVAS_SIZE}
        height={CANVAS_SIZE}
        style={{ border: '3px solid #8B4513', display: 'block' }}
      />

      {status !== 'playing' && (
        <div style={{ marginTop: 16, textAlign: 'center' }}>
          <h2 style={{ margin: '0 0 12px' }}>
            {status === 'player_won' ? '🏆 You Win!' : '💀 AI Wins!'}
          </h2>
          <button
            onClick={restart}
            style={{ padding: '8px 28px', fontSize: 16, cursor: 'pointer', borderRadius: 6, border: 'none', background: '#64B5F6', color: '#000', fontWeight: 'bold' }}
          >
            Play Again
          </button>
        </div>
      )}

      <div style={{ marginTop: 10, color: '#aaa', fontSize: 13 }}>
        Move: <kbd>W A S D</kbd> / <kbd>↑ ← ↓ →</kbd> &nbsp;|&nbsp; Punch: <kbd>Space</kbd>
      </div>
    </div>
  );
}

function HpBar({ label, hp, color }: { label: string; hp: number; color: string }) {
  return (
    <div style={{ flex: 1 }}>
      <div style={{ marginBottom: 3, fontSize: 13 }}>{label}: {hp}/10</div>
      <div style={{ background: '#333', borderRadius: 4, height: 10, overflow: 'hidden' }}>
        <div style={{ width: `${hp * 10}%`, height: '100%', background: color, transition: 'width 0.15s' }} />
      </div>
    </div>
  );
}
