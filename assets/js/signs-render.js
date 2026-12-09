import { symbols } from './signs-symbols.js';

const FG = {
  danger: '#111827', temporary: '#111827', prohibition: '#111827',
  obligation: '#ffffff', indication: '#ffffff', motorway: '#ffffff',
  plate: '#111827', horizontal: '#ffffff', parking: '#ffffff'
};

function esc(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}

function textLines(lines, color, size = 16, weight = 800) {
  const list = (Array.isArray(lines) ? lines : [lines]).filter((line) => line !== undefined && line !== null);
  if (!list.length) return '';
  const lineHeight = size * 1.12;
  const start = 50 - ((list.length - 1) * lineHeight) / 2 + size * 0.36;
  return list.map((line, index) => `
    <text x="50" y="${start + index * lineHeight}" text-anchor="middle" fill="${color}"
      font-family="Manrope, Arial, sans-serif" font-size="${size}" font-weight="${weight}" letter-spacing=".2">${esc(line)}</text>`).join('');
}

function inner(sign) {
  if (sign.symbol === 'text') return textLines(sign.text || [], sign.textColor || '#111827', sign.textSize || 16);
  if (sign.symbol === 'speed' || sign.symbol === 'minSpeed') return textLines([String(sign.value ?? '')], '#111827', 34);
  if (sign.symbol === 'hospital') return textLines(['H'], '#ffffff', 54);
  return symbols[sign.symbol] || '';
}

function shape(sign) {
  const content = inner(sign);
  const wrap = (transform = '') => `<g color="${FG[sign.shape] || '#111827'}" ${transform}>${content}</g>`;
  switch (sign.shape) {
    case 'danger':
      return `<polygon points="50,6 95,88 5,88" fill="#ffffff" stroke="#e11d48" stroke-width="9" stroke-linejoin="round"/>${wrap('transform="translate(50 63) scale(.62) translate(-50 -50)"')}`;
    case 'temporary':
      return `<polygon points="50,6 95,88 5,88" fill="#ffe066" stroke="#e11d48" stroke-width="9" stroke-linejoin="round"/>${wrap('transform="translate(50 63) scale(.62) translate(-50 -50)"')}`;
    case 'prohibition':
      return `<circle cx="50" cy="50" r="43" fill="#ffffff" stroke="#e11d48" stroke-width="10"/>${wrap('transform="translate(50 50) scale(.62) translate(-50 -50)"')}`;
    case 'no-entry':
      return `<circle cx="50" cy="50" r="45" fill="#e11d48"/><rect x="24" y="43" width="52" height="14" rx="3" fill="#ffffff"/>`;
    case 'no-parking':
      return `<circle cx="50" cy="50" r="43" fill="#ffffff" stroke="#e11d48" stroke-width="10"/><path d="M23 77 L77 23" stroke="#e11d48" stroke-width="9" stroke-linecap="round"/>`;
    case 'no-stopping':
      return `<circle cx="50" cy="50" r="43" fill="#ffffff" stroke="#e11d48" stroke-width="10"/><path d="M23 77 L77 23 M23 23 L77 77" stroke="#e11d48" stroke-width="9" stroke-linecap="round"/>`;
    case 'obligation':
      return `<circle cx="50" cy="50" r="45" fill="#1d4ed8"/>${wrap('transform="translate(50 50) scale(.58) translate(-50 -50)"')}`;
    case 'stop':
      return `<polygon points="30,4 70,4 96,30 96,70 70,96 30,96 4,70 4,30" fill="#dc2626" stroke="#ffffff" stroke-width="4" stroke-linejoin="round"/><text x="50" y="60" text-anchor="middle" fill="#ffffff" font-family="Manrope, Arial, sans-serif" font-size="23" font-weight="800">STOP</text>`;
    case 'giveway':
      return `<polygon points="50,94 96,10 4,10" fill="#ffffff" stroke="#e11d48" stroke-width="11" stroke-linejoin="round"/>`;
    case 'priority':
      return `<polygon points="50,3 97,50 50,97 3,50" fill="#ffffff"/><polygon points="50,11 89,50 50,89 11,50" fill="#fde047" stroke="#111827" stroke-width="2"/>`;
    case 'priority-end':
      return `<polygon points="50,3 97,50 50,97 3,50" fill="#ffffff"/><polygon points="50,11 89,50 50,89 11,50" fill="#fde047" stroke="#111827" stroke-width="2"/><path d="M18 82 L82 18" stroke="#111827" stroke-width="9" stroke-linecap="round"/>`;
    case 'priority-alternating':
      return `<circle cx="50" cy="50" r="43" fill="#ffffff" stroke="#e11d48" stroke-width="9"/>${wrap('transform="translate(50 50) scale(.72) translate(-50 -50)"')}`;
    case 'giveway-end':
      return `<polygon points="50,94 96,10 4,10" fill="#ffffff" stroke="#e11d48" stroke-width="11" stroke-linejoin="round"/><path d="M18 82 L82 18" stroke="#6b7280" stroke-width="9" stroke-linecap="round"/>`;
    case 'warning-light':
      return `<rect x="2" y="2" width="96" height="96" rx="22" fill="#111827"/><g color="${sign.lightColor || '#f59e0b'}" transform="translate(50 50) scale(.64) translate(-50 -50)">${content}</g>`;
    case 'indication':
      return `<rect x="5" y="5" width="90" height="90" rx="10" fill="#1d4ed8"/>${wrap('transform="translate(50 50) scale(.56) translate(-50 -50)"')}`;
    case 'motorway':
      return `<rect x="2" y="14" width="96" height="72" rx="8" fill="#15803d" stroke="#ffffff" stroke-width="4"/>${wrap('transform="translate(50 50) scale(.58) translate(-50 -50)"')}`;
    case 'plate':
      return `<rect x="2" y="18" width="96" height="64" rx="6" fill="#ffffff" stroke="#111827" stroke-width="3"/>${wrap()}`;
    case 'horizontal':
      return `<rect x="0" y="0" width="100" height="100" fill="${sign.fill || '#3f3f46'}"/>${wrap()}`;
    case 'traffic-light':
      return `<rect x="27" y="3" width="46" height="94" rx="9" fill="#111827"/><circle cx="50" cy="23" r="10" fill="#ef4444"/><circle cx="50" cy="50" r="10" fill="#facc15"/><circle cx="50" cy="77" r="10" fill="#22c55e"/>`;
    case 'parking':
      return `<rect x="5" y="5" width="90" height="90" rx="10" fill="#1d4ed8"/>${textLines(['P'], '#ffffff', 58)}`;
    default:
      return `<rect x="4" y="4" width="92" height="92" rx="10" fill="#ffffff" stroke="#111827" stroke-width="3"/>${wrap()}`;
  }
}

export function signSVG(sign, { size = 96, className = '' } = {}) {
  const label = esc(sign.name || 'Segnale stradale');
  return `<svg class="sign-svg ${className}" width="${size}" height="${size}" viewBox="0 0 100 100" role="img" aria-label="${label}"><title>${label}</title>${shape(sign)}</svg>`;
}
