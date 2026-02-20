const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 30;

const COLORS = {
  I: "#22d3ee",
  O: "#facc15",
  T: "#a855f7",
  S: "#22c55e",
  Z: "#ef4444",
  J: "#3b82f6",
  L: "#f97316",
};

const SHAPES = {
  I: [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
  O: [
    [1, 1],
    [1, 1],
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
    [0, 0, 0],
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
    [0, 0, 0],
  ],
  J: [
    [1, 0, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1],
    [0, 0, 0],
  ],
};

const canvas = document.getElementById("board");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const linesEl = document.getElementById("lines");
const levelEl = document.getElementById("level");
const statusEl = document.getElementById("status");

const board = createBoard();
let current = createPiece();
let gameOver = false;
let paused = false;
let started = false;

let score = 0;
let clearedLines = 0;
let level = 1;
let dropCounter = 0;
let dropInterval = 900;
let lastTime = 0;

function createBoard() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
}

function randomType() {
  const keys = Object.keys(SHAPES);
  return keys[Math.floor(Math.random() * keys.length)];
}

function createPiece() {
  const type = randomType();
  const shape = SHAPES[type].map((row) => [...row]);
  return {
    type,
    shape,
    x: Math.floor((COLS - shape[0].length) / 2),
    y: 0,
  };
}

function drawCell(x, y, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 1;
  ctx.strokeRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
}

function drawBoard() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  for (let y = 0; y < ROWS; y += 1) {
    for (let x = 0; x < COLS; x += 1) {
      const type = board[y][x];
      if (type) {
        drawCell(x, y, COLORS[type]);
      }
    }
  }

  drawPiece(current);
}

function drawPiece(piece) {
  for (let y = 0; y < piece.shape.length; y += 1) {
    for (let x = 0; x < piece.shape[y].length; x += 1) {
      if (piece.shape[y][x]) {
        drawCell(piece.x + x, piece.y + y, COLORS[piece.type]);
      }
    }
  }
}

function collide(piece, offsetX = 0, offsetY = 0, shape = piece.shape) {
  for (let y = 0; y < shape.length; y += 1) {
    for (let x = 0; x < shape[y].length; x += 1) {
      if (!shape[y][x]) {
        continue;
      }
      const nextX = piece.x + x + offsetX;
      const nextY = piece.y + y + offsetY;
      if (nextX < 0 || nextX >= COLS || nextY >= ROWS) {
        return true;
      }
      if (nextY >= 0 && board[nextY][nextX]) {
        return true;
      }
    }
  }
  return false;
}

function mergePiece(piece) {
  for (let y = 0; y < piece.shape.length; y += 1) {
    for (let x = 0; x < piece.shape[y].length; x += 1) {
      if (piece.shape[y][x]) {
        const boardY = piece.y + y;
        if (boardY < 0) {
          gameOver = true;
          return;
        }
        board[boardY][piece.x + x] = piece.type;
      }
    }
  }
}

function clearLines() {
  let lines = 0;
  for (let y = ROWS - 1; y >= 0; y -= 1) {
    if (board[y].every((cell) => cell !== 0)) {
      board.splice(y, 1);
      board.unshift(Array(COLS).fill(0));
      lines += 1;
      y += 1;
    }
  }

  if (lines === 0) {
    return;
  }

  const lineScore = [0, 100, 300, 500, 800];
  score += lineScore[lines] * level;
  clearedLines += lines;
  level = Math.floor(clearedLines / 10) + 1;
  dropInterval = Math.max(120, 900 - (level - 1) * 70);
  updateHud();
}

function rotate(shape) {
  return shape[0].map((_, x) => shape.map((row) => row[x]).reverse());
}

function tryRotate() {
  const rotated = rotate(current.shape);
  if (!collide(current, 0, 0, rotated)) {
    current.shape = rotated;
    return;
  }
  if (!collide(current, -1, 0, rotated)) {
    current.x -= 1;
    current.shape = rotated;
    return;
  }
  if (!collide(current, 1, 0, rotated)) {
    current.x += 1;
    current.shape = rotated;
  }
}

function lockAndSpawn() {
  mergePiece(current);
  if (gameOver) {
    statusEl.textContent = "Game Over (R to restart)";
    drawBoard();
    return;
  }
  clearLines();
  current = createPiece();
  if (collide(current)) {
    gameOver = true;
    statusEl.textContent = "Game Over (R to restart)";
  }
}

function moveDown() {
  if (!collide(current, 0, 1)) {
    current.y += 1;
    return;
  }
  lockAndSpawn();
}

function hardDrop() {
  while (!collide(current, 0, 1)) {
    current.y += 1;
    score += 2;
  }
  updateHud();
  lockAndSpawn();
}

function resetGame() {
  for (let y = 0; y < ROWS; y += 1) {
    board[y].fill(0);
  }
  current = createPiece();
  gameOver = false;
  paused = false;
  started = false;
  score = 0;
  clearedLines = 0;
  level = 1;
  dropInterval = 900;
  dropCounter = 0;
  lastTime = 0;
  statusEl.textContent = "Press any arrow key to start";
  updateHud();
  drawBoard();
}

function updateHud() {
  scoreEl.textContent = String(score);
  linesEl.textContent = String(clearedLines);
  levelEl.textContent = String(level);
}

function startGameIfNeeded() {
  if (!started) {
    started = true;
    statusEl.textContent = "Playing";
  }
}

function handleKeyDown(event) {
  if (event.code === "KeyR") {
    resetGame();
    return;
  }
  if (gameOver) {
    return;
  }
  if (event.code === "KeyP") {
    paused = !paused;
    statusEl.textContent = paused ? "Paused" : "Playing";
    return;
  }
  if (paused) {
    return;
  }

  if (
    event.code === "ArrowLeft" ||
    event.code === "ArrowRight" ||
    event.code === "ArrowUp" ||
    event.code === "ArrowDown" ||
    event.code === "Space"
  ) {
    event.preventDefault();
  }

  if (event.code === "ArrowLeft") {
    startGameIfNeeded();
    if (!collide(current, -1, 0)) {
      current.x -= 1;
    }
  } else if (event.code === "ArrowRight") {
    startGameIfNeeded();
    if (!collide(current, 1, 0)) {
      current.x += 1;
    }
  } else if (event.code === "ArrowDown") {
    startGameIfNeeded();
    score += 1;
    moveDown();
    updateHud();
  } else if (event.code === "ArrowUp") {
    startGameIfNeeded();
    tryRotate();
  } else if (event.code === "Space") {
    startGameIfNeeded();
    hardDrop();
  }
}

function update(time = 0) {
  const delta = time - lastTime;
  lastTime = time;

  if (!gameOver && !paused && started) {
    dropCounter += delta;
    if (dropCounter > dropInterval) {
      moveDown();
      dropCounter = 0;
    }
  }

  drawBoard();
  requestAnimationFrame(update);
}

document.addEventListener("keydown", handleKeyDown);
updateHud();
drawBoard();
requestAnimationFrame(update);
