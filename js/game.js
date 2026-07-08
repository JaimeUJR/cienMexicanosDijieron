import { saveCurrentGame, setActiveGame, getActiveGame, saveHistoryEntry, generateId } from './storage.js';
import { normalizeText } from './utils.js';
import { playSound } from './sounds.js';

let state = null;

export function createGameState(payload) {
  const gameId = generateId();
  const teams = [
    {
      id: 'teamA',
      name: payload.teamAName,
      totalScore: 0,
      roundScore: 0,
      strikes: 0,
      isActive: true
    },
    {
      id: 'teamB',
      name: payload.teamBName,
      totalScore: 0,
      roundScore: 0,
      strikes: 0,
      isActive: false
    }
  ];

  const rounds = Array.from({ length: payload.roundsCount }, (_, index) => ({
    id: `round-${index + 1}`,
    question: `Pregunta ${index + 1}`,
    roundType: payload.enableDoubleRound && index === 1 ? 'double' : 'normal',
    answers: Array.from({ length: 5 }, () => ({ id: generateId(), text: '', points: 0, revealed: false, isCorrect: false })),
    currentRoundPot: 0,
    status: 'pending',
    revealedCount: 0,
    strikeCount: 0,
    stealAttempted: false,
    winnerTeamId: null
  }));

  const game = {
    id: gameId,
    name: payload.gameName,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    status: 'setup',
    config: {
      roundsCount: payload.roundsCount,
      enableDoubleRound: payload.enableDoubleRound,
      soundEnabled: payload.enableSounds,
      fullscreenEnabled: false
    },
    teams,
    rounds,
    currentRoundIndex: 0,
    historyEntry: null
  };

  saveCurrentGame(game);
  setActiveGame(gameId);
  state = game;
  return game;
}

export function loadGame(game) {
  state = { ...game };
  setActiveGame(game.id);
  return state;
}

export function startGame() {
  if (!state) return null;
  state.status = 'playing';
  state.currentRoundIndex = 0;
  state.teams.forEach(team => {
    team.totalScore = 0;
    team.roundScore = 0;
    team.strikes = 0;
    team.isActive = team.id === 'teamA';
  });
  state.rounds.forEach(round => {
    round.currentRoundPot = 0;
    round.status = 'pending';
    round.revealedCount = 0;
    round.strikeCount = 0;
    round.stealAttempted = false;
    round.winnerTeamId = null;
    round.answers.forEach(answer => {
      answer.revealed = false;
      answer.isCorrect = false;
    });
  });
  saveCurrentGame(state);
  return state;
}

export function getState() {
  return state;
}

export function getCurrentRound() {
  return state.rounds[state.currentRoundIndex];
}

export function getActiveTeam() {
  return state.teams.find(team => team.isActive);
}

export function getInactiveTeam() {
  return state.teams.find(team => !team.isActive);
}

export function processAnswer(answerText) {
  if (!state || !answerText) return null;
  const currentRound = getCurrentRound();
  const activeTeam = getActiveTeam();
  const normalizedAnswer = normalizeText(answerText);
  const match = currentRound.answers.find(answer => normalizeText(answer.text) === normalizedAnswer && !answer.revealed);
  const response = {
    success: false,
    strike: false,
    steal: false,
    message: ''
  };

  if (match) {
    if (currentRound.status === 'steal') {
      const stealTeam = activeTeam;
      response.success = true;
      response.message = 'Robo exitoso, el equipo obtiene los puntos revelados';
      currentRound.status = 'completed';
      currentRound.winnerTeamId = stealTeam.id;
      stealTeam.roundScore = currentRound.currentRoundPot;
      stealTeam.totalScore += currentRound.currentRoundPot;
      playSound('correct');
      state.updatedAt = new Date().toISOString();
      saveCurrentGame(state);
      return response;
    }

    match.revealed = true;
    match.isCorrect = true;
    currentRound.revealedCount += 1;
    const points = match.points * (currentRound.roundType === 'double' ? 2 : 1);
    currentRound.currentRoundPot += points;
    response.success = true;
    response.message = 'Respuesta correcta';
    playSound('correct');
  } else {
    if (currentRound.status === 'steal') {
      response.message = 'Robo fallido, la ronda termina';
      const originalTeam = state.teams.find(team => team.id === currentRound.ownerTeamId);
      if (originalTeam) {
        awardRoundPoints(originalTeam);
      }
      playSound('strike');
      state.updatedAt = new Date().toISOString();
      saveCurrentGame(state);
      return response;
    }

    currentRound.strikeCount += 1;
    activeTeam.strikes += 1;
    response.strike = true;
    response.message = 'Strike';
    playSound('strike');
  }

  if (currentRound.revealedCount === currentRound.answers.length) {
    response.message = 'Todas las respuestas reveladas';
    currentRound.status = 'completed';
    awardRoundPoints(activeTeam);
  }

  if (currentRound.strikeCount >= 3 && currentRound.status === 'pending') {
    currentRound.status = 'steal';
    currentRound.ownerTeamId = activeTeam.id;
    switchActiveTeam();
    response.steal = true;
    response.message = `Robo de puntos: turno de ${getActiveTeam().name}`;
    playSound('switchTurn');
  }

  if (currentRound.status === 'completed') {
    response.message = 'Ronda finalizada';
  }

  state.updatedAt = new Date().toISOString();
  saveCurrentGame(state);
  return response;
}

function awardRoundPoints(team) {
  const currentRound = getCurrentRound();
  team.roundScore = currentRound.currentRoundPot;
  team.totalScore += currentRound.currentRoundPot;
  currentRound.winnerTeamId = team.id;
  currentRound.status = 'completed';
}

export function revealAllAnswers() {
  const currentRound = getCurrentRound();
  currentRound.answers.forEach(answer => {
    if (!answer.revealed) {
      answer.revealed = true;
    }
  });
  currentRound.status = 'completed';
  state.updatedAt = new Date().toISOString();
  saveCurrentGame(state);
  return currentRound.answers;
}

export function nextRound() {
  const currentRound = getCurrentRound();
  if (currentRound.status === 'pending' && currentRound.currentRoundPot > 0) {
    const activeTeam = getActiveTeam();
    awardRoundPoints(activeTeam);
  }
  if (state.currentRoundIndex + 1 >= state.rounds.length) {
    return finishGame();
  }
  state.currentRoundIndex += 1;
  resetRoundState();
  state.updatedAt = new Date().toISOString();
  saveCurrentGame(state);
  return state;
}

export function resetRound() {
  const currentRound = getCurrentRound();
  currentRound.currentRoundPot = 0;
  currentRound.status = 'pending';
  currentRound.revealedCount = 0;
  currentRound.strikeCount = 0;
  currentRound.ownerTeamId = null;
  currentRound.answers.forEach(answer => {
    answer.revealed = false;
    answer.isCorrect = false;
  });
  state.teams.forEach(team => {
    team.roundScore = 0;
    team.strikes = 0;
  });
  state.updatedAt = new Date().toISOString();
  saveCurrentGame(state);
  return state;
}

export function finishGame() {
  state.status = 'ended';
  const winner = state.teams.reduce((current, team) => team.totalScore > current.totalScore ? team : current, state.teams[0]);
  const loser = state.teams.find(team => team.id !== winner.id);
  const duration = 0;

  state.historyEntry = {
    date: new Date().toISOString(),
    gameId: state.id,
    gameName: state.name,
    winnerTeam: winner.name,
    winnerScore: winner.totalScore,
    loserTeam: loser ? loser.name : '',
    loserScore: loser ? loser.totalScore : 0,
    roundsPlayed: state.currentRoundIndex + 1,
    duration,
    createdAt: new Date().toISOString()
  };

  saveHistoryEntry(state.historyEntry);
  saveCurrentGame(state);
  return state;
}

export function switchActiveTeam() {
  state.teams.forEach(team => {
    team.isActive = !team.isActive;
  });
  saveCurrentGame(state);
}

export function setSoundEnabled(enabled) {
  if (!state) return;
  state.config.soundEnabled = enabled;
  state.updatedAt = new Date().toISOString();
  saveCurrentGame(state);
}

export function toggleFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen();
  } else if (document.exitFullscreen) {
    document.exitFullscreen();
  }
}

function resetRoundState() {
  const currentRound = getCurrentRound();
  currentRound.status = 'pending';
  currentRound.currentRoundPot = 0;
  currentRound.revealedCount = 0;
  currentRound.strikeCount = 0;
  currentRound.ownerTeamId = null;
  currentRound.answers.forEach(answer => {
    answer.revealed = false;
    answer.isCorrect = false;
  });
  state.teams.forEach(team => {
    team.roundScore = 0;
    team.strikes = 0;
  });
}
