import { data, loadExplanations, topicLabel } from '../data.js';
import { store } from '../store.js';
import { icon } from '../icons.js';
import { el, escapeHtml, ring, progressBar, emptyState, masteryBadge } from '../ui.js';
import { availableFor, QUIZ_MODES } from '../core/quiz.js';
import { topicBreakdown, overallAccuracy, levelInfo, weakTopics } from '../core/stats.js';
import { pct } from '../core/format.js';

const MODE_CARDS = [
  { mode: 'programmato', icon: 'clock', label: 'Ripasso programmato', detail: 'Le revisioni di oggi', tone: 'warn' },
  { mode: 'intelligente', icon: 'sparkles', label: 'Ripasso intelligente', detail: 'Scadenze, errori e sicurezza', tone: 'accent' },
  { mode: 'rapido', icon: 'play', label: 'Quiz rapido', detail: '5 domande', tone: '' },
  { mode: 'standard', icon: 'target', label: 'Quiz da 10', detail: 'Misto su tutto il programma', tone: 'accent' },
  { mode: 'lungo', icon: 'layers', label: 'Quiz da 20', detail: 'Sessione più lunga', tone: '' },
  { mode: 'misto', icon: 'list', label: 'Quiz misto', detail: '10 domande senza ripetizioni', tone: '' },
  { mode: 'errori', icon: 'refresh', label: 'Ripassa gli errori', detail: 'Solo ciò che hai sbagliato', tone: 'danger' },
  { mode: 'fragili', icon: 'shield', label: 'Domande fragili', detail: 'Le conoscenze meno stabili', tone: 'warn' },
  { mode: 'nuove', icon: 'sparkles', label: 'Mai affrontate', detail: 'Scopri domande nuove', tone: 'success' },
  { mode: 'segnalibri', icon: 'bookmark', label: 'Domande salvate', detail: 'Il tuo elenco personale', tone: 'warn' },
  { mode: 'adattivo', icon: 'shield', label: 'Allenamento adattivo', detail: 'Priorità alle tue lacune', tone: 'accent' }
];

export async function render() {
  loadExplanations().catch(() => {});
  const state = store.state;
  const accuracy = overallAccuracy(state);
  const level = levelInfo(state, data.lessons);
  const topics = topicBreakdown(state, data.topics);
  const weak = weakTopics(state, data.topics, 3);
  const mistakes = availableFor(data.questions, state, 'errori');
  const unseen = availableFor(data.questions, state, 'nuove');
  const flagged = availableFor(data.questions, state, 'segnalibri');
  const due = availableFor(data.questions, state, 'programmato');
  const fragile = availableFor(data.questions, state, 'fragili');
  const intelligent = availableFor(data.questions, state, 'intelligente');
  const counts = { programmato: due, errori: mistakes, nuove: unseen, segnalibri: flagged, fragili: fragile, intelligente: intelligent };
  const activeTopics = topics.filter((topic) => topic.seen > 0).length;
  const smartTopic = weak[0] || topics.find((topic) => !topic.seen) || topics[0];

  const smartCard = due > 0 ? `
    <div class="card" style="background:linear-gradient(135deg,var(--warn-soft),transparent);border-color:color-mix(in srgb,var(--warn) 25%,var(--line))">
      <div class="row" style="gap:14px;align-items:flex-start;flex-wrap:wrap">
        <div class="stat__icon stat__icon--warn">${icon('clock', 20)}</div>
        <div style="flex:1;min-width:220px">
          <div class="card__title">Ripasso programmato</div>
          <p class="small muted" style="margin:4px 0 10px">Hai ${due} ${due === 1 ? 'domanda in scadenza' : 'domande in scadenza'} oggi. Il piano di memoria te le ripropone nel momento in cui rischi di dimenticarle.</p>
          <div class="row" style="gap:8px;flex-wrap:wrap">
            <a class="btn btn--primary" href="#/quiz/avvia/programmato">${icon('play', 16)} Ripassa ora</a>
            ${mistakes ? `<a class="btn btn--ghost" href="#/quiz/avvia/errori">${icon('refresh', 16)} Ripassa gli errori</a>` : ''}
          </div>
        </div>
        <div class="badge badge--warn" style="align-self:center">${due} in scadenza</div>
      </div>
    </div>` : mistakes > 0 ? `
    <div class="card" style="background:linear-gradient(135deg,var(--primary-soft),transparent);border-color:color-mix(in srgb,var(--primary) 25%,var(--line))">
      <div class="row" style="gap:14px;align-items:flex-start;flex-wrap:wrap">
        <div class="stat__icon">${icon('refresh', 20)}</div>
        <div style="flex:1;min-width:220px">
          <div class="card__title">Ripasso intelligente</div>
          <p class="small muted" style="margin:4px 0 10px">Hai ${mistakes} ${mistakes === 1 ? 'domanda da rivedere' : 'domande da rivedere'}. Ripartire dagli errori è il modo più veloce per migliorare.</p>
          <div class="row" style="gap:8px;flex-wrap:wrap">
            <a class="btn btn--primary" href="#/quiz/avvia/errori">${icon('play', 16)} Ripassa gli errori</a>
            ${weak[0] ? `<a class="btn btn--ghost" href="#/quiz/avvia/argomento?topic=${encodeURIComponent(weak[0].id)}">${icon('target', 16)} Rinforza ${escapeHtml(weak[0].short || weak[0].label)}</a>` : ''}
          </div>
        </div>
        <div class="badge badge--danger" style="align-self:center">${mistakes} da rivedere</div>
      </div>
    </div>` : `
    <div class="card">
      <div class="row" style="gap:14px;align-items:flex-start;flex-wrap:wrap">
        <div class="stat__icon stat__icon--success">${icon('check', 20)}</div>
        <div style="flex:1;min-width:220px">
          <div class="card__title">Nessun errore da ripassare</div>
          <p class="small muted" style="margin:4px 0 10px">Ottimo segnale. Continua con un quiz misto o affronta le domande che non hai mai visto.</p>
          <div class="row" style="gap:8px;flex-wrap:wrap">
            <a class="btn btn--primary" href="#/quiz/avvia/adattivo">${icon('shield', 16)} Allenamento adattivo</a>
            <a class="btn btn--ghost" href="#/quiz/avvia/nuove">${icon('sparkles', 16)} ${unseen} domande mai viste</a>
          </div>
        </div>
      </div>
    </div>`;

  const scenarioCard = `
    <a class="mode-card" href="#/scenari">
      <div class="mode-card__icon stat__icon--accent">${icon('road', 20)}</div>
      <div style="min-width:0">
        <b>Scenari di guida</b>
        <span>Situazioni reali · ${data.scenarios.length} disponibili</span>
      </div>
      <div class="mode-card__go">${icon('chevron-right', 18)}</div>
    </a>`;

  const modeCards = scenarioCard + MODE_CARDS.map((card) => {
    const available = counts[card.mode] ?? availableFor(data.questions, state, card.mode);
    const disabled = (card.mode === 'programmato' && due === 0) || (card.mode === 'errori' && mistakes === 0) || (card.mode === 'nuove' && unseen === 0) || (card.mode === 'segnalibri' && flagged === 0) || (card.mode === 'fragili' && fragile === 0) || (card.mode === 'intelligente' && intelligent === 0);
    return `
      <a class="mode-card ${disabled ? 'is-disabled' : ''}" href="${disabled ? '#/allenati' : `#/quiz/avvia/${card.mode}`}" ${disabled ? 'aria-disabled="true" tabindex="-1" style="opacity:.55;pointer-events:none"' : ''}>
        <div class="mode-card__icon ${card.tone === 'danger' ? 'stat__icon--danger' : card.tone === 'success' ? 'stat__icon--success' : card.tone === 'warn' ? 'stat__icon--warn' : card.tone === 'accent' ? 'stat__icon--accent' : ''}">${icon(card.icon, 20)}</div>
        <div style="min-width:0">
          <b>${card.label}</b>
          <span>${card.detail}${['programmato', 'errori', 'nuove', 'segnalibri', 'fragili', 'intelligente'].includes(card.mode) ? ` · ${available} disponibili` : ''}</span>
        </div>
        <div class="mode-card__go">${icon('chevron-right', 18)}</div>
      </a>`;
  }).join('');

  const topicRows = topics.map((topic) => `
    <div class="topic-row">
      <div>
        <div class="topic-row__name">${escapeHtml(topic.short || topic.label)}</div>
        <div class="topic-row__meta">${topic.seen ? `${topic.seen} domande · ${topic.wrong} errori` : 'Nessuna domanda svolta'}</div>
      </div>
      ${progressBar(topic.accuracy ?? 0, { tone: topic.accuracy == null ? '' : topic.accuracy < 0.65 ? 'danger' : topic.accuracy < 0.85 ? 'warn' : 'success', label: `Precisione: ${topic.label}` })}
      <div class="topic-row__pct">${topic.accuracy == null ? '—' : pct(topic.accuracy)}</div>
      <div><a class="btn btn--sm btn--soft" href="#/quiz/avvia/argomento?topic=${encodeURIComponent(topic.id)}">${topic.seen ? 'Allena' : 'Inizia'}</a></div>
    </div>`).join('');

  const node = el(`
    <div class="stack stack--lg">
      <section class="card practice-hero">
        <div>
          <span class="eyebrow">${icon('target', 14)} Allenati</span>
          <h1 style="margin:6px 0 8px">Un quiz alla volta, si impara.</h1>
          <p class="lead" style="margin-bottom:14px">Domande estratte senza ripetizioni, spiegazione dopo ogni risposta e ripasso automatico degli errori. ${level.short}: ${level.description}</p>
          <div class="row" style="gap:8px;flex-wrap:wrap">
            <span class="badge">${icon('target', 12)} ${data.questions.length} domande in banca dati</span>
            <span class="badge">${icon('check', 12)} ${accuracy == null ? '—' : pct(accuracy)} precisione</span>
            <span class="badge">${icon('book', 12)} ${activeTopics}/${topics.length} argomenti toccati</span>
            <span class="badge ${due ? 'badge--warn' : ''}">${icon('clock', 12)} ${due} da ripassare</span>
          </div>
        </div>
        <div style="justify-self:center">
          ${ring({ value: accuracy ?? 0, size: 112, stroke: 10, label: accuracy == null ? '—' : pct(accuracy), sub: 'precisione', light: true })}
        </div>
      </section>

      ${smartCard}

      ${fragile > 0 ? `<div class="card" style="background:linear-gradient(135deg,var(--warn-soft),transparent);border-color:color-mix(in srgb,var(--warn) 25%,var(--line))">
        <div class="row" style="gap:14px;align-items:flex-start;flex-wrap:wrap">
          <div class="stat__icon stat__icon--warn">${icon('shield', 20)}</div>
          <div style="flex:1;min-width:220px">
            <div class="card__title">Domande fragili</div>
            <p class="small muted" style="margin:4px 0 10px">${fragile} ${fragile === 1 ? 'domanda ha' : 'domande hanno'} segnali di insicurezza: errori, risposte lente o poca sicurezza dichiarata. Meglio lavorarci ora.</p>
            <div class="row" style="gap:8px;flex-wrap:wrap">
              <a class="btn btn--primary" href="#/quiz/avvia/fragili">${icon('play', 16)} Allena le fragili</a>
              <a class="btn btn--ghost" href="#/quiz/avvia/intelligente">${icon('sparkles', 16)} Ripasso intelligente</a>
            </div>
          </div>
          <div class="badge badge--warn" style="align-self:center">${fragile} fragili</div>
        </div>
      </div>` : ''}

      <section>
        <div class="section-head" style="margin-top:0">
          <div>
            <h2> scegli il tuo allenamento</h2>
            <p>Dal quiz veloce alla sessione completa, con feedback immediato e spiegazioni quando disponibili.</p>
          </div>
        </div>
        <div class="grid grid--auto">${modeCards}</div>
      </section>

      <section>
        <div class="section-head">
          <div>
            <h2>Allenati per argomento</h2>
            <p>Ogni argomento corrisponde a un modulo del corso.</p>
          </div>
          <span class="badge">${topics.length} argomenti</span>
        </div>
        <div class="card" style="padding-top:6px;padding-bottom:6px">${topicRows}</div>
      </section>

      <div class="card card--flat" style="background:var(--surface-2)">
        <div class="row" style="gap:10px;align-items:flex-start">
          ${icon('info', 18)}
          <p class="tiny muted" style="margin:0">La banca dati unisce il <strong>listato ufficiale A/B del 30/10/2026</strong> e <strong>${data.bankMeta?.originalCount ?? data.sourceCounts.original} domande didattiche originali</strong>. Le domande ufficiali sono etichettate “Ministeriale”; le originali servono a spiegare le regole con esempi e spiegazioni.</p>
        </div>
      </div>
    </div>`);

  node.querySelector('h2')?.classList.add('sr-only');

  return {
    node,
    title: 'Allenati',
    subtitle: `${level.name} · ${due} da ripassare · ${mistakes} errori`,
    cleanup: null
  };
}
