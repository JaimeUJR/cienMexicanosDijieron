import { initializeStorage } from './storage.js';
import { buildMenu, buildGameSetup, buildManageGames, buildHistory, buildRoundConfig, buildGamePlay } from './ui.js';
import { initializeSounds } from './sounds.js';

// Initialize immediately since module loads after DOMContentLoaded
initializeStorage();
initializeSounds();
buildMenu();
buildGameSetup();
buildManageGames();
buildHistory();
buildRoundConfig();
buildGamePlay();
attachGlobalEvents();

function attachGlobalEvents() {
  document.body.addEventListener('click', event => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    const action = target.dataset.action;
    if (!action) return;

    if (action === 'back') {
      document.querySelectorAll('.view').forEach(view => view.classList.remove('active'));
      document.getElementById('view-menu').classList.add('active');
    }
  });
}
