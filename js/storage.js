const STORAGE_KEY = 'mexicanos-dijeron-v1';
const DEFAULT_DATA = {
  games: [],
  history: [],
  activeGameId: null,
  settings: {
    version: 1,
  }
};
let appData = { ...DEFAULT_DATA };

export function initializeStorage() {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    persist();
    return;
  }

  try {
    const parsed = JSON.parse(raw);
    appData = {
      ...DEFAULT_DATA,
      ...parsed,
      games: Array.isArray(parsed.games) ? parsed.games : [],
      history: Array.isArray(parsed.history) ? parsed.history : []
    };
  } catch {
    appData = { ...DEFAULT_DATA };
    persist();
  }
}

export function persist() {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
}

export function getGames() {
  return [...appData.games];
}

export function loadSavedGames() {
  return getGames();
}

export function getHistoryEntries() {
  return [...appData.history];
}

export function saveGame(game) {
  const idx = appData.games.findIndex(item => item.id === game.id);
  if (idx >= 0) {
    appData.games[idx] = { ...game };
  } else {
    appData.games.push(game);
  }
  persist();
}

export function removeGame(id) {
  appData.games = appData.games.filter(game => game.id !== id);
  if (appData.activeGameId === id) {
    appData.activeGameId = null;
  }
  persist();
}

export function setActiveGame(id) {
  appData.activeGameId = id;
  persist();
}

export function getActiveGame() {
  return appData.games.find(game => game.id === appData.activeGameId) || null;
}

export function saveHistoryEntry(entry) {
  appData.history.unshift(entry);
  persist();
}

export function clearHistory() {
  appData.history = [];
  persist();
}

export function saveCurrentGame(game) {
  saveGame(game);
}

export function generateId() {
  return '_' + Math.random().toString(36).slice(2, 10);
}
