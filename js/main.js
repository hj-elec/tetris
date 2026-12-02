import { COLS, ROWS, SHAPES, LINE_POINTS } from './constants.js';
import { sound } from './audio.js';
import { Renderer } from './renderer.js';

const boardCanvas = document.getElementById('game-canvas');
const holdCanvas = document.getElementById('hold-canvas');
const nextCanvas = document.getElementById('next-canvas');
const renderer = new Renderer(boardCanvas, holdCanvas, nextCanvas);

const scoreEl = document.getElementById('score');
const levelEl = document.getElementById('level');
const linesEl = document.getElementById('lines');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayDesc = document.getElementById('overlay-desc');
const btnStart = document.getElementById('btn-start');
const btnPause = document.getElementById('btn-pause');
const btnSound = document.getElementById('btn-sound');

let board = [];
let bag = [];
let currentPiece = null;
let nextType = null;
let holdType = null;
let canHold = true;

let score = 0;
let level = 1;
let lines = 0;

let isRunning = false;
let isPaused = false;
let isGameOver = false;
let lastTime = 0;
let dropCounter = 0;

function createBoard() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
}

function refillBag() {
  const types = Object.keys(SHAPES);
  for (let i = types.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [types[i], types[j]] = [types[j], types[i]];
  }
  bag.push(...types);
}

function getNextFromBag() {
  if (bag.length < 3) refillBag();
  return bag.shift();
}

function createPiece(type) {
  const matrix = SHAPES[type].map(row => [...row]);
  return {
    type,
    matrix,
    x: Math.floor((COLS - matrix[0].length) / 2),
    y: 0
  };
}

function isValidPosition(matrix, offsetX, offsetY) {
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (!matrix[r][c]) continue;
      const newX = offsetX + c;
      const newY = offsetY + r;
      if (newX < 0 || newX >= COLS || newY >= ROWS) return false;
      if (newY >= 0 && board[newY][newX]) return false;
    }
  }
  return true;
}

function getGhostY() {
  let ghostY = currentPiece.y;
  while (isValidPosition(currentPiece.matrix, currentPiece.x, ghostY + 1)) {
    ghostY++;
  }
  return ghostY;
}

function rotateMatrix(matrix, dir) {
  const N = matrix.length;
  const result = Array.from({ length: N }, () => Array(N).fill(0));
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      if (dir > 0) result[c][N - 1 - r] = matrix[r][c];
      else result[N - 1 - c][r] = matrix[r][c];
    }
  }
  return result;
}

function rotatePiece(dir = 1) {
  const rotated = rotateMatrix(currentPiece.matrix, dir);
  const kicks = [0, -1, 1, -2, 2];

  for (const offset of kicks) {
    if (isValidPosition(rotated, currentPiece.x + offset, currentPiece.y)) {
      currentPiece.matrix = rotated;
      currentPiece.x += offset;
      sound.rotate();
      return;
    }
  }
}

function movePiece(dx, dy) {
  if (isValidPosition(currentPiece.matrix, currentPiece.x + dx, currentPiece.y + dy)) {
    currentPiece.x += dx;
    currentPiece.y += dy;
    if (dx !== 0) sound.move();
    return true;
  }
  return false;
}

function hardDrop() {
  const ghostY = getGhostY();
  score += (ghostY - currentPiece.y) * 2;
  currentPiece.y = ghostY;
  sound.drop();
  lockPiece();
}

function holdPiece() {
  if (!canHold) return;
  sound.hold();
  const currentType = currentPiece.type;

  if (!holdType) {
    holdType = currentType;
    spawnNextPiece();
  } else {
    const temp = holdType;
    holdType = currentType;
    currentPiece = createPiece(temp);
  }

  canHold = false;
  renderer.renderSideCanvases(holdType, nextType);
}

function lockPiece() {
  currentPiece.matrix.forEach((row, r) => {
    row.forEach((val, c) => {
      if (val) {
        const y = currentPiece.y + r;
        const x = currentPiece.x + c;
        if (y >= 0) board[y][x] = currentPiece.type;
      }
    });
  });

  clearLines();
  spawnNextPiece();
}

function clearLines() {
  let clearedCount = 0;

  for (let r = ROWS - 1; r >= 0; r--) {
    if (board[r].every(cell => cell !== null)) {
      renderer.spawnClearParticles(r, board[r]);
      board.splice(r, 1);
      board.unshift(Array(COLS).fill(null));
      clearedCount++;
      r++;
    }
  }

  if (clearedCount > 0) {
    sound.clear(clearedCount);
    lines += clearedCount;
    score += (LINE_POINTS[clearedCount] || 800) * level;
    level = Math.floor(lines / 10) + 1;
    updateHUD();
  }
}

function spawnNextPiece() {
  currentPiece = createPiece(nextType);
  nextType = getNextFromBag();
  canHold = true;
  renderer.renderSideCanvases(holdType, nextType);

  if (!isValidPosition(currentPiece.matrix, currentPiece.x, currentPiece.y)) {
    triggerGameOver();
  }
}

function updateHUD() {
  scoreEl.textContent = score.toLocaleString();
  levelEl.textContent = level;
  linesEl.textContent = lines;
}

function triggerGameOver() {
  isGameOver = true;
  isRunning = false;
  sound.gameOver();
  overlayTitle.textContent = 'GAME OVER';
  overlayDesc.textContent = `최종 점수: ${score.toLocaleString()}점 (레벨 ${level})`;
  btnStart.textContent = '다시 시작';
  overlay.classList.remove('hidden');
}

function startGame() {
  sound.init();
  board = createBoard();
  bag = [];
  score = 0;
  level = 1;
  lines = 0;
  holdType = null;
  isGameOver = false;
  isPaused = false;
  isRunning = true;

  nextType = getNextFromBag();
  spawnNextPiece();
  updateHUD();

  overlay.classList.add('hidden');
  lastTime = performance.now();
  requestAnimationFrame(gameLoop);
}

function togglePause() {
  if (!isRunning || isGameOver) return;
  isPaused = !isPaused;

  if (isPaused) {
    overlayTitle.textContent = '일시정지';
    overlayDesc.textContent = 'P 키 또는 버튼을 눌러 계속하기';
    btnStart.textContent = '계속하기';
    overlay.classList.remove('hidden');
  } else {
    overlay.classList.add('hidden');
    lastTime = performance.now();
    requestAnimationFrame(gameLoop);
  }
}

function gameLoop(time = 0) {
  if (!isRunning || isPaused) return;

  const deltaTime = time - lastTime;
  lastTime = time;
  dropCounter += deltaTime;

  const dropInterval = Math.max(100, 1000 - (level - 1) * 90);
  if (dropCounter > dropInterval) {
    if (!movePiece(0, 1)) {
      lockPiece();
    }
    dropCounter = 0;
  }

  renderer.renderBoard(board, currentPiece, getGhostY());
  requestAnimationFrame(gameLoop);
}

// 키보드 이벤트
document.addEventListener('keydown', e => {
  if (e.code === 'KeyP') {
    togglePause();
    return;
  }
  if (!isRunning || isPaused) return;

  switch (e.code) {
    case 'ArrowLeft':
      movePiece(-1, 0);
      break;
    case 'ArrowRight':
      movePiece(1, 0);
      break;
    case 'ArrowDown':
      if (movePiece(0, 1)) score += 1;
      dropCounter = 0;
      updateHUD();
      break;
    case 'ArrowUp':
    case 'KeyX':
      rotatePiece(1);
      break;
    case 'KeyZ':
      rotatePiece(-1);
      break;
    case 'Space':
      e.preventDefault();
      hardDrop();
      updateHUD();
      break;
    case 'KeyC':
    case 'ShiftLeft':
    case 'ShiftRight':
      holdPiece();
      break;
  }
});

// 버튼 & 터치 컨트롤
btnStart.addEventListener('click', () => {
  if (isPaused) togglePause();
  else startGame();
});

btnPause.addEventListener('click', togglePause);

btnSound.addEventListener('click', () => {
  const muted = sound.toggleMute();
  btnSound.textContent = muted ? '🔇' : '🔊';
});

document.querySelectorAll('.touch-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    if (!isRunning || isPaused) return;
    const action = btn.dataset.action;
    if (action === 'left') movePiece(-1, 0);
    if (action === 'right') movePiece(1, 0);
    if (action === 'down') {
      if (movePiece(0, 1)) score += 1;
      updateHUD();
    }
    if (action === 'rotate') rotatePiece(1);
    if (action === 'hardDrop') {
      hardDrop();
      updateHUD();
    }
    if (action === 'hold') holdPiece();
  });
});

// 초기 빈 보드 렌더링
renderer.renderBoard(createBoard(), null, 0);
