# 🥊 Boxer Game

A browser-based 2D boxing game built with React, TypeScript, and Vite. Fight against an AI opponent in a 25×25 tile ring using keyboard controls.

## Gameplay

- You control the **blue boxer** (starts at the bottom, facing up); the **red boxer** is the AI.
- Both boxers start with **10 HP**. The first to reach 0 loses.
- Boxers always **face each other**. Each boxer has **two arms**, one on each side, that extend **diagonally** from the front corners of the body.
- Throw a punch to extend an arm 3 tiles diagonally. Only **one arm can be extended at a time**.
- A punch lands when the extended arm overlaps the opponent's 2×2 body, dealing **1 HP** damage and knocking the opponent backward.
- You cannot walk into the opponent's body tiles.

### Controls

| Action | Keys |
|--------|------|
| Move up | `W` |
| Move down | `S` |
| Move left | `A` |
| Move right | `D` |
| Punch left arm | `J` (right hand index) |
| Punch right arm | `K` (right hand middle) |

Left hand on WASD for movement, right hand on J/K for punching — designed for comfortable two-handed play.

### Mechanics

| Rule | Value |
|------|-------|
| Ring size | 25 × 25 tiles |
| Boxer body | 2 × 2 tiles |
| Arm reach (punch) | 3 tiles (diagonal) |
| Max move speed | 2 tiles / second |
| Punch cooldown (normal) | 700 ms |
| Arm retract delay | 300 ms |
| Starting HP | 10 |
| Stun on hit | 50% chance, 100–500 ms |

### Difficulty Levels

Select difficulty before or during the game. Switching difficulty restarts the match.

| Difficulty | Player move | Player punch | AI move | AI punch |
|-----------|------------|-------------|---------|---------|
| Easy   | 300 ms | 500 ms  | 900 ms | 2000 ms |
| Normal | 400 ms | 700 ms  | 600 ms | 1400 ms |
| Hard   | 500 ms | 1000 ms | 400 ms | 900 ms  |

*(Lower interval = faster action — Easy gives the player a clear speed and punch-rate advantage; Hard gives those advantages to the AI.)*

## Project Structure

```
src/
  game/
    types.ts      – Shared types (GameState, Boxer, Arm, Position, Direction, Difficulty)
    logic.ts      – Pure game logic: movement, collision, diagonal arm geometry, punching, timers
    ai.ts         – AI logic: chases the player and punches when in range
  __tests__/
    logic.test.ts – Unit tests for game logic (34 tests)
  App.tsx         – React component: game loop, canvas renderer, keyboard input, HUD
```

## Getting Started

**Prerequisites:** Node.js 22+

```bash
# Set environment variables (if using the provided script)
. ./setenv

# Install dependencies
npm install

# Start the development server
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

## Available Scripts

```bash
npm run dev      # Start dev server with hot reload
npm run build    # Type-check and build for production
npm run preview  # Preview the production build locally
npm test         # Run unit tests
npm run lint     # Run ESLint
```

## Tech Stack

- **React 19** – UI and game loop via `requestAnimationFrame`
- **TypeScript** – Strict type safety throughout
- **Vite 8** – Dev server and production bundler
- **Vitest** – Unit testing for game logic
- **HTML Canvas API** – Tile-based rendering
