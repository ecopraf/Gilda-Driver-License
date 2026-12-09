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

const sideCar = (x, y, { color = CAR, scale = 1 } = {}) => `
  <g transform="translate(${x} ${y}) scale(${scale})">
    <ellipse cx="0" cy="4" rx="80" ry="6" fill="#0f172a" opacity=".12"/>
    <circle cx="-52" cy="2" r="17" fill="#1f2937"/>
    <circle cx="-52" cy="2" r="8" fill="#94a3b8"/>
    <circle cx="-52" cy="2" r="3.5" fill="#e2e8f0"/>
    <circle cx="52" cy="2" r="17" fill="#1f2937"/>
    <circle cx="52" cy="2" r="8" fill="#94a3b8"/>
    <circle cx="52" cy="2" r="3.5" fill="#e2e8f0"/>
    <path d="M-84 -8 L-84 -26 Q-84 -32 -76 -33 L-48 -36 L-30 -58 Q-26 -63 -18 -63 L16 -63 Q26 -63 32 -55 L48 -36 L72 -33 Q82 -31 84 -20 L84 -8 Q84 0 76 0 L-76 0 Q-84 0 -84 -8 Z" fill="${color}"/>
    <path d="M-44 -36 L-28 -58 Q-25 -61 -20 -61 L-8 -61 L-8 -36 Z" fill="#e0e7ff"/>
    <path d="M-2 -61 L16 -61 Q22 -61 26 -55 L38 -36 L-2 -36 Z" fill="#e0e7ff"/>
    <rect x="-8" y="-61" width="6" height="25" fill="${color}"/>
    <path d="M-2 -34 L-2 -10" stroke="#3730a3" stroke-width="1.5" opacity=".35"/>
    <rect x="-30" y="-27" width="10" height="3" rx="1.5" fill="#c7d2fe"/>
    <rect x="8" y="-27" width="10" height="3" rx="1.5" fill="#c7d2fe"/>
    <path d="M34 -42 L42 -40 L40 -35 L34 -37 Z" fill="${color}"/>
    <path d="M72 -30 Q82 -28 83 -18 L83 -10 L72 -10 Z" fill="#fde68a"/>
    <rect x="-84" y="-29" width="5" height="12" rx="2" fill="#f87171"/>
    <rect x="77" y="-14" width="6" height="5" rx="2" fill="#cbd5e1" opacity=".8"/>
  </g>`;

const van = (x, y, { color = CAR, scale = 1 } = {}) => `
  <g transform="translate(${x} ${y}) scale(${scale})">
    <ellipse cx="0" cy="4" rx="140" ry="7" fill="#0f172a" opacity=".12"/>
    <circle cx="-80" cy="2" r="22" fill="#1f2937"/>
    <circle cx="-80" cy="2" r="10" fill="#94a3b8"/>
    <circle cx="-80" cy="2" r="4" fill="#e2e8f0"/>
    <circle cx="88" cy="2" r="22" fill="#1f2937"/>
    <circle cx="88" cy="2" r="10" fill="#94a3b8"/>
    <circle cx="88" cy="2" r="4" fill="#e2e8f0"/>
    <path d="M-135 0 L-135 -92 Q-135 -104 -122 -104 L58 -104 Q70 -104 76 -94 L92 -60 Q97 -52 108 -50 L123 -44 Q135 -42 135 -28 L135 0 Q135 6 127 6 L-127 6 Q-135 6 -135 0 Z" fill="${color}"/>
    <path d="M-118 -92 L-118 -8" stroke="#3730a3" stroke-width="1.5" opacity=".35"/>
    <path d="M-20 -96 L-20 -8" stroke="#3730a3" stroke-width="1.5" opacity=".25"/>
    <path d="M60 -98 L74 -98 L90 -62 L60 -62 Z" fill="#e0e7ff"/>
    <rect x="-92" y="-86" width="55" height="34" rx="5" fill="#e0e7ff" opacity=".9"/>
    <rect x="-2" y="-52" width="14" height="4" rx="2" fill="#c7d2fe"/>
    <path d="M120 -40 Q132 -38 134 -26 L134 -18 L120 -18 Z" fill="#fde68a"/>
    <rect x="-135" y="-42" width="6" height="16" rx="2" fill="#f87171"/>
    <rect x="126" y="-16" width="9" height="8" rx="2" fill="#cbd5e1" opacity=".8"/>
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
    ${label(120, 28, 'Autostrada')}
    ${label(120, 46, 'due carreggiate separate', { size: 11, fill: MUTED, weight: 600 })}
    ${label(320, 28, 'Extraurbana')}
    ${label(320, 46, 'una carreggiata', { size: 11, fill: MUTED, weight: 600 })}
    ${label(320, 60, 'due sensi', { size: 11, fill: MUTED, weight: 600 })}
    ${label(520, 28, 'Urbana')}
    ${label(520, 46, 'marciapiedi', { size: 11, fill: MUTED, weight: 600 })}
    ${label(520, 60, 'attraversamenti', { size: 11, fill: MUTED, weight: 600 })}

    <rect x="45" y="76" width="150" height="244" fill="${ROAD}"/>
    <rect x="112" y="76" width="16" height="244" fill="#94a3b8"/>
    <g stroke="${LINE}" stroke-width="3">
      <line x1="45" y1="76" x2="45" y2="320"/>
      <line x1="112" y1="76" x2="112" y2="320"/>
      <line x1="128" y1="76" x2="128" y2="320"/>
      <line x1="195" y1="76" x2="195" y2="320"/>
    </g>
    ${car(78, 250, { rotate: 180, color: CAR2, scale: .65 })}
    ${car(162, 165, { scale: .65 })}

    <rect x="245" y="76" width="150" height="244" fill="${ROAD}"/>
    <line x1="245" y1="76" x2="245" y2="320" stroke="${LINE}" stroke-width="3"/>
    <line x1="395" y1="76" x2="395" y2="320" stroke="${LINE}" stroke-width="3"/>
    <line x1="320" y1="76" x2="320" y2="320" stroke="${LINE}" stroke-width="3" stroke-dasharray="22 16"/>
    ${car(282, 260, { rotate: 180, color: CAR2, scale: .7 })}
    ${car(358, 160, { scale: .7 })}

    <rect x="430" y="76" width="15" height="244" fill="#cbd5e1"/>
    <rect x="595" y="76" width="15" height="244" fill="#cbd5e1"/>
    <rect x="445" y="76" width="150" height="244" fill="${ROAD}"/>
    <line x1="445" y1="76" x2="445" y2="320" stroke="${LINE}" stroke-width="3"/>
    <line x1="595" y1="76" x2="595" y2="320" stroke="${LINE}" stroke-width="3"/>
    ${car(555, 150, { scale: .65 })}
    <g fill="${LINE}">${Array.from({ length: 8 }, (_, i) => `<rect x="${455 + i * 17}" y="240" width="9" height="26"/>`).join('')}</g>
    ${label(520, 230, 'attraversamento', { size: 10, fill: '#f8fafc', weight: 600 })}
    ${label(320, 344, 'Più è alta la velocità consentita, più cambiano spazio di frenata e distanza di sicurezza.', { size: 11, fill: MUTED, weight: 600 })}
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
    ${label(250, 300, 'A', { size: 18, anchor: 'end' })}
    ${label(505, 126, 'B', { size: 18, fill: CAR2 })}
    ${label(145, 36, 'A deve dare la precedenza a B', { size: 14 })}
    ${label(145, 58, 'B arriva dalla destra di A', { size: 11, fill: MUTED, weight: 600 })}
    ${label(135, 320, 'Regola generale: senza segnali,', { size: 11, fill: MUTED, weight: 600 })}
    ${label(135, 338, 'si dà precedenza a chi viene da destra.', { size: 11, fill: MUTED, weight: 600 })}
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
    ${label(320, 24, 'Rotatoria: chi è già dentro ha la precedenza', { size: 17 })}
    ${label(320, 42, 'All’ingresso dai la precedenza a chi sta percorrendo l’anello', { size: 12, fill: MUTED, weight: 600 })}
    ${label(515, 312, 'Si percorre in senso antiorario', { size: 11, fill: MUTED, weight: 600 })}
    ${label(515, 328, 'e si segnala l’uscita', { size: 11, fill: MUTED, weight: 600 })}
    ${label(515, 344, 'con l’indicatore destro.', { size: 11, fill: MUTED, weight: 600 })}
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
    <g>
      <rect x="160" y="208" width="76" height="12" rx="3" fill="#b45309"/>
      <rect x="160" y="222" width="76" height="12" rx="3" fill="#d97706"/>
      <rect x="160" y="236" width="76" height="12" rx="3" fill="#f59e0b"/>
      <rect x="196" y="204" width="5" height="48" fill="${ACCENT}"/>
      ${van(365, 250)}
      <g transform="translate(126 218)">
        <defs><clipPath id="pannello-carico"><rect x="1" y="1" width="32" height="32"/></clipPath></defs>
        <rect x="0" y="0" width="34" height="34" fill="#fff" stroke="#111" stroke-width="2"/>
        <g clip-path="url(#pannello-carico)">
          <path d="M-16 16 L16 -16 M-8 32 L32 -8 M0 40 L40 0 M8 48 L48 8" stroke="${ACCENT}" stroke-width="7"/>
        </g>
        <rect x="0" y="0" width="34" height="34" fill="none" stroke="#111" stroke-width="2"/>
      </g>
      ${label(198, 198, 'carico', { size: 11, fill: MUTED })}
      ${label(143, 270, 'pannello', { size: 10, fill: MUTED })}
    </g>
    <line x1="160" y1="292" x2="230" y2="292" stroke="${ACCENT}" stroke-width="2.5"/>
    <line x1="160" y1="284" x2="160" y2="300" stroke="${ACCENT}" stroke-width="2.5"/>
    <line x1="230" y1="284" x2="230" y2="300" stroke="${ACCENT}" stroke-width="2.5"/>
    ${label(195, 310, 'sporgenza max 3/10', { size: 11, fill: ACCENT })}
    ${label(320, 334, 'Se il carico sporge posteriormente oltre il limite o non è visibile, va segnalato con il pannello.', { size: 11, fill: MUTED, weight: 600 })}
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
    ${label(320, 320, 'Il seggiolino per bambini va scelto in base a peso e altezza.', { size: 11, fill: MUTED, weight: 600 })}
    ${label(320, 338, 'Se è rivolto all’indietro, disattiva l’airbag frontale.', { size: 11, fill: MUTED, weight: 600 })}
  `),

  fermata: () => wrap(`${defs}
    ${label(320, 30, 'Dove non puoi fermarti né sostare', { size: 18 })}
    ${label(320, 52, 'Tre regole da non confondere', { size: 12, fill: MUTED, weight: 600 })}

    <rect x="30" y="80" width="180" height="235" rx="16" fill="#f8fafc" stroke="#dbe3ef"/>
    <rect x="230" y="80" width="180" height="235" rx="16" fill="#f8fafc" stroke="#dbe3ef"/>
    <rect x="430" y="80" width="180" height="235" rx="16" fill="#f8fafc" stroke="#dbe3ef"/>

    ${label(120, 108, 'In città', { size: 14 })}
    <rect x="105" y="125" width="30" height="115" fill="${ROAD}"/>
    <rect x="55" y="175" width="130" height="30" fill="${ROAD}"/>
    <line x1="120" y1="125" x2="120" y2="240" stroke="${LINE}" stroke-width="2" stroke-dasharray="8 7"/>
    <line x1="55" y1="190" x2="185" y2="190" stroke="${LINE}" stroke-width="2" stroke-dasharray="8 7"/>
    <line x1="135" y1="160" x2="165" y2="160" stroke="${ACCENT}" stroke-width="2"/>
    <line x1="135" y1="154" x2="135" y2="166" stroke="${ACCENT}" stroke-width="2"/>
    <line x1="165" y1="154" x2="165" y2="166" stroke="${ACCENT}" stroke-width="2"/>
    ${label(150, 150, '5 m', { size: 11, fill: ACCENT })}
    ${label(120, 270, 'dall’incrocio', { size: 12, fill: MUTED, weight: 600 })}
    ${label(120, 292, 'salvo diversa segnalazione', { size: 10, fill: MUTED, weight: 500 })}

    ${label(320, 108, 'Sulle strisce', { size: 14 })}
    <rect x="300" y="125" width="40" height="115" fill="${ROAD}"/>
    <g fill="${LINE}">
      <rect x="305" y="145" width="30" height="10"/>
      <rect x="305" y="165" width="30" height="10"/>
      <rect x="305" y="185" width="30" height="10"/>
      <rect x="305" y="205" width="30" height="10"/>
    </g>
    ${label(320, 270, 'divieto diretto', { size: 12, fill: MUTED, weight: 600 })}
    ${label(320, 292, 'nessun “5 m” generale', { size: 10, fill: MUTED, weight: 500 })}

    ${label(520, 108, 'Fermata bus', { size: 14 })}
    <rect x="450" y="130" width="8" height="78" fill="#64748b"/>
    <circle cx="454" cy="126" r="12" fill="#1d4ed8"/>
    ${label(454, 131, 'P', { size: 12, fill: '#fff' })}
    <line x1="470" y1="160" x2="568" y2="160" stroke="${ACCENT}" stroke-width="2"/>
    <line x1="470" y1="154" x2="470" y2="166" stroke="${ACCENT}" stroke-width="2"/>
    <line x1="568" y1="154" x2="568" y2="166" stroke="${ACCENT}" stroke-width="2"/>
    ${label(520, 150, '15 m', { size: 11, fill: ACCENT })}
    ${label(530, 230, 'sosta vietata', { size: 12, fill: MUTED, weight: 600 })}
    ${label(530, 248, 'se non delimitata', { size: 10, fill: MUTED, weight: 500 })}
    ${label(520, 275, 'solo per la sosta', { size: 10, fill: MUTED, weight: 500 })}
    ${label(520, 293, 'non per la fermata breve', { size: 10, fill: MUTED, weight: 500 })}

    ${label(320, 340, 'Curve e dossi: divieto sempre. Fuori città: divieto anche in prossimità delle intersezioni.', { size: 11, fill: MUTED, weight: 600 })}
  `),

  luci: () => wrap(`${defs}
    ${label(320, 34, 'Quando accendere i fari', { size: 18 })}
    ${sideCar(190, 190)}
    <path d="M280 168 L520 128 L520 168 Z" fill="#fde68a" opacity=".55"/>
    <path d="M280 182 L560 200 L560 250 Z" fill="#fbbf24" opacity=".35"/>
    ${label(430, 120, 'abbaglianti: solo strada libera', { size: 11, fill: MUTED })}
    ${label(420, 260, 'anabbaglianti:', { size: 11, fill: MUTED, anchor: 'start' })}
    ${label(420, 276, 'fuori città, in galleria,', { size: 11, fill: MUTED, anchor: 'start' })}
    ${label(420, 292, 'con pioggia o nebbia', { size: 11, fill: MUTED, anchor: 'start' })}
    ${label(320, 320, 'I fendinebbia posteriori si usano solo quando la visibilità è inferiore a 50 m.', { size: 11, fill: MUTED, weight: 600 })}
  `)
};

const DIAGRAM_LABELS = {
  'tipi-strada': 'Confronto tra autostrada, strada extraurbana e strada urbana',
  'incrocio-destra': 'Incrocio senza segnali: precedenza a destra',
  rotatoria: 'Rotatoria: precedenza a chi è già nell’anello',
  distanza: 'Distanza di sicurezza e spazio di arresto',
  sorpasso: 'Sorpasso a sinistra e rientro',
  'spazio-arresto': 'Spazio di arresto a 50, 90 e 130 km/h',
  carico: 'Carico e ingombro della carreggiata',
  cinture: 'Cinture di sicurezza e seggiolini',
  fermata: 'Fermata, sosta e divieti',
  luci: 'Uso dei fari e dei fendinebbia'
};

export function hasDiagram(name) {
  return Object.prototype.hasOwnProperty.call(diagrams, name);
}

export function diagramSVG(name) {
  const build = diagrams[name];
  if (!build) return '';
  const label = DIAGRAM_LABELS[name] || 'Schema esplicativo';
  return build().replace('role="img"', `role="img" aria-label="${label}"`);
}
