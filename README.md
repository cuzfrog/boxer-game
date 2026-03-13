# 🥊 Boxer Game

A browser-based 2D boxing game built with React, TypeScript, and Vite. Fight against an AI opponent in a 100×100 tile ring using keyboard controls.

## Gameplay

- You control the **blue boxer**; the **red boxer** is controlled by the AI.
- Both boxers start with **10 HP**. The first to reach 0 loses.
- Boxers always **face each other**. A punch extends your arm 3 tiles in that direction.
- A punch lands when the extended arm overlaps the opponent's 2×2 body, dealing **1 HP** damage and knocking the opponent backward.
- You cannot walk into the opponent's body tiles.

### Controls

| Action | Keys |
|--------|------|
| Move up | `W` / `↑` |
| Move down | `S` / `↓` |
| Move left | `A` / `←` |
| Move right | `D` / `→` |
| Punch | `Space` |

### Mechanics

| Rule | Value |
|------|-------|
| Ring size | 100 × 100 tiles |
| Boxer body | 2 × 2 tiles |
| Max arm reach (punch) | 3 tiles |
| Move speed | 2 tiles / second |
| Punch cooldown | 1 second |
| Arm retract delay | 300 ms |
| Starting HP | 10 |

## Project Structure

```
src/
  game/
    types.ts      – Shared types (GameState, Boxer, Position, Direction)
    logic.ts      – Pure game logic: movement, collision, punching, knockback, timers
    ai.ts         – AI logic: chases the player and punches when in range
  __tests__/
    logic.test.ts – Unit tests for game logic (23 tests)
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
