export function normalizeText(value) {
  if (typeof value !== 'string') return '';
  return value
    .trim()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/ñ/gi, 'n')
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

export function formatDateTime(date) {
  return new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(date);
}

export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}
