import { COLS, ROWS, BLOCK_SIZE, COLORS, SHAPES } from './constants.js';

export class Renderer {
  constructor(boardCanvas, holdCanvas, nextCanvas) {
    this.ctx = boardCanvas.getContext('2d');
    this.holdCtx = holdCanvas.getContext('2d');
    this.nextCtx = nextCanvas.getContext('2d');
    this.particles = [];
  }

  drawBlock(ctx, x, y, size, color, isGhost = false) {
    const px = x * size;
    const py = y * size;

    if (isGhost) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.globalAlpha = 0.32;
      ctx.strokeRect(px + 2, py + 2, size - 4, size - 4);
      ctx.globalAlpha = 1;
      return;
    }

    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 8;
    ctx.fillRect(px + 1, py + 1, size - 2, size - 2);
    ctx.shadowBlur = 0;

    // 상단 하이라이트 베벨
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.fillRect(px + 2, py + 2, size - 4, 4);
  }

  drawGrid() {
    this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    this.ctx.lineWidth = 1;
    for (let r = 0; r <= ROWS; r++) {
      this.ctx.beginPath();
      this.ctx.moveTo(0, r * BLOCK_SIZE);
      this.ctx.lineTo(COLS * BLOCK_SIZE, r * BLOCK_SIZE);
      this.ctx.stroke();
    }
    for (let c = 0; c <= COLS; c++) {
      this.ctx.beginPath();
      this.ctx.moveTo(c * BLOCK_SIZE, 0);
      this.ctx.lineTo(c * BLOCK_SIZE, ROWS * BLOCK_SIZE);
      this.ctx.stroke();
    }
  }

  spawnClearParticles(rowIndex, rowData) {
    for (let c = 0; c < COLS; c++) {
      const type = rowData[c];
      const color = COLORS[type] || '#00f3ff';
      for (let i = 0; i < 4; i++) {
        this.particles.push({
          x: (c + 0.5) * BLOCK_SIZE,
          y: (rowIndex + 0.5) * BLOCK_SIZE,
          vx: (Math.random() - 0.5) * 6,
          vy: (Math.random() - 0.7) * 6,
          alpha: 1,
          color
        });
      }
    }
  }

  updateAndDrawParticles() {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.18;
      p.alpha -= 0.035;

      if (p.alpha <= 0) {
        this.particles.splice(i, 1);
        continue;
      }

      this.ctx.globalAlpha = p.alpha;
      this.ctx.fillStyle = p.color;
      this.ctx.fillRect(p.x, p.y, 4, 4);
      this.ctx.globalAlpha = 1;
    }
  }

  renderBoard(board, piece, ghostY) {
    this.ctx.clearRect(0, 0, COLS * BLOCK_SIZE, ROWS * BLOCK_SIZE);
    this.drawGrid();

    // 고정된 블록 그리기
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = board[r][c];
        if (cell) {
          this.drawBlock(this.ctx, c, r, BLOCK_SIZE, COLORS[cell]);
        }
      }
    }

    if (piece) {
      // 고스트 피스
      piece.matrix.forEach((row, r) => {
        row.forEach((val, c) => {
          if (val) {
            this.drawBlock(this.ctx, piece.x + c, ghostY + r, BLOCK_SIZE, COLORS[piece.type], true);
          }
        });
      });

      // 현재 조작 중인 블록
      piece.matrix.forEach((row, r) => {
        row.forEach((val, c) => {
          if (val) {
            this.drawBlock(this.ctx, piece.x + c, piece.y + r, BLOCK_SIZE, COLORS[piece.type]);
          }
        });
      });
    }

    this.updateAndDrawParticles();
  }

  renderMiniPiece(ctx, type) {
    const canvas = ctx.canvas;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!type) return;

    const matrix = SHAPES[type];
    const size = 20;
    const offsetX = (canvas.width / size - matrix[0].length) / 2;
    const offsetY = (canvas.height / size - matrix.length) / 2;

    matrix.forEach((row, r) => {
      row.forEach((val, c) => {
        if (val) {
          this.drawBlock(ctx, offsetX + c, offsetY + r, size, COLORS[type]);
        }
      });
    });
  }

  renderSideCanvases(holdType, nextType) {
    this.renderMiniPiece(this.holdCtx, holdType);
    this.renderMiniPiece(this.nextCtx, nextType);
  }
}
