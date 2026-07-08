const soundMap = {
  correct: null,
  strike: null,
  steal: null,
  endRound: null,
  endGame: null,
  switchTurn: null
};

export function initializeSounds() {
  Object.keys(soundMap).forEach(key => {
    soundMap[key] = createTone(key);
  });
}

function createTone(name) {
  return () => {
    try {
      const context = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.connect(gain);
      gain.connect(context.destination);
      gain.gain.value = 0.12;
      switch (name) {
        case 'correct':
          oscillator.frequency.value = 720;
          break;
        case 'strike':
          oscillator.frequency.value = 280;
          break;
        case 'steal':
          oscillator.frequency.value = 520;
          break;
        case 'endRound':
          oscillator.frequency.value = 440;
          break;
        case 'endGame':
          oscillator.frequency.value = 820;
          break;
        case 'switchTurn':
          oscillator.frequency.value = 340;
          break;
        default:
          oscillator.frequency.value = 440;
      }
      oscillator.type = 'triangle';
      oscillator.start();
      oscillator.stop(context.currentTime + 0.12);
    } catch {
      // no-op en caso de que el navegador no soporte audio
    }
  };
}

export function playSound(name) {
  const sound = soundMap[name];
  if (typeof sound === 'function') {
    sound();
  }
}
