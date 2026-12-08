const CANVAS = '#eef2f9';
const ROAD = '#4a5568';
const LINE = '#ffffff';
const CAR = '#4f46e5';
const CAR2 = '#0e7490';
const TEXT = '#334155';
const MUTED = '#64748b';
const ACCENT = '#e11d48';

const wrap = (body) => `<svg viewBox="0 0 640 360" role="img" xmlns="http://www.w3.org/2000/svg" style="background:${CANVAS};border-radius:12px">
  <rect width="640" height="360" fill="${CANVAS}"/>${body}</svg>`;

const label = (x, y, text, { size = 14, fill = TEXT, anchor = 'middle', weight = 700 } = {}) =>
  `<text x="${x}" y="${y}" font-family="Manrope, Inter, sans-serif" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}">${text}</text>`;

const car = (x, y, { rotate = 0, color = CAR, scale = 1 } = {}) => `
  <g transform="translate(${x} ${y}) rotate(${rotate}) scale(${scale})">
    <rect x="-16" y="-30" width="32" height="60" rx="9" fill="${color}"/>
    <rect x="-11" y="-21" width="22" height="15" rx="4" fill="#e0e7ff"/>
    <rect x="-11" y="6" width="22" height="10" rx="4" fill="#c7d2fe"/>
    <rect x="-18" y="-18" width="3" height="12" rx="1.5" fill="#f59e0b"/>
    <rect x="15" y="-18" width="3" height="12" rx="1.5" fill="#f59e0b"/>
  </g>`;

const arrow = (d, color = CAR, width = 3, dash = '') =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" ${dash ? `stroke-dasharray="${dash}"` : ''} marker-end="url(#arrow-${color.replace('#', '')})"/>`;

const defs = `
  <defs>
    <marker id="arrow-4f46e5" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0 0 8 4 0 8z" fill="#4f46e5"/></marker>
    <marker id="arrow-e11d48" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0 0 8 4 0 8z" fill="#e11d48"/></marker>
    <marker id="arrow-0e7490" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0 0 8 4 0 8z" fill="#0e7490"/></marker>
  </defs>`;

const diagrams = {
  'tipi-strada': () => wrap(`${defs}
    ${label(20, 30, 'Autostrada', { anchor: 'start' })}
    ${label(20, 50, 'due carreggiate separate', { anchor: 'start', size: 11, fill: MUTED, weight: 600 })}
    <rect x="180" y="16" width="430" height="46" fill="${ROAD}"/>
    <rect x="180" y="36" width="430" height="6" fill="#94a3b8"/>
    <rect x="180" y="16" width="430" height="3" fill="${LINE}"/><rect x="180" y="59" width="430" height="3" fill="${LINE}"/>
    <g stroke="${LINE}" stroke-width="2" stroke-dasharray="16 12"><line x1="285" y1="16" x2="285" y2="36"/><line x1="390" y1="16" x2="390" y2="36"/><line x1="495" y1="16" x2="495" y2="36"/><line x1="600" y1="16" x2="600" y2="36"/><line x1="285" y1="42" x2="285" y2="62"/><line x1="390" y1="42" x2="390" y2="62"/><line x1="495" y1="42" x2="495" y2="62"/><line x1="600" y1="42" x2="600" y2="62"/></g>

    ${label(20, 122, 'Extraurbana', { anchor: 'start' })}
    ${label(20, 142, 'una carreggiata, due sensi', { anchor: 'start', size: 11, fill: MUTED, weight: 600 })}
    <rect x="180" y="100" width="430" height="62" fill="${ROAD}"/>
    <rect x="180" y="100" width="430" height="3" fill="${LINE}"/><rect x="180" y="159" width="430" height="3" fill="${LINE}"/>
    <line x1="180" y1="131" x2="610" y2="131" stroke="${LINE}" stroke-width="3" stroke-dasharray="22 16"/>
    ${car(300, 131, { rotate: 90, scale: .55 })}
    ${car(480, 131, { rotate: -90, color: CAR2, scale: .55 })}

    ${label(20, 240, 'Urbana', { anchor: 'start' })}
    ${label(20, 260, 'marciapiedi, attraversamenti', { anchor: 'start', size: 11, fill: MUTED, weight: 600 })}
    <rect x="180" y="205" width="430" height="14" fill="#cbd5e1"/>
    <rect x="180" y="245" width="430" height="14" fill="#cbd5e1"/>
    <rect x="180" y="219" width="430" height="26" fill="${ROAD}"/>
    <g fill="${LINE}"><rect x="430" y="219" width="9" height="26"/><rect x="448" y="219" width="9" height="26"/><rect x="466" y="219" width="9" height="26"/><rect x="484" y="219" width="9" height="26"/></g>
    ${car(300, 232, { rotate: 90, scale: .5 })}
    ${label(320, 320, 'Più è alta la velocità consentita, più cambiano spazio di frenata e distanza di sicurezza.', { size: 12, fill: MUTED, weight: 600 })}
  `),

  'incrocio-destra': () => wrap(`${defs}
    <rect x="0" y="140" width="640" height="100" fill="${ROAD}"/>
    <rect x="270" y="0" width="100" height="360" fill="${ROAD}"/>
    <g stroke="${LINE}" stroke-width="3" stroke-dasharray="18 14">
      <line x1="0" y1="190" x2="270" y2="190"/><line x1="370" y1="190" x2="640" y2="190"/>
      <line x1="320" y1="0" x2="320" y2="140"/><line x1="320" y1="240" x2="320" y2="360"/>
    </g>
    ${car(320, 305)}
    ${car(505, 190, { rotate: -90, color: CAR2 })}
    ${arrow('M320 268 L320 216', '#4f46e5')}
    ${arrow('M470 190 L414 190', '#0e7490')}
    <circle cx="320" cy="190" r="7" fill="#fbbf24"/>
    ${label(344, 322, 'A', { size: 18 })}
    ${label(524, 168, 'B', { size: 18, fill: CAR2 })}
    ${label(320, 40, 'A deve dare la precedenza a B', { size: 18 })}
    ${label(320, 62, 'B arriva dalla destra di A', { size: 12, fill: MUTED, weight: 600 })}
    ${label(320, 338, 'Regola generale: senza segnali, si dà precedenza a chi viene da destra.', { size: 12, fill: MUTED, weight: 600 })}
  `),

  rotatoria: () => wrap(`${defs}
    <circle cx="320" cy="170" r="120" fill="${ROAD}"/>
    <circle cx="320" cy="170" r="52" fill="#86a37a"/>
    <circle cx="320" cy="170" r="52" fill="none" stroke="#f8fafc" stroke-width="4"/>
    <rect x="270" y="270" width="100" height="90" fill="${ROAD}"/>
    <rect x="270" y="270" width="100" height="90" fill="${ROAD}"/>
    ${arrow('M300 292 C300 240 240 226 250 178 C258 138 300 126 340 134', '#4f46e5')}
    ${car(320, 290, { scale: .8 })}
    ${car(392, 132, { rotate: 40, color: CAR2, scale: .7 })}
    ${label(320, 56, 'Rotatoria: chi è già dentro ha la precedenza', { size: 17 })}
    ${label(320, 80, 'All’ingresso dai la precedenza a chi sta percorrendo l’anello', { size: 12, fill: MUTED, weight: 600 })}
    ${label(320, 352, 'Si percorre in senso antiorario e si segnala l’uscita con l’indicatore destro.', { size: 12, fill: MUTED, weight: 600 })}
  `),

  distanza: () => wrap(`${defs}
    <rect x="0" y="120" width="640" height="120" fill="${ROAD}"/>
    <line x1="0" y1="180" x2="640" y2="180" stroke="${LINE}" stroke-width="3" stroke-dasharray="20 14"/>
    ${car(150, 180, { rotate: 90 })}
    ${car(470, 180, { rotate: 90, color: CAR2 })}
    <line x1="190" y1="96" x2="430" y2="96" stroke="${ACCENT}" stroke-width="2.5"/>
    <line x1="190" y1="88" x2="190" y2="104" stroke="${ACCENT}" stroke-width="2.5"/>
    <line x1="430" y1="88" x2="430" y2="104" stroke="${ACCENT}" stroke-width="2.5"/>
    ${label(310, 84, 'spazio di reazione + spazio di frenata', { size: 12, fill: ACCENT })}
    ${label(320, 300, 'La distanza di sicurezza non è un numero fisso: cresce con la velocità,', { size: 13, weight: 600 })}
    ${label(320, 320, 'con il fondo bagnato, con il carico e con la stanchezza del conducente.', { size: 13, weight: 600 })}
    ${label(320, 278, 'Almeno 1 secondo di spazio libero davanti a te', { size: 16 })}
  `),

  sorpasso: () => wrap(`${defs}
    <rect x="0" y="110" width="640" height="150" fill="${ROAD}"/>
    <rect x="0" y="108" width="640" height="3" fill="${LINE}"/>
    <rect x="0" y="259" width="640" height="3" fill="${LINE}"/>
    <line x1="0" y1="185" x2="640" y2="185" stroke="${LINE}" stroke-width="3" stroke-dasharray="24 16"/>
    ${car(200, 148, { rotate: 90, color: CAR2 })}
    ${car(360, 222, { rotate: 90 })}
    ${arrow('M250 140 C360 120 460 140 540 160', '#e11d48', 3)}
    ${label(470, 108, 'sorpasso a sinistra', { size: 12, fill: ACCENT })}
    ${label(320, 305, 'Segnala, controlla specchietti e angolo cieco, poi supera senza superare i limiti.', { size: 12, fill: MUTED, weight: 600 })}
    ${label(320, 325, 'Rientra solo quando vedi l’auto superata nello specchietto retrovisore.', { size: 12, fill: MUTED, weight: 600 })}
    ${label(320, 44, 'Il sorpasso si fa a sinistra', { size: 18 })}
  `),

  'spazio-arresto': () => wrap(`${defs}
    ${label(320, 34, 'Spazio di arresto indicativo su asfalto asciutto', { size: 17 })}
    ${label(60, 300, '0', { size: 11, fill: MUTED })}
    <line x1="60" y1="290" x2="600" y2="290" stroke="#94a3b8" stroke-width="2"/>
    ${[[50, 30, 120, '#22c55e'], [90, 80, 240, '#f59e0b'], [130, 170, 330, '#e11d48']].map(([speed, meters, x, color]) => {
      const width = Math.round((meters / 180) * 380);
      return `<g>
        <rect x="120" y="${280 - (speed === 50 ? 60 : speed === 90 ? 130 : 210)}" width="${width}" height="${speed === 50 ? 44 : speed === 90 ? 74 : 110}" rx="8" fill="${color}" opacity=".85"/>
        ${label(120 + width / 2, 280 - (speed === 50 ? 60 : speed === 90 ? 130 : 210) + (speed === 50 ? 28 : speed === 90 ? 44 : 62), `${meters} m`, { size: 16, fill: '#fff' })}
        ${label(70, 280 - (speed === 50 ? 60 : speed === 90 ? 130 : 210) + 30, `${speed}`, { size: 16 })}
        ${label(70, 280 - (speed === 50 ? 60 : speed === 90 ? 130 : 210) + 46, 'km/h', { size: 10, fill: MUTED })}
      </g>`;
    }).join('')}
    ${label(320, 330, 'Valori didattici arrotondati: non sono una garanzia, dipendono da pneumatici, fondo e riflessi.', { size: 11, fill: MUTED, weight: 600 })}
  `),

  carico: () => wrap(`${defs}
    <rect x="0" y="270" width="640" height="20" fill="#cbd5e1"/>
    ${label(320, 34, 'Carico sporgente: massimo 3/10 della lunghezza del veicolo', { size: 17 })}
    <g transform="translate(210 250)">
      <path d="M-90 0 L-70 -80 L70 -80 L90 0 Z" fill="${CAR}"/>
      <rect x="-58" y="-72" width="116" height="34" rx="6" fill="#c7d2fe"/>
      <circle cx="-52" cy="2" r="18" fill="#1f2937"/><circle cx="52" cy="2" r="18" fill="#1f2937"/>
      <circle cx="-52" cy="2" r="7" fill="#94a3b8"/><circle cx="52" cy="2" r="7" fill="#94a3b8"/>
      <rect x="90" y="-56" width="220" height="10" fill="#a16207"/>
      <rect x="90" y="-70" width="220" height="14" fill="#d97706"/>
    </g>
    <line x1="300" y1="186" x2="520" y2="186" stroke="${ACCENT}" stroke-width="2.5"/>
    <line x1="300" y1="178" x2="300" y2="194" stroke="${ACCENT}" stroke-width="2.5"/>
    <line x1="520" y1="178" x2="520" y2="194" stroke="${ACCENT}" stroke-width="2.5"/>
    ${label(410, 174, 'max 3/10', { size: 12, fill: ACCENT })}
    <g transform="translate(548 208)">
      <rect x="0" y="0" width="34" height="34" fill="#fff" stroke="#111" stroke-width="2"/>
      <path d="M0 0 L34 34 M34 0 L0 34" stroke="#e11d48" stroke-width="6"/>
      <path d="M0 17 L34 17 M17 0 L17 34" stroke="#fff" stroke-width="2"/>
    </g>
    ${label(565, 262, 'pannello', { size: 10, fill: MUTED })}
    ${label(320, 318, 'Se il carico sporge posteriormente oltre il limite o non è visibile, va segnalato con il pannello.', { size: 11, fill: MUTED, weight: 600 })}
  `),

  cinture: () => wrap(`${defs}
    ${label(320, 32, 'La cintura passa su spalla e bacino, mai sotto il braccio', { size: 17 })}
    <g transform="translate(250 90)">
      <rect x="0" y="0" width="150" height="60" rx="14" fill="#cbd5e1"/>
      <rect x="18" y="52" width="114" height="140" rx="18" fill="#cbd5e1"/>
      <rect x="18" y="190" width="114" height="24" rx="10" fill="#94a3b8"/>
      <path d="M132 62 L36 210" stroke="${ACCENT}" stroke-width="10" stroke-linecap="round"/>
      <path d="M30 214 L142 214" stroke="${ACCENT}" stroke-width="10" stroke-linecap="round"/>
      <circle cx="132" cy="62" r="7" fill="#7f1d1d"/>
      <circle cx="30" cy="214" r="7" fill="#7f1d1d"/>
      ${label(158, 120, 'spalla', { size: 11, fill: MUTED, anchor: 'start' })}
      ${label(158, 200, 'bacino', { size: 11, fill: MUTED, anchor: 'start' })}
    </g>
    ${label(320, 330, 'Il seggiolino per bambini va scelto in base a peso e altezza; se è rivolto all’indietro, disattiva l’airbag frontale.', { size: 11, fill: MUTED, weight: 600 })}
  `),

  fermata: () => wrap(`${defs}
    <rect x="0" y="0" width="640" height="360" fill="${CANVAS}"/>
    <rect x="0" y="250" width="640" height="110" fill="${ROAD}"/>
    <rect x="0" y="238" width="640" height="14" fill="#cbd5e1"/>
    <line x1="0" y1="252" x2="640" y2="252" stroke="${LINE}" stroke-width="3"/>
    <rect x="120" y="206" width="10" height="46" fill="#64748b"/>
    <circle cx="125" cy="200" r="12" fill="#1d4ed8"/>
    ${label(125, 205, 'P', { size: 13, fill: '#fff' })}
    ${label(125, 178, 'fermata bus', { size: 11, fill: MUTED })}
    <g fill="${LINE}"><rect x="430" y="250" width="12" height="38"/><rect x="452" y="250" width="12" height="38"/><rect x="474" y="250" width="12" height="38"/><rect x="496" y="250" width="12" height="38"/></g>
    ${label(470, 232, 'attraversamento', { size: 11, fill: MUTED })}
    <line x1="125" y1="300" x2="430" y2="300" stroke="${ACCENT}" stroke-width="2"/>
    <line x1="125" y1="292" x2="125" y2="308" stroke="${ACCENT}" stroke-width="2"/>
    <line x1="430" y1="292" x2="430" y2="308" stroke="${ACCENT}" stroke-width="2"/>
    ${label(277, 292, 'distanza minima', { size: 11, fill: ACCENT })}
    ${label(320, 62, 'Dove non puoi fermarti né sostare', { size: 18 })}
    ${label(320, 88, 'Incoroci, attraversamenti, curve e dossi: almeno 5 metri prima.', { size: 12, fill: MUTED, weight: 600 })}
    ${label(320, 108, 'Fermate dei mezzi pubblici: la sosta è vietata a meno di 15 metri.', { size: 12, fill: MUTED, weight: 600 })}
    ${label(320, 340, 'Non creare pericolo o intralcio: la sosta deve lasciare libero il passaggio.', { size: 11, fill: MUTED, weight: 600 })}
  `),

  luci: () => wrap(`${defs}
    ${label(320, 34, 'Quando accendere i fari', { size: 18 })}
    <g transform="translate(190 190)">
      <path d="M-80 0 L-60 -46 L60 -46 L80 0 Z" fill="${CAR}"/>
      <rect x="-44" y="-40" width="54" height="24" rx="5" fill="#c7d2fe"/>
      <circle cx="-62" cy="4" r="17" fill="#1f2937"/><circle cx="62" cy="4" r="17" fill="#1f2937"/>
      <rect x="78" y="-30" width="10" height="16" rx="4" fill="#fde68a"/>
    </g>
    <path d="M280 168 L520 128 L520 168 Z" fill="#fde68a" opacity=".55"/>
    <path d="M280 182 L560 200 L560 250 Z" fill="#fbbf24" opacity=".35"/>
    ${label(430, 120, 'abbaglianti: solo strada libera', { size: 11, fill: MUTED })}
    ${label(440, 268, 'anabbaglianti: sempre fuori città, in galleria, con pioggia o nebbia', { size: 11, fill: MUTED })}
    ${label(320, 320, 'I fendinebbia posteriori si usano solo quando la visibilità è inferiore a 50 m.', { size: 11, fill: MUTED, weight: 600 })}
  `)
};

export function hasDiagram(name) {
  return Object.prototype.hasOwnProperty.call(diagrams, name);
}

export function diagramSVG(name) {
  const build = diagrams[name];
  if (!build) return '';
  return build();
}
