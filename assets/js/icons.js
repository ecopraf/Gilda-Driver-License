const PATHS = {
  home: '<path d="M3 10.8 12 3l9 7.8V20a1.5 1.5 0 0 1-1.5 1.5H15v-6.8H9v6.8H4.5A1.5 1.5 0 0 1 3 20z"/>',
  book: '<path d="M4 19.2A2.8 2.8 0 0 1 6.8 16.4H20V3.5H6.8A2.8 2.8 0 0 0 4 6.3z"/><path d="M4 19.2A2.8 2.8 0 0 0 6.8 22H20v-5.6"/>',
  signs: '<path d="M12 3 2.5 20.5h19z"/><path d="M12 9.2v4.6"/><circle cx="12" cy="17" r=".9" fill="currentColor" stroke="none"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/>',
  award: '<circle cx="12" cy="9" r="6"/><path d="m8.2 14.4-1.6 7 5.4-3 5.4 3-1.6-7"/>',
  chart: '<path d="M4 20V11"/><path d="M10 20V4"/><path d="M16 20v-6"/><path d="M2 20h20"/>',
  settings: '<path d="M4 7h10"/><path d="M18 7h2"/><circle cx="16" cy="7" r="2.2"/><path d="M4 17h4"/><path d="M12 17h8"/><circle cx="10" cy="17" r="2.2"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4.5 4.5"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20.5 14.5A8.6 8.6 0 0 1 9.5 3.5a8.6 8.6 0 1 0 11 11z"/>',
  flame: '<path d="M12 22c4.2 0 7-2.7 7-6.4 0-3.3-2.3-5.6-3.7-7.9-.7-1.2-1.2-2.4-1.3-3.7-2.4 1.5-3.5 4-3.3 6.2-1.2-.5-2-1.6-2.2-3.1C6.9 9.2 5 11.9 5 15.6 5 19.3 7.8 22 12 22z"/>',
  check: '<path d="m4 12.5 5 5L20 6.5"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  'arrow-right': '<path d="M4 12h15"/><path d="m13 6 6 6-6 6"/>',
  'arrow-left': '<path d="M20 12H5"/><path d="m11 6-6 6 6 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5.2l3.2 2"/>',
  play: '<path d="M8 5.5v13l11-6.5z"/>',
  bookmark: '<path d="M6 3.5h12V21l-6-4.2L6 21z"/>',
  download: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M4 20h16"/>',
  upload: '<path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M4 20h16"/>',
  trash: '<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 14h10l1-14"/><path d="M10 11v6M14 11v6"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 6"/><path d="M20 4v7h-7"/>',
  copy: '<rect x="8" y="8" width="11" height="11" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
  shield: '<path d="M12 3 5 6v6c0 4.2 2.9 7.7 7 9 4.1-1.3 7-4.8 7-9V6z"/><path d="m9 12 2 2 4-4"/>',
  alert: '<path d="M12 3 2.5 20.5h19z"/><path d="M12 9v5"/><circle cx="12" cy="17.4" r=".9" fill="currentColor" stroke="none"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><circle cx="12" cy="7.7" r=".9" fill="currentColor" stroke="none"/>',
  sparkles: '<path d="M12 3.5 13.6 9 19 10.6 13.6 12.2 12 17.7l-1.6-5.5L5 10.6 10.4 9z"/><path d="M18.5 16.5 19.3 19l2.5.8-2.5.8-.8 2.5-.8-2.5-2.5-.8 2.5-.8z"/>',
  'chevron-right': '<path d="m9 5 7 7-7 7"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="4" cy="6" r="1" fill="currentColor" stroke="none"/><circle cx="4" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="4" cy="18" r="1" fill="currentColor" stroke="none"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/>',
  'wifi-off': '<path d="M3 9a15 15 0 0 1 4.5-2.4M12 6c3.5 0 6.7 1.2 9 3.2"/><path d="M6 12.5a11 11 0 0 1 3-1.5M15.5 11.6c1 .3 2 .7 2.5 1"/><path d="M9 16a6 6 0 0 1 4.5-.9"/><circle cx="12" cy="19" r="1" fill="currentColor" stroke="none"/><path d="M3 3l18 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  lightbulb: '<path d="M9 18h6"/><path d="M10 21h4"/><path d="M8.2 14.2A6 6 0 1 1 15.8 14.2c-.8.7-1.2 1.4-1.3 2.3h-5c-.1-.9-.5-1.6-1.3-2.3z"/>',
  car: '<path d="m5 16-1-5 2-5h12l2 5-1 5"/><path d="M3 16h18v3H3z"/><circle cx="7.5" cy="18" r="1.6"/><circle cx="16.5" cy="18" r="1.6"/>',
  road: '<path d="M6 21 9 3M18 21 15 3"/><path d="M12 5v3M12 11v3M12 17v3"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/><path d="m3 17 9 5 9-5"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="16" rx="2.5"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
  trophy: '<path d="M8 4h8v4a4 4 0 0 1-8 0z"/><path d="M8 5H5v2a3 3 0 0 0 3 3M16 5h3v2a3 3 0 0 1-3 3"/><path d="M12 12v4M9 21h6M10 21v-3h4v3"/>',
  lock: '<rect x="4.5" y="10" width="15" height="10.5" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  logout: '<path d="M15 4h4a1.5 1.5 0 0 1 1.5 1.5v13A1.5 1.5 0 0 1 19 20h-4"/><path d="M10 8l-4 4 4 4M6 12h9"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  'book-open': '<path d="M12 6.5C10 4.8 7.5 4 4 4v14c3.5 0 6 .8 8 2.5 2-1.7 4.5-2.5 8-2.5V4c-3.5 0-6 .8-8 2.5z"/><path d="M12 6.5V20.5"/>'
};

export function icon(name, size = 20, extraClass = '') {
  const path = PATHS[name] || PATHS.info;
  return `<svg class="ico ${extraClass}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${path}</svg>`;
}

export function hasIcon(name) {
  return Object.prototype.hasOwnProperty.call(PATHS, name);
}
