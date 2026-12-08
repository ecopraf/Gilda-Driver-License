import { signSVG } from './signs-render.js';

function esc(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}

export function signVisual(sign, { size = 96, className = '' } = {}) {
  const label = esc(sign.name || 'Segnale stradale');
  if (sign.officialImage) {
    return `<img class="sign-img ${className}" src="${esc(sign.officialImage)}" width="${size}" height="${size}" alt="${label}" loading="lazy" decoding="async">`;
  }
  return signSVG(sign, { size, className });
}
