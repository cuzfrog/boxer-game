import { useEffect, useRef, useState, useCallback } from 'react';
import type { GameState, Difficulty } from './game/types';
import {
  createInitialState, getBodyTiles, getArmTiles,
  tickTimers, punch, tryMove, RING_SIZE, DIFFICULTY_SETTINGS,
} from './game/logic';
import { aiTick } from './game/ai';

const TILE = 26;                       // px per tile — 25×26=650px canvas fits on typical monitor
const CANVAS_SIZE = RING_SIZE * TILE;  // 700 px

const KEY_TO_DIR: Record<string, 'up' | 'down' | 'left' | 'right'> = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  KeyW: 'up',    KeyS: 'down',      KeyA: 'left',      KeyD: 'right',
};

// ── renderer ─────────────────────────────────────────────────────────────────

function drawBoxer(
  ctx: CanvasRenderingContext2D,
  boxer: GameState['player'],
  bodyColor: string,
  armColor: string,
) {

  ctx.fillStyle = armColor;
  for (const ai of [0, 1] as const) {
    for (const t of getArmTiles(boxer.pos, boxer.facing, ai, boxer.arms[ai].length)) {
      ctx.fillRect(t.x * TILE, t.y * TILE, TILE - 2, TILE - 2);
    }
  }

  ctx.fillStyle = bodyColor;
  for (const t of getBodyTiles(boxer.pos)) {
    ctx.fillRect(t.x * TILE, t.y * TILE, TILE - 2, TILE - 2);
  }
}

function renderFrame(ctx: CanvasRenderingContext2D, state: GameState) {
  ctx.fillStyle = '#d4b896';
  ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

  // Decorative grid
  ctx.strokeStyle = 'rgba(0,0,0,0.08)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    const v = (CANVAS_SIZE * i) / 4;
    ctx.beginPath(); ctx.moveTo(v, 0); ctx.lineTo(v, CANVAS_SIZE); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, v); ctx.lineTo(CANVAS_SIZE, v); ctx.stroke();
  }

  // Ring border
  ctx.strokeStyle = '#8B4513';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, CANVAS_SIZE - 4, CANVAS_SIZE - 4);

  drawBoxer(ctx, state.player, '#1565C0', '#64B5F6');
  drawBoxer(ctx, state.ai,     '#B71C1C', '#EF9A9A');
}

// ── component ─────────────────────────────────────────────────────────────────

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef  = useRef<GameState>(createInitialState());
  const keysRef   = useRef<Set<string>>(new Set());
  const lastTsRef = useRef<number>(0);
  const rafRef    = useRef<number>(0);

  const [snap, setSnap]           = useState<GameState>(stateRef.current);
  const [difficulty, setDifficulty] = useState<Difficulty>('normal');

  // ── game loop ──────────────────────────────────────────────────────────────
  const loopRef = useRef<(ts: number) => void>(() => {});

  loopRef.current = useCallback((ts: number) => {
    const dt = lastTsRef.current === 0 ? 16 : Math.min(ts - lastTsRef.current, 100);
    lastTsRef.current = ts;

    let s = tickTimers(stateRef.current, dt);
    const settings = DIFFICULTY_SETTINGS[s.difficulty];

    // Player move
    if (s.player.moveCooldown <= 0) {
      for (const [code, dir] of Object.entries(KEY_TO_DIR)) {
        if (keysRef.current.has(code)) {
          const newPos = tryMove(s.player.pos, dir, s.player.facing, s.ai.pos);
          if (newPos) s = { ...s, player: { ...s.player, pos: newPos, moveCooldown: settings.playerMoveMs } };
          break;
        }
      }
    }

    // Player punch: J = arm0 (screen-left), K = arm1 (screen-right) — right hand
    if (keysRef.current.has('KeyJ')) s = punch(s, 'player', 0);
    if (keysRef.current.has('KeyK')) s = punch(s, 'player', 1);

    // AI
    s = aiTick(s);

    stateRef.current = s;

    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) renderFrame(ctx, s);
    }

    if (
      s.player.hp !== snap.player.hp || s.ai.hp !== snap.ai.hp ||
      s.status !== snap.status ||
      (s.player.stunTimer > 0) !== (snap.player.stunTimer > 0) ||
      (s.ai.stunTimer > 0) !== (snap.ai.stunTimer > 0)
    ) {
      setSnap({ ...s });
    }

    if (s.status === 'playing') {
      rafRef.current = requestAnimationFrame(ts => loopRef.current(ts));
    }
  }, [snap]);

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

  useEffect(() => { startLoop(); return () => cancelAnimationFrame(rafRef.current); }, [startLoop]);

  const restart = (diff: Difficulty = difficulty) => {
    stateRef.current = createInitialState(diff);
    setSnap(stateRef.current);
    startLoop();
  };

  const handleDifficultyChange = (d: Difficulty) => {
    setDifficulty(d);
    restart(d);
  };

  const { player, ai, status } = snap;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: 12, fontFamily: 'sans-serif', background: '#1a1a2e', minHeight: '100vh', color: '#eee' }}>
      <h1 style={{ margin: '0 0 8px', letterSpacing: 2 }}>🥊 BOXER GAME</h1>

      {/* Difficulty selector */}
      <div style={{ marginBottom: 8, fontSize: 13, display: 'flex', gap: 8, alignItems: 'center' }}>
        <span>Difficulty:</span>
        {(['easy', 'normal', 'hard'] as Difficulty[]).map(d => (
          <button
            key={d}
            onClick={() => handleDifficultyChange(d)}
            style={{
              padding: '3px 12px', borderRadius: 4, border: 'none', cursor: 'pointer', fontWeight: 'bold',
              background: difficulty === d ? '#64B5F6' : '#333',
              color: difficulty === d ? '#000' : '#eee',
            }}
          >
            {d.charAt(0).toUpperCase() + d.slice(1)}
          </button>
        ))}
      </div>

      {/* HP bars */}
      <div style={{ display: 'flex', gap: 40, marginBottom: 8, width: CANVAS_SIZE, justifyContent: 'space-between' }}>
        <HpBar label="You (blue)" hp={player.hp} stunned={player.stunTimer > 0} color="#64B5F6" />
        <HpBar label="AI (red)"   hp={ai.hp}     stunned={ai.stunTimer > 0}     color="#EF9A9A" />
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
            onClick={() => restart()}
            style={{ padding: '8px 28px', fontSize: 16, cursor: 'pointer', borderRadius: 6, border: 'none', background: '#64B5F6', color: '#000', fontWeight: 'bold' }}
          >
            Play Again
          </button>
        </div>
      )}

      <div style={{ marginTop: 10, color: '#aaa', fontSize: 13 }}>
        Move: <kbd>W A S D</kbd> &nbsp;|&nbsp; Left arm: <kbd>J</kbd> &nbsp;|&nbsp; Right arm: <kbd>K</kbd>
      </div>
    </div>
  );
}

function HpBar({ label, hp, stunned, color }: { label: string; hp: number; stunned: boolean; color: string }) {
  return (
    <div style={{ flex: 1 }}>
      <div style={{ marginBottom: 3, fontSize: 13 }}>
        {label}: {hp}/10 {stunned && <span style={{ color: '#FFD700', fontSize: 11 }}>★ STUNNED</span>}
      </div>
      <div style={{ background: '#333', borderRadius: 4, height: 10, overflow: 'hidden' }}>
        <div style={{ width: `${hp * 10}%`, height: '100%', background: color, transition: 'width 0.15s' }} />
      </div>
    </div>
  );
}
