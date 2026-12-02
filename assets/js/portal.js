import { GAMES } from './games.js';

const gameGrid = document.getElementById('game-grid');
const toastModal = document.getElementById('toast-modal');
const toastMessage = document.getElementById('toast-message');
let toastTimer = null;

function showToast(msg) {
  toastMessage.textContent = msg;
  toastModal.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastModal.classList.add('hidden');
  }, 2400);
}

function renderGameCards() {
  gameGrid.innerHTML = '';

  GAMES.forEach((game) => {
    const card = document.createElement('article');
    card.className = `game-card ${game.ready ? '' : 'coming-soon'}`;

    const actionHtml = game.ready
      ? `<a href="${game.path}" class="play-btn active">▶ 게임 실행하기</a>`
      : `<button type="button" class="play-btn disabled" data-title="${game.title}">🛠️ 개발 예정 (준비 중)</button>`;

    card.innerHTML = `
      <div class="card-banner">
        <span class="game-number">GAME #${game.number}</span>
        <span class="status-tag ${game.ready ? 'ready' : 'soon'}">
          ${game.ready ? 'PLAYABLE' : 'COMING SOON'}
        </span>
        <span>${game.icon}</span>
      </div>
      <div class="card-body">
        <h2 class="card-title">${game.title}</h2>
        <p class="card-desc">${game.description}</p>
        ${actionHtml}
      </div>
    `;

    gameGrid.appendChild(card);
  });

  // 준비 중 버튼 클릭 이벤트
  document.querySelectorAll('.play-btn.disabled').forEach((btn) => {
    btn.addEventListener('click', () => {
      const title = btn.dataset.title;
      showToast(`'${title}' 게임은 곧 추가될 예정입니다!`);
    });
  });
}

renderGameCards();
