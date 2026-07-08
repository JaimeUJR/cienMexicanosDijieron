import { loadSavedGames, getHistoryEntries, saveGame, removeGame, clearHistory, setActiveGame, getActiveGame } from './storage.js';
import { createGameState, startGame, getState, processAnswer, revealAllAnswers, nextRound, resetRound, finishGame, switchActiveTeam, setSoundEnabled, toggleFullscreen, loadGame } from './game.js';

const views = {
  menu: document.getElementById('view-menu'),
  setup: document.getElementById('view-game-setup'),
  gameConfig: document.getElementById('view-game-config'),
  manage: document.getElementById('view-manage-games'),
  history: document.getElementById('view-history'),
  play: document.getElementById('view-game-play'),
  end: document.getElementById('view-game-end')
};

export function buildMenu() {
  document.getElementById('btn-new-game').addEventListener('click', () => navigateTo('setup'));
  document.getElementById('btn-view-history').addEventListener('click', () => {
    renderHistory();
    navigateTo('history');
  });
  document.getElementById('btn-manage-games').addEventListener('click', () => {
    renderGames();
    navigateTo('manage');
  });
}

export function buildGameSetup() {
  const form = document.getElementById('game-setup-form');
  form.addEventListener('submit', event => {
    event.preventDefault();
    const data = {
      gameName: form.gameName.value,
      teamAName: form.teamAName.value,
      teamBName: form.teamBName.value,
      roundsCount: Number(form.roundsCount.value),
      enableDoubleRound: form.enableDoubleRound.checked,
      enableSounds: form.enableSounds.checked
    };

    const game = createGameState(data);
    renderRoundConfig(game);
    navigateTo('game-config');
  });
}

export function buildManageGames() {
  document.getElementById('games-list');
}

export function buildHistory() {
  document.getElementById('btn-clear-history').addEventListener('click', () => {
    clearHistory();
    renderHistory();
  });
}

export function buildRoundConfig() {
  document.getElementById('btn-save-rounds').addEventListener('click', event => {
    event.preventDefault();
    saveRoundChanges();
    renderGamePlay();
    navigateTo('play');
  });

  document.getElementById('btn-cancel-config').addEventListener('click', event => {
    event.preventDefault();
    navigateTo('menu');
  });
}

export function buildGamePlay() {
  document.getElementById('hidden-answer-input').addEventListener('keydown', event => {
    if (event.key !== 'Enter') return;
    const value = event.target.value.trim();
    if (!value) return;
    const result = processAnswer(value);
    event.target.value = '';
    renderGamePlay(result);
    if (result && result.steal) {
      setTimeout(() => {
        renderGamePlay();
      }, 250);
    }
  });

  document.getElementById('btn-reveal-all').addEventListener('click', () => {
    revealAllAnswers();
    renderGamePlay();
  });

  document.getElementById('btn-next-round').addEventListener('click', () => {
    const updated = nextRound();
    if (updated.status === 'ended') {
      renderGameEnd();
      navigateTo('end');
      return;
    }
    renderGamePlay();
  });

  document.getElementById('btn-reset-round').addEventListener('click', () => {
    resetRound();
    renderGamePlay();
  });

  document.getElementById('btn-toggle-sound').addEventListener('click', () => {
    const currentState = getState();
    setSoundEnabled(!currentState.config.soundEnabled);
    renderGamePlay();
  });

  document.getElementById('btn-fullscreen').addEventListener('click', () => {
    toggleFullscreen();
  });

  document.getElementById('btn-play-again').addEventListener('click', () => {
    const currentState = getState();
    startGame();
    renderGamePlay();
    navigateTo('play');
  });

  document.getElementById('btn-return-home').addEventListener('click', () => {
    navigateTo('menu');
  });
}

function navigateTo(viewName) {
  Object.values(views).forEach(view => view.classList.remove('active'));
  views[viewName].classList.add('active');
  if (viewName === 'play') {
    focusHiddenInput();
  }
}

function focusHiddenInput() {
  const hiddenInput = document.getElementById('hidden-answer-input');
  hiddenInput.focus();
}

export function renderGames() {
  const gamesList = document.getElementById('games-list');
  const games = loadSavedGames();
  if (games.length === 0) {
    gamesList.innerHTML = '<p>No hay partidas guardadas aún.</p>';
    return;
  }
  gamesList.innerHTML = games.map(game => {
    const createdDate = new Date(game.createdAt).toLocaleString('es-MX');
    return `
      <article class="card">
        <h3>${game.name}</h3>
        <p><strong>Equipos:</strong> ${game.teams[0].name} vs ${game.teams[1].name}</p>
        <p><strong>Rondas:</strong> ${game.config.roundsCount}</p>
        <p class="muted">Creada: ${createdDate}</p>
        <div class="card-actions">
          <button class="btn secondary" data-action="load-game" data-game-id="${game.id}">Cargar</button>
          <button class="btn secondary" data-action="edit-game" data-game-id="${game.id}">Editar</button>
          <button class="btn ghost" data-action="delete-game" data-game-id="${game.id}">Eliminar</button>
        </div>
      </article>
    `;
  }).join('');

  gamesList.querySelectorAll('[data-action="load-game"]').forEach(button => {
    button.addEventListener('click', event => {
      const id = event.target.dataset.gameId;
      const game = loadSavedGames().find(item => item.id === id);
      if (!game) return;
      loadGame(game);
      renderGamePlay();
      navigateTo('play');
    });
  });

  gamesList.querySelectorAll('[data-action="edit-game"]').forEach(button => {
    button.addEventListener('click', event => {
      const id = event.target.dataset.gameId;
      const game = loadSavedGames().find(item => item.id === id);
      if (!game) return;
      loadGame(game);
      renderRoundConfig(game);
      navigateTo('game-config');
    });
  });

  gamesList.querySelectorAll('[data-action="delete-game"]').forEach(button => {
    button.addEventListener('click', event => {
      const id = event.target.dataset.gameId;
      if (!id) return;
      removeGame(id);
      renderGames();
    });
  });
}

export function renderHistory() {
  const historyPanel = document.getElementById('history-list');
  const entries = getHistoryEntries();
  if (entries.length === 0) {
    historyPanel.innerHTML = '<p>No hay partidas finalizadas aún.</p>';
    return;
  }
  historyPanel.innerHTML = entries.map(item => {
    const createdDate = new Date(item.createdAt).toLocaleString('es-MX');
    return `
      <article class="card">
        <h3>${item.gameName}</h3>
        <p><strong>Ganador:</strong> ${item.winnerTeam} (${item.winnerScore} pts)</p>
        <p><strong>Perdedor:</strong> ${item.loserTeam} (${item.loserScore} pts)</p>
        <p><strong>Rondas:</strong> ${item.roundsPlayed}</p>
        <p class="muted">${createdDate}</p>
      </article>
    `;
  }).join('');
}

export function renderGamePlay(result) {
  const state = getState();
  if (!state) return;
  const currentRound = state.rounds[state.currentRoundIndex];
  const activeTeam = state.teams.find(team => team.isActive);

  document.getElementById('play-game-name').textContent = state.name;
  document.getElementById('play-round-index').textContent = state.currentRoundIndex + 1;
  document.getElementById('play-active-team').textContent = activeTeam.name;
  document.getElementById('play-strikes').textContent = `${currentRound.strikeCount} / 3`;
  document.getElementById('round-score').textContent = currentRound.currentRoundPot;
  document.getElementById('team-a-label').textContent = state.teams[0].name;
  document.getElementById('team-b-label').textContent = state.teams[1].name;
  document.getElementById('team-a-score').textContent = state.teams[0].totalScore;
  document.getElementById('team-b-score').textContent = state.teams[1].totalScore;
  document.getElementById('play-status').textContent = result ? result.message : 'Esperando respuesta';
  document.getElementById('play-question').textContent = currentRound.question;

  const boardAnswers = document.getElementById('board-answers');
  boardAnswers.innerHTML = currentRound.answers.map((answer, index) => {
    const isRevealed = answer.revealed;
    return `
      <div class="answer-card ${isRevealed ? 'revealed' : 'hidden'}">
        <p class="answer-label">${index + 1}</p>
        <p class="answer-points">${isRevealed ? `${answer.text} — ${answer.points}` : '???'}</p>
      </div>
    `;
  }).join('');
}

export function renderRoundConfig(game) {
  const state = getState() || game;
  if (!state) return;
  const configList = document.getElementById('round-config-list');
  configList.innerHTML = state.rounds.map((round, roundIndex) => {
    return `
      <article class="round-card">
        <h3>Ronda ${roundIndex + 1}</h3>
        <div class="form-field">
          <label>Pregunta</label>
          <input data-round-index="${roundIndex}" data-field="question" type="text" value="${round.question}" placeholder="Texto de la pregunta" />
        </div>
        <div class="form-field">
          <label>Tipo de ronda</label>
          <select data-round-index="${roundIndex}" data-field="roundType">
            <option value="normal" ${round.roundType === 'normal' ? 'selected' : ''}>Normal</option>
            <option value="double" ${round.roundType === 'double' ? 'selected' : ''}>Doble</option>
          </select>
        </div>
        ${round.answers.map((answer, answerIndex) => `
          <div class="answer-row">
            <input data-round-index="${roundIndex}" data-answer-index="${answerIndex}" data-field="answerText" type="text" value="${answer.text}" placeholder="Respuesta ${answerIndex + 1}" />
            <input data-round-index="${roundIndex}" data-answer-index="${answerIndex}" data-field="answerPoints" type="number" value="${answer.points}" min="0" placeholder="Puntos" />
          </div>
        `).join('')}
      </article>
    `;
  }).join('');
}

function saveRoundChanges() {
  const state = getState();
  if (!state) return;
  const configList = document.getElementById('round-config-list');
  const inputs = configList.querySelectorAll('input, select');
  inputs.forEach(input => {
    const field = input.dataset.field;
    const roundIndex = Number(input.dataset.roundIndex);
    const round = state.rounds[roundIndex];
    if (!round) return;

    if (field === 'question') {
      round.question = input.value;
      return;
    }

    if (field === 'roundType') {
      round.roundType = input.value;
      return;
    }

    const answerIndex = Number(input.dataset.answerIndex);
    if (!Number.isNaN(answerIndex)) {
      const answer = round.answers[answerIndex];
      if (!answer) return;
      if (field === 'answerText') {
        answer.text = input.value;
      }
      if (field === 'answerPoints') {
        answer.points = Number(input.value) || 0;
      }
    }
  });

  saveGame(state);
}

export function renderGameEnd() {
  const state = getState();
  if (!state) return;
  const winner = state.teams.reduce((current, team) => team.totalScore > current.totalScore ? team : current, state.teams[0]);
  document.getElementById('end-winner-name').textContent = winner.name;
  document.getElementById('end-winner-score').textContent = `${winner.totalScore} puntos`;
}
