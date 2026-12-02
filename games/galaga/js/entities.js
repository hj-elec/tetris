import { CANVAS_WIDTH, CANVAS_HEIGHT, PLAYER_CONFIG, ENEMY_TYPES } from './constants.js';

export class Starfield {
  constructor(count = 75) {
    this.stars = Array.from({ length: count }, () => ({
      x: Math.random() * CANVAS_WIDTH,
      y: Math.random() * CANVAS_HEIGHT,
      size: Math.random() * 2 + 0.8,
      speed: Math.random() * 70 + 25,
      color: ['#ffffff', '#00f3ff', '#ff2a85', '#ffe600'][Math.floor(Math.random() * 4)]
    }));
  }

  update(dt) {
    for (const s of this.stars) {
      s.y += s.speed * dt;
      if (s.y > CANVAS_HEIGHT) {
        s.y = 0;
        s.x = Math.random() * CANVAS_WIDTH;
      }
    }
  }

  draw(ctx) {
    for (const s of this.stars) {
      ctx.globalAlpha = 0.65;
      ctx.fillStyle = s.color;
      ctx.fillRect(s.x, s.y, s.size, s.size);
    }
    ctx.globalAlpha = 1;
  }
}

export class Player {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = CANVAS_WIDTH / 2;
    this.y = CANVAS_HEIGHT - 55;
    this.width = PLAYER_CONFIG.width;
    this.height = PLAYER_CONFIG.height;
    this.dualMode = false;
    this.dualTimer = 0;
    this.invincibleTimer = 0;
    this.fireTimer = 0;
  }

  update(dt, input) {
    if (this.invincibleTimer > 0) this.invincibleTimer -= dt;
    if (this.fireTimer > 0) this.fireTimer -= dt;

    if (this.dualMode) {
      this.dualTimer -= dt;
      if (this.dualTimer <= 0) this.dualMode = false;
    }

    const effectiveWidth = this.dualMode ? this.width * 1.9 : this.width;
    if (input.left) this.x -= PLAYER_CONFIG.speed * dt;
    if (input.right) this.x += PLAYER_CONFIG.speed * dt;

    const minX = effectiveWidth / 2 + 10;
    const maxX = CANVAS_WIDTH - effectiveWidth / 2 - 10;
    this.x = Math.max(minX, Math.min(maxX, this.x));
  }

  drawShip(ctx, cx, cy) {
    ctx.save();
    ctx.translate(cx, cy);

    // 기체 날개 및 동체 (네온 사이버 파이터)
    ctx.shadowColor = '#00f3ff';
    ctx.shadowBlur = 10;

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(6, -4);
    ctx.lineTo(17, 10);
    ctx.lineTo(17, 16);
    ctx.lineTo(6, 12);
    ctx.lineTo(4, 18);
    ctx.lineTo(-4, 18);
    ctx.lineTo(-6, 12);
    ctx.lineTo(-17, 16);
    ctx.lineTo(-17, 10);
    ctx.lineTo(-6, -4);
    ctx.closePath();
    ctx.fill();

    // 콕핏 & 날개 네온 포인트
    ctx.fillStyle = '#ff2a85';
    ctx.fillRect(-14, 6, 4, 8);
    ctx.fillRect(10, 6, 4, 8);

    ctx.fillStyle = '#00f3ff';
    ctx.beginPath();
    ctx.arc(0, -2, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // 엔진 불꽃
    ctx.fillStyle = '#ffe600';
    ctx.fillRect(-3, 18, 6, 4 + Math.random() * 4);

    ctx.restore();
  }

  draw(ctx) {
    if (this.invincibleTimer > 0 && Math.floor(this.invincibleTimer * 14) % 2 === 0) {
      return;
    }

    if (this.dualMode) {
      this.drawShip(ctx, this.x - 16, this.y);
      this.drawShip(ctx, this.x + 16, this.y);
    } else {
      this.drawShip(ctx, this.x, this.y);
    }
  }
}

export class Enemy {
  constructor(typeKey, homeX, homeY, row, col) {
    this.typeKey = typeKey;
    const spec = ENEMY_TYPES[typeKey];
    this.hp = spec.hp;
    this.maxHp = spec.hp;
    this.points = spec.points;
    this.divePoints = spec.divePoints;
    this.width = spec.width;
    this.height = spec.height;

    this.homeX = homeX;
    this.homeY = homeY;
    this.x = homeX;
    this.y = -40 - row * 35;
    this.row = row;
    this.col = col;

    this.state = 'ENTERING'; // ENTERING | FORMATION | DIVING
    this.diveTime = 0;
    this.diveStartX = 0;
    this.diveStartY = 0;
    this.diveTargetX = 0;
    this.hasFiredInDive = false;
  }

  startDive(playerX) {
    if (this.state !== 'FORMATION') return;
    this.state = 'DIVING';
    this.diveTime = 0;
    this.diveStartX = this.x;
    this.diveStartY = this.y;
    this.diveTargetX = playerX;
    this.hasFiredInDive = false;
  }

  update(dt, swayOffset, elapsed, onEnemyFire) {
    const targetHomeX = this.homeX + swayOffset;

    if (this.state === 'ENTERING') {
      const dy = this.homeY - this.y;
      const dx = targetHomeX - this.x;
      this.x += dx * Math.min(1, dt * 4);
      this.y += dy * Math.min(1, dt * 4);
      if (Math.hypot(dx, dy) < 4) {
        this.state = 'FORMATION';
      }
    } else if (this.state === 'FORMATION') {
      this.x = targetHomeX;
      this.y = this.homeY + Math.sin(elapsed * 3 + this.col) * 2.5;
    } else if (this.state === 'DIVING') {
      this.diveTime += dt;
      const t = this.diveTime;
      this.y = this.diveStartY + t * 230;
      this.x = this.diveStartX + Math.sin(t * 4.2) * 85 + (this.diveTargetX - this.diveStartX) * Math.min(1, t * 0.7);

      if (!this.hasFiredInDive && this.y > 220 && this.y < 420) {
        this.hasFiredInDive = true;
        onEnemyFire(this.x, this.y + 12);
      }

      if (this.y > CANVAS_HEIGHT + 30) {
        this.y = -25;
        this.state = 'ENTERING';
      }
    }
  }

  draw(ctx, elapsed) {
    const spec = ENEMY_TYPES[this.typeKey];
    let color = spec.color;
    if (this.typeKey === 'BOSS' && this.hp < this.maxHp) {
      color = spec.damagedColor;
    }

    const wingFlap = Math.sin(elapsed * 10 + this.col) * 3;

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.shadowColor = color;
    ctx.shadowBlur = 8;
    ctx.fillStyle = color;

    if (this.typeKey === 'BOSS') {
      // 보스 갤러그 (왕관형 우주선)
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(14, -4);
      ctx.lineTo(16 + wingFlap, 10);
      ctx.lineTo(6, 14);
      ctx.lineTo(0, 8);
      ctx.lineTo(-6, 14);
      ctx.lineTo(-16 - wingFlap, 10);
      ctx.lineTo(-14, -4);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ff2a85';
      ctx.fillRect(-5, -4, 10, 8);
    } else if (this.typeKey === 'BUTTERFLY') {
      // 나비형 호위기
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(14 + wingFlap, -8);
      ctx.lineTo(10, 12);
      ctx.lineTo(0, 6);
      ctx.lineTo(-10, 12);
      ctx.lineTo(-14 - wingFlap, -8);
      ctx.closePath();
      ctx.fill();
    } else {
      // 벌형 전위기
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(12 + wingFlap, 0);
      ctx.lineTo(8, 11);
      ctx.lineTo(-8, 11);
      ctx.lineTo(-12 - wingFlap, 0);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }
}
