import { CANVAS_WIDTH, CANVAS_HEIGHT, PLAYER_CONFIG } from './constants.js';
import { sound } from './audio.js';
import { Starfield, Player, Enemy } from './entities.js';

const canvas = document.getElementById('galaga-canvas');
const ctx = canvas.getContext('2d');

const scoreEl = document.getElementById('score');
const stageEl = document.getElementById('stage');
const livesEl = document.getElementById('lives');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayDesc = document.getElementById('overlay-desc');
const btnStart = document.getElementById('btn-start');
const btnPause = document.getElementById('btn-pause');
const btnSound = document.getElementById('btn-sound');

const starfield = new Starfield(80);
const player = new Player();

let enemies = [];
let playerBullets = [];
let enemyBullets = [];
let particles = [];
let powerUps = [];

let score = 0;
let stage = 1;
let lives = 3;

let isRunning = false;
let isPaused = false;
let isGameOver = false;
let lastTime = 0;
let elapsed = 0;
let diveTimer = 0;
let stageTransition = false;

const input = { left: false, right: false, fire: false };

function updateHUD() {
  scoreEl.textContent = score.toLocaleString();
  stageEl.textContent = stage;
  livesEl.textContent = lives > 0 ? '🚀'.repeat(lives) : '💀';
}

function spawnParticles(x, y, color, count = 14) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 160 + 40;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      alpha: 1,
      size: Math.random() * 3.5 + 1.5,
      color
    });
  }
}

function createStageEnemies(stageNum) {
  enemies = [];
  const cols = 8;
  const spacingX = 46;
  const startX = (CANVAS_WIDTH - (cols - 1) * spacingX) / 2;

  const layout = [
    { type: 'BOSS', y: 75, count: 4 },
    { type: 'BUTTERFLY', y: 118, count: 8 },
    { type: 'BUTTERFLY', y: 158, count: 8 },
    { type: 'BEE', y: 198, count: 8 },
    { type: 'BEE', y: 238, count: 8 }
  ];

  layout.forEach((rowSpec, rIdx) => {
    const rowStartX = (CANVAS_WIDTH - (rowSpec.count - 1) * spacingX) / 2;
    for (let c = 0; c < rowSpec.count; c++) {
      const homeX = rowStartX + c * spacingX;
      enemies.push(new Enemy(rowSpec.type, homeX, rowSpec.y, rIdx, c));
    }
  });
}

function firePlayerBullet() {
  if (player.fireTimer > 0) return;
  player.fireTimer = PLAYER_CONFIG.fireCooldown;
  sound.shoot();

  if (player.dualMode) {
    playerBullets.push({ x: player.x - 16, y: player.y - 18, speed: 540 });
    playerBullets.push({ x: player.x + 16, y: player.y - 18, speed: 540 });
  } else {
    playerBullets.push({ x: player.x, y: player.y - 18, speed: 540 });
  }
}

function handleEnemyFire(x, y) {
  const angle = Math.atan2(player.y - y, player.x - x);
  const speed = 220 + stage * 18;
  enemyBullets.push({
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed
  });
}

function damagePlayer() {
  if (player.invincibleTimer > 0) return;
  sound.playerHit();
  spawnParticles(player.x, player.y, '#00f3ff', 24);

  if (player.dualMode) {
    player.dualMode = false;
    player.invincibleTimer = 1.5;
    return;
  }

  lives--;
  updateHUD();

  if (lives <= 0) {
    triggerGameOver();
  } else {
    player.x = CANVAS_WIDTH / 2;
    player.invincibleTimer = PLAYER_CONFIG.invincibleDuration;
  }
}

function triggerGameOver() {
  isGameOver = true;
  isRunning = false;
  overlayTitle.textContent = 'GAME OVER';
  overlayDesc.innerHTML = `최종 점수: <b>${score.toLocaleString()}점</b> (STAGE ${stage})`;
  btnStart.textContent = '다시 출격';
  overlay.classList.remove('hidden');
}

function nextStage() {
  if (stageTransition) return;
  stageTransition = true;
  stage++;
  updateHUD();
  sound.stageClear();

  setTimeout(() => {
    if (!isGameOver) {
      createStageEnemies(stage);
      stageTransition = false;
    }
  }, 1100);
}

function startGame() {
  sound.init();
  score = 0;
  stage = 1;
  lives = 3;
  elapsed = 0;
  diveTimer = 0;
  isGameOver = false;
  isPaused = false;
  isRunning = true;
  stageTransition = false;

  player.reset();
  playerBullets = [];
  enemyBullets = [];
  particles = [];
  powerUps = [];

  createStageEnemies(stage);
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

function update(dt) {
  elapsed += dt;
  starfield.update(dt);
  player.update(dt, input);

  if (input.fire) firePlayerBullet();

  // 편대 좌우 이동
  const swayOffset = Math.sin(elapsed * 1.6) * 32;

  // 주기적 적 돌진 공격
  diveTimer += dt;
  const diveInterval = Math.max(0.9, 2.6 - stage * 0.22);
  if (diveTimer > diveInterval && enemies.length > 0) {
    diveTimer = 0;
    const candidates = enemies.filter(e => e.state === 'FORMATION');
    if (candidates.length > 0) {
      const attacker = candidates[Math.floor(Math.random() * candidates.length)];
      attacker.startDive(player.x);
    }
  }

  enemies.forEach(enemy => enemy.update(dt, swayOffset, elapsed, handleEnemyFire));

  // 플레이어 미사일 이동 & 충돌
  for (let i = playerBullets.length - 1; i >= 0; i--) {
    const b = playerBullets[i];
    b.y -= b.speed * dt;
    if (b.y < -15) {
      playerBullets.splice(i, 1);
      continue;
    }

    for (let j = enemies.length - 1; j >= 0; j--) {
      const e = enemies[j];
      if (Math.abs(b.x - e.x) < e.width * 0.55 && Math.abs(b.y - e.y) < e.height * 0.55) {
        playerBullets.splice(i, 1);
        e.hp--;

        if (e.hp <= 0) {
          sound.explosion();
          const gained = e.state === 'DIVING' ? e.divePoints : e.points;
          score += gained;
          updateHUD();
          spawnParticles(e.x, e.y, e.typeKey === 'BOSS' ? '#00ff87' : '#ff2a85', 16);

          // 보스 격추 시 25% 확률로 듀얼 파이터 아이템 드롭
          if (e.typeKey === 'BOSS' && Math.random() < 0.25 && !player.dualMode) {
            powerUps.push({ x: e.x, y: e.y, speed: 140 });
          }
          enemies.splice(j, 1);
        } else {
          sound.enemyHit();
          spawnParticles(b.x, b.y, '#ffe600', 6);
        }
        break;
      }
    }
  }

  // 적 미사일 이동 & 플레이어 피격
  const hitRadius = player.dualMode ? 24 : 14;
  for (let i = enemyBullets.length - 1; i >= 0; i--) {
    const eb = enemyBullets[i];
    eb.x += eb.vx * dt;
    eb.y += eb.vy * dt;

    if (eb.y > CANVAS_HEIGHT + 15 || eb.x < -15 || eb.x > CANVAS_WIDTH + 15) {
      enemyBullets.splice(i, 1);
      continue;
    }

    if (Math.hypot(eb.x - player.x, eb.y - player.y) < hitRadius) {
      enemyBullets.splice(i, 1);
      damagePlayer();
    }
  }

  // 돌진 적기와 플레이어 직접 충돌
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    if (Math.hypot(e.x - player.x, e.y - player.y) < hitRadius + 10) {
      spawnParticles(e.x, e.y, '#ff2a85', 14);
      enemies.splice(i, 1);
      damagePlayer();
    }
  }

  // 파워업 아이템(듀얼 파이터) 처리
  for (let i = powerUps.length - 1; i >= 0; i--) {
    const p = powerUps[i];
    p.y += p.speed * dt;
    if (p.y > CANVAS_HEIGHT + 20) {
      powerUps.splice(i, 1);
      continue;
    }
    if (Math.hypot(p.x - player.x, p.y - player.y) < hitRadius + 14) {
      powerUps.splice(i, 1);
      player.dualMode = true;
      player.dualTimer = 14.0;
      score += 500;
      updateHUD();
      sound.powerUp();
    }
  }

  // 파티클 업데이트
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.alpha -= dt * 2.1;
    if (p.alpha <= 0) particles.splice(i, 1);
  }

  // 스테이지 클리어 체크
  if (enemies.length === 0 && !stageTransition) {
    nextStage();
  }
}

function draw() {
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  starfield.draw(ctx);

  // 파워업 아이템 그리기
  powerUps.forEach(p => {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.fillStyle = '#ffe600';
    ctx.shadowColor = '#ffe600';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#06080f';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('W', 0, 1);
    ctx.restore();
  });

  // 플레이어 레이저
  ctx.fillStyle = '#00f3ff';
  ctx.shadowColor = '#00f3ff';
  ctx.shadowBlur = 8;
  playerBullets.forEach(b => {
    ctx.fillRect(b.x - 2, b.y - 10, 4, 14);
  });

  // 적 미사일
  ctx.fillStyle = '#ff2a55';
  ctx.shadowColor = '#ff2a55';
  enemyBullets.forEach(eb => {
    ctx.beginPath();
    ctx.arc(eb.x, eb.y, 4, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.shadowBlur = 0;

  enemies.forEach(enemy => enemy.draw(ctx, elapsed));
  player.draw(ctx);

  // 폭발 파티클
  particles.forEach(p => {
    ctx.globalAlpha = Math.max(0, p.alpha);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, p.size, p.size);
  });
  ctx.globalAlpha = 1;

  // 듀얼 파이터 남은 시간 표시 바
  if (player.dualMode) {
    const barWidth = (player.dualTimer / 14.0) * 140;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.fillRect(CANVAS_WIDTH / 2 - 70, CANVAS_HEIGHT - 14, 140, 5);
    ctx.fillStyle = '#ffe600';
    ctx.fillRect(CANVAS_WIDTH / 2 - 70, CANVAS_HEIGHT - 14, barWidth, 5);
  }
}

function gameLoop(time = 0) {
  if (!isRunning || isPaused) return;
  const dt = Math.min(0.05, (time - lastTime) / 1000);
  lastTime = time;

  update(dt);
  draw();
  requestAnimationFrame(gameLoop);
}

// 키보드 이벤트
document.addEventListener('keydown', e => {
  if (e.code === 'KeyP') {
    togglePause();
    return;
  }
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = true;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = true;
  if (e.code === 'Space') {
    if (isRunning && !isPaused) e.preventDefault();
    input.fire = true;
  }
});

document.addEventListener('keyup', e => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = false;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = false;
  if (e.code === 'Space') input.fire = false;
});

// 버튼 & 터치 컨트롤
btnStart.addEventListener('click', () => isPaused ? togglePause() : startGame());
btnPause.addEventListener('click', togglePause);
btnSound.addEventListener('click', () => {
  btnSound.textContent = sound.toggleMute() ? '🔇' : '🔊';
});

function bindTouchHold(btn, key) {
  const start = e => { e.preventDefault(); input[key] = true; };
  const end = e => { e.preventDefault(); input[key] = false; };
  btn.addEventListener('touchstart', start, { passive: false });
  btn.addEventListener('touchend', end);
  btn.addEventListener('mousedown', start);
  btn.addEventListener('mouseup', end);
  btn.addEventListener('mouseleave', end);
}

bindTouchHold(document.getElementById('touch-left'), 'left');
bindTouchHold(document.getElementById('touch-right'), 'right');
bindTouchHold(document.getElementById('touch-fire'), 'fire');

// 초기 배경 렌더링
starfield.draw(ctx);
player.draw(ctx);
