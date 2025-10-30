import { useEffect, useRef, useState } from 'react';

type RunnerGameProps = {
  onGameOver?: (score: number) => void;
  onScore?: (score: number) => void;
};

// Simple endless runner: press Space/Click to jump over obstacles.
export function RunnerGame({ onGameOver, onScore }: RunnerGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const canvasEl = canvas as HTMLCanvasElement;
    const ctx = canvasEl.getContext('2d');
    if (!ctx) return;
    const context = ctx as CanvasRenderingContext2D;

    let animationId = 0;
    let rafTime = 0;
    let lastTime = 0;
    let velocityY = 0;
    let playerY = 0;
    const gravity = 0.9;
    const jumpStrength = -14;
    const groundY = 140;
    const playerX = 30;
    const playerSize = 24;
    // Parallax
    let starsOffset = 0;
    let groundOffset = 0;
    // Entities
    type Obstacle = { x: number; w: number; h: number };
    type Coin = { x: number; y: number; r: number; collected: boolean };
    let obstacles: Obstacle[] = [];
    let coins: Coin[] = [];
    // Shield
    let shieldActive = false;
    let shieldTimer = 0; // ms
    // Speed/score
    let speed = 3;
    let localScore = 0;
    let gameOver = false;

    // Helpers in scope
    function spawnShield() {
      const sx = 360 + Math.random() * 100;
      const sy = groundY + playerSize - 60 - Math.random() * 30;
      coins.push({ x: sx, y: sy, r: 8, collected: false });
    }

    function maybeSpawnCoins() {
      if (Math.random() < 0.5) {
        const baseX = 340 + Math.random() * 80;
        const baseY = groundY + playerSize - 40 - Math.random() * 30;
        coins = new Array(5).fill(0).map((_, i) => ({
          x: baseX + i * 20,
          y: baseY - Math.sin((i / 5) * Math.PI) * 10,
          r: 4,
          collected: false,
        }));
      }
    }

    function generateObstacleWave(): Array<{ x: number; w: number; h: number }> {
      const wave: Array<{ x: number; w: number; h: number }> = [];
      const startX = 320 + Math.random() * 120;
      const count = 1 + Math.floor(Math.random() * 2);
      for (let i = 0; i < count; i++) {
        const w = 14 + Math.floor(Math.random() * 18);
        const h = 18 + Math.floor(Math.random() * 24);
        const gap = 80 + Math.random() * 60;
        wave.push({ x: startX + i * gap, w, h });
      }
      if (Math.random() < 0.15) spawnShield();
      setScore((s) => {
        const ns = s + 1;
        onScore?.(ns);
        return ns;
      });
      return wave;
    }

    function reset() {
      velocityY = 0;
      playerY = groundY - playerSize;
      speed = 3;
      localScore = 0;
      gameOver = false;
      setScore(0);
      onScore?.(0);
      starsOffset = 0;
      groundOffset = 0;
      shieldActive = false;
      shieldTimer = 0;
      obstacles = generateObstacleWave();
      coins = [];
    }

    function jump() {
      if (!isRunning) return;
      if (playerY >= groundY - playerSize - 1) {
        velocityY = jumpStrength;
      }
    }

    function handlePointer() {
      if (!isRunning) return;
      jump();
    }

    function handleKey(e: KeyboardEvent) {
      if (e.code === 'Space') {
        e.preventDefault();
        if (!isRunning) return;
        jump();
      }
    }

    function drawBackground() {
      // Sky
      context.fillStyle = '#0b1020';
      context.fillRect(0, 0, canvasEl.width, canvasEl.height);
      // Parallax stars
      starsOffset = (starsOffset + speed * 0.2) % 32;
      context.fillStyle = '#1f2a44';
      for (let x = -starsOffset; x < canvasEl.width; x += 32) {
        for (let y = 8; y < groundY - 8; y += 24) {
          context.fillRect(x, y, 2, 2);
        }
      }
      // Ground stripe
      groundOffset = (groundOffset + speed) % 16;
      context.fillStyle = '#111827';
      context.fillRect(0, groundY + playerSize, canvasEl.width, canvasEl.height - (groundY + playerSize));
      context.fillStyle = '#1e293b';
      for (let x = -groundOffset; x < canvasEl.width; x += 16) {
        context.fillRect(x, groundY + playerSize, 8, 6);
      }
    }

    function drawPlayer() {
      context.fillStyle = '#60a5fa';
      context.fillRect(playerX, playerY, playerSize, playerSize);
      if (shieldActive) {
        context.strokeStyle = '#34d399';
        context.lineWidth = 2;
        context.beginPath();
        context.arc(playerX + playerSize / 2, playerY + playerSize / 2, playerSize, 0, Math.PI * 2);
        context.stroke();
      }
    }

    function drawObstaclesAndCoins() {
      // Obstacles
      context.fillStyle = '#f59e0b';
      obstacles.forEach((o) => {
        context.fillRect(o.x, groundY + playerSize - o.h, o.w, o.h);
      });
      // Coins
      coins.forEach((c) => {
        if (c.collected) return;
        context.fillStyle = '#fbbf24';
        context.beginPath();
        context.arc(c.x, c.y, c.r, 0, Math.PI * 2);
        context.fill();
        context.strokeStyle = '#fde68a';
        context.lineWidth = 1;
        context.stroke();
      });
    }

    function update(delta: number) {
      // Physics
      velocityY += gravity;
      playerY += velocityY;
      if (playerY > groundY - playerSize) {
        playerY = groundY - playerSize;
        velocityY = 0;
      }
      // Move obstacles and coins
      obstacles.forEach((o) => (o.x -= speed));
      coins.forEach((c) => (c.x -= speed));
      // Recycle wave
      if (obstacles.length && obstacles[0].x + obstacles[0].w < 0) {
        obstacles.shift();
      }
      if (obstacles.length === 0 || obstacles[obstacles.length - 1].x < 180) {
        obstacles.push(...generateObstacleWave());
        // occasionally spawn a coin arc
        maybeSpawnCoins();
      }
      // Collect coins
      coins.forEach((c) => {
        if (c.collected) return;
        const px = playerX + playerSize / 2;
        const py = playerY + playerSize / 2;
        const dx = px - c.x;
        const dy = py - c.y;
        if (dx * dx + dy * dy < (playerSize / 2 + c.r) * (playerSize / 2 + c.r)) {
          c.collected = true;
          if (c.r >= 8) {
            shieldActive = true;
            shieldTimer = 3000; // 3s shield
          } else {
            localScore += 5; // coin bonus
            setScore(localScore);
            onScore?.(localScore);
          }
        }
      });
      // Difficulty scaling
      speed = Math.min(10, speed + 0.0008 * delta);
      // Shield timer
      if (shieldActive) {
        shieldTimer -= delta;
        if (shieldTimer <= 0) shieldActive = false;
      }
      // Collision with obstacles
      const hit = obstacles.some((o) =>
        playerX < o.x + o.w &&
        playerX + playerSize > o.x &&
        playerY < groundY + playerSize &&
        playerY + playerSize > groundY + playerSize - o.h
      );
      if (hit && !gameOver) {
        if (shieldActive) {
          // consume shield instead of dying
          shieldActive = false;
        } else {
          gameOver = true;
          setIsRunning(false);
          setBest((b) => Math.max(b, localScore));
          onGameOver?.(localScore);
        }
      }
    }

    function loop(time: number) {
      const delta = time - lastTime;
      lastTime = time;
      drawBackground();
      if (isRunning) {
        update(delta);
      }
      drawPlayer();
      drawObstaclesAndCoins();
      context.fillStyle = '#e5e7eb';
      context.font = '14px ui-sans-serif, system-ui';
      context.fillText(`Score: ${localScore}`, 8, 18);
      context.fillText(`Best: ${best}`, 250, 18);
      if (!isRunning && gameOver) {
        // overlay
        context.fillStyle = 'rgba(2,6,23,0.75)';
        context.fillRect(30, 50, 260, 100);
        context.fillStyle = '#e5e7eb';
        context.fillText('Game Over', 120, 80);
        context.fillText('Press R to restart', 95, 105);
      }
      if (!isRunning && !gameOver) {
        context.fillStyle = 'rgba(2,6,23,0.75)';
        context.fillRect(30, 50, 260, 100);
        context.fillStyle = '#e5e7eb';
        context.fillText('Press Play or Space', 96, 90);
        context.fillText('to start running', 108, 110);
      }
      animationId = requestAnimationFrame(loop);
    }

    function handleRestart(e: KeyboardEvent) {
      if (e.key.toLowerCase() === 'r') {
        reset();
        setIsRunning(true);
      }
      if (e.code === 'Space') {
        e.preventDefault();
        if (!isRunning && !gameOver) {
          setIsRunning(true);
        }
      }
    }

    reset();
    lastTime = rafTime;
    animationId = requestAnimationFrame(loop);
    canvas.addEventListener('click', handlePointer);
    window.addEventListener('keydown', handleKey);
    window.addEventListener('keydown', handleRestart);
    return () => {
      cancelAnimationFrame(animationId);
      canvas.removeEventListener('click', handlePointer);
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('keydown', handleRestart);
    };
  }, [isRunning, onGameOver]);

  return (
    <div className="flex flex-col items-center gap-3">
      <canvas ref={canvasRef} width={320} height={200} className="rounded-md border border-slate-700 bg-slate-900" />
      <div className="flex items-center gap-2">
        <button
          className="px-3 py-1.5 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white text-sm"
          onClick={() => setIsRunning((v) => !v)}
        >
          {isRunning ? 'Pause' : 'Play'}
        </button>
        <span className="text-slate-300 text-sm">Score: {score}</span>
        <span className="text-slate-500 text-xs">Click/Space to jump. R = restart</span>
      </div>
    </div>
  );
}


