import { data, topicLabel } from '../data.js';
import { store, answerScenario, saveScenarioSession } from '../store.js';
import { createEventId } from '../events/model.js';
import { SCENARIO_SESSION_SIZE, pickScenarios, scenarioTopicCounts, summarizeScenarios } from '../core/scenarios.js';
import { icon } from '../icons.js';
import { el, escapeHtml, ring, progressBar, emptyState, toast, difficultyLabel, setDocumentTitle } from '../ui.js';
import { diagramSVG, hasDiagram } from '../diagrams.js';
import { formatElapsed, pct } from '../core/format.js';
import { setPage, refreshChrome } from '../chrome.js';

function retryIds() {
  try {
    return JSON.parse(sessionStorage.getItem('gdl.retry.scenarios') || '[]');
  } catch {
    return [];
  }
}

function scenarioStats(state) {
  const entries = Object.values(state.scenarioStats || {});
  const seen = entries.reduce((sum, stat) => sum + (Number(stat.seen) || 0), 0);
  const correct = entries.reduce((sum, stat) => sum + (Number(stat.correct) || 0), 0);
  return { seen, correct, accuracy: seen ? correct / seen : null, completed: entries.length };
}

function introView() {
  const state = store.state;
  const stats = scenarioStats(state);
  const topics = scenarioTopicCounts(data.scenarios).map((entry) => ({ ...entry, label: topicLabel(entry.topic) }));
  const sessions = state.sessions.filter((session) => session.type === 'scenario');

  const topicCards = topics.map((topic) => `
    <a class="card card--pad-sm" href="#/scenari/avvia?topic=${encodeURIComponent(topic.topic)}" style="text-decoration:none;color:inherit">
      <div class="row row--between" style="align-items:flex-start;gap:10px">
        <div class="stat__icon">${icon('road', 19)}</div>
        <span class="badge">${topic.count}</span>
      </div>
      <div class="card__title" style="font-size:.92rem;margin-top:10px">${escapeHtml(topic.label)}</div>
      <div class="tiny muted">Allenati su questo tema ${icon('arrow-right', 13)}</div>
    </a>`).join('');

  const node = el(`
    <div class="stack stack--lg">
      <section class="hero">
        <div>
          <div class="hero__greeting">Scenari di guida</div>
          <h1>La regola diventa una scelta.</h1>
          <p>Cinque situazioni reali per sessione: leggi la scena, scegli cosa faresti e scopri subito perché una risposta è corretta. Ogni scenario è collegato al modulo che spiega la regola.</p>
          <div class="row" style="gap:10px;flex-wrap:wrap">
            <a class="btn btn--primary" href="#/scenari/avvia">${icon('play', 17)} Inizia 5 scenari</a>
            <a class="btn btn--ghost" href="#/allenati">${icon('target', 17)} Torna ai quiz</a>
          </div>
        </div>
        <div class="hero__ring">
          ${ring({ value: stats.accuracy ?? 0, size: 132, stroke: 11, label: stats.accuracy == null ? '—' : pct(stats.accuracy), sub: 'precisione', light: true })}
        </div>
      </section>

      <div class="grid grid--4">
        <div class="card card--pad-sm"><div class="stat"><div class="stat__icon">${icon('road', 20)}</div><div><div class="stat__value">${data.scenarios.length}</div><div class="stat__label">Scenari</div><div class="stat__hint">Situazioni originali</div></div></div></div>
        <div class="card card--pad-sm"><div class="stat"><div class="stat__icon stat__icon--accent">${icon('layers', 20)}</div><div><div class="stat__value">${topics.length}</div><div class="stat__label">Argomenti</div><div class="stat__hint">Coperti dagli scenari</div></div></div></div>
        <div class="card card--pad-sm"><div class="stat"><div class="stat__icon stat__icon--success">${icon('check', 20)}</div><div><div class="stat__value">${stats.completed}</div><div class="stat__label">Scenari affrontati</div><div class="stat__hint">${stats.seen} risposte</div></div></div></div>
        <div class="card card--pad-sm"><div class="stat"><div class="stat__icon stat__icon--warn">${icon('target', 20)}</div><div><div class="stat__value">${stats.accuracy == null ? '—' : pct(stats.accuracy)}</div><div class="stat__label">Precisione</div><div class="stat__hint">Sugli scenari</div></div></div></div>
      </div>

      <section>
        <div class="section-head" style="margin-top:0">
          <div>
            <h2>Scegli un tema</h2>
            <p>Ogni tema apre una sessione di cinque scenari.</p>
          </div>
          <span class="badge">${SCENARIO_SESSION_SIZE} per sessione</span>
        </div>
        <div class="grid grid--auto">${topicCards}</div>
      </section>

      <div class="grid grid--2" style="align-items:start">
        <div class="card">
          <div class="card__head">
            <div>
              <div class="card__title">Come funziona</div>
              <div class="card__sub">Impara scegliendo, non solo leggendo</div>
            </div>
            ${icon('lightbulb', 20)}
          </div>
          <ul class="small" style="padding-left:1.1em;color:var(--text-soft)">
            <li>Ogni scenario descrive una situazione concreta e ti chiede cosa faresti.</li>
            <li>Dopo la scelta vedi la risposta corretta, la spiegazione e il motivo per cui le altre opzioni non vanno bene.</li>
            <li>Il collegamento al modulo ti permette di rileggere la regola.</li>
            <li>Le risposte alimentano le statistiche e il piano di ripasso.</li>
          </ul>
          <div class="notice" style="margin-top:12px">${icon('info', 16)}<span>${escapeHtml(data.scenarioMeta?.notice || 'Scenari didattici originali, non domande ministeriali.')}</span></div>
        </div>

        <div class="card">
          <div class="card__head">
            <div>
              <div class="card__title">Le tue sessioni</div>
              <div class="card__sub">${sessions.length ? 'Dalla più recente' : 'Nessuna sessione ancora'}</div>
            </div>
            ${icon('chart', 20)}
          </div>
          ${sessions.length ? `<div class="stack--sm" style="display:grid;gap:8px">
            ${sessions.slice(-4).reverse().map((session) => `
              <div class="row row--between" style="padding:9px 11px;border-radius:10px;background:var(--surface-2)">
                <div>
                  <div class="small" style="font-weight:700">${session.correct}/${session.total} corretti</div>
                  <div class="tiny muted">${formatElapsed(session.durationMs)}</div>
                </div>
                <span class="badge ${session.wrong === 0 ? 'badge--success' : 'badge--warn'}">${session.wrong} ${session.wrong === 1 ? 'errore' : 'errori'}</span>
              </div>`).join('')}
          </div>` : emptyState({ iconName: 'road', title: 'Ancora nessuno scenario', text: 'Inizia da una situazione reale: è il modo più veloce per capire se hai davvero assimilato la regola.' })}
          <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:12px">
            <a class="btn btn--primary btn--sm" href="#/scenari/avvia">${icon('play', 14)} Nuova sessione</a>
            <a class="btn btn--ghost btn--sm" href="#/progressi">Vedi i progressi</a>
          </div>
        </div>
      </div>
    </div>`);

  return {
    node,
    title: 'Scenari di guida',
    subtitle: `${data.scenarios.length} situazioni reali · ${topics.length} argomenti`
  };
}

function summaryView(scenarios, results, startedAt, { topic, sessionId }) {
  const summary = summarizeScenarios(results);
  const duration = Date.now() - startedAt;
  const saved = saveScenarioSession({ id: sessionId, scenarios, summary, durationMs: duration });
  if (summary.ratio >= 0.8) toast('Ottimo: sai applicare le regole.', { type: 'success' });

  const node = el(`
    <div class="stack">
      <div class="card center" style="display:grid;gap:12px;justify-items:center;padding:30px 20px">
        ${ring({ value: summary.ratio, size: 132, stroke: 11, label: pct(summary.ratio), sub: 'corrette', light: true })}
        <div>
          <h1 style="font-size:1.6rem">${summary.ratio >= 0.8 ? 'Ottimo lavoro!' : summary.ratio >= 0.6 ? 'Buona sessione' : 'Da consolidare'}</h1>
          <p class="muted small" style="margin-top:4px">${summary.correct} corrette su ${summary.total} · ${summary.wrong} ${summary.wrong === 1 ? 'errore' : 'errori'} · ${formatElapsed(duration)}</p>
        </div>
        <div class="row" style="gap:8px;flex-wrap:wrap;justify-content:center">
          ${summary.mistakes.length ? `<button class="btn btn--primary" data-retry>${icon('refresh', 16)} Ripeti i ${summary.mistakes.length} scenari sbagliati</button>` : ''}
          <a class="btn btn--ghost" href="#/scenari/avvia${topic ? `?topic=${encodeURIComponent(topic)}` : ''}">${icon('play', 16)} Nuova sessione</a>
          <a class="btn btn--ghost" href="#/scenari">Torna agli scenari</a>
        </div>
      </div>

      ${summary.mistakes.length ? `
        <section>
          <div class="section-head" style="margin-top:0">
            <div>
              <h2>Da rivedere</h2>
              <p>La scelta corretta e il perché.</p>
            </div>
            <span class="badge badge--danger">${summary.mistakes.length}</span>
          </div>
          <div class="stack--sm" style="display:grid;gap:10px">
            ${summary.mistakes.map(({ scenario, choiceId }) => {
              const chosen = scenario.choices.find((choice) => choice.id === choiceId);
              const correct = scenario.choices.find((choice) => choice.id === scenario.answer);
              return `<div class="review-item">
                <div class="review-item__q">${escapeHtml(scenario.title)}</div>
                <div class="review-item__row"><b>La tua scelta</b> <span class="badge badge--danger">${escapeHtml(chosen?.text || 'Non data')}</span></div>
                <div class="review-item__row"><b>Scelta corretta</b> <span class="badge badge--success">${escapeHtml(correct?.text || '')}</span></div>
                <p class="small muted" style="margin:8px 0 0">${escapeHtml(scenario.explanation)}</p>
                <div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap">
                  <span class="badge">${escapeHtml(topicLabel(scenario.topic))}</span>
                  <a class="btn btn--sm btn--soft" href="#/lezione/${encodeURIComponent(scenario.lessonId)}">Ripassa il modulo</a>
                </div>
              </div>`;
            }).join('')}
          </div>
        </section>` : ''}
    </div>`);

  node.querySelector('[data-retry]')?.addEventListener('click', () => {
    sessionStorage.setItem('gdl.retry.scenarios', JSON.stringify(summary.mistakes.map((item) => item.scenario.id)));
    window.location.hash = `#/scenari/avvia?retry=1&r=${Date.now()}`;
  });

  return {
    node,
    title: 'Riepilogo scenari',
    subtitle: `${summary.correct}/${summary.total} corrette · ${saved ? 'sessione salvata' : 'sessione non salvata'}`
  };
}

function runnerView({ query }) {
  const topic = query.topic || null;
  const ids = query.retry === '1' ? retryIds() : null;
  const scenarios = pickScenarios(data.scenarios, { count: SCENARIO_SESSION_SIZE, topic, ids });
  if (!scenarios.length) {
    return {
      node: el(`<div class="card">${emptyState({
        iconName: 'road',
        title: 'Nessuno scenario disponibile',
        text: 'Non ci sono scenari per questa selezione. Torna alla raccolta e scegli un altro tema.',
        action: '<a class="btn btn--primary" href="#/scenari">Torna agli scenari</a>'
      })}</div>`),
      title: 'Scenari',
      subtitle: 'Nessuna sessione'
    };
  }

  const results = [];
  const startedAt = Date.now();
  const sessionId = createEventId('scenario-session');
  let scenarioStartedAt = Date.now();
  let index = 0;
  let answered = false;
  let selectedChoice = null;
  let saved = false;

  const node = el(`
    <div class="stack">
      <h1 class="sr-only">Scenari di guida</h1>
      <div class="quiz-top">
        <a class="btn btn--sm btn--ghost" href="#/scenari">${icon('arrow-left', 15)} Scenari</a>
        <span class="quiz-top__count" id="scenario-count">1 / ${scenarios.length}</span>
        <div id="scenario-progress"></div>
        <span class="badge">${escapeHtml(topic ? topicLabel(topic) : 'Situazioni reali')}</span>
      </div>
      <div id="scenario-card"></div>
    </div>`);

  const card = node.querySelector('#scenario-card');
  const countEl = node.querySelector('#scenario-count');
  const progressEl = node.querySelector('#scenario-progress');

  function draw() {
    const scenario = scenarios[index];
    const chosen = scenario.choices.find((choice) => choice.id === selectedChoice);
    const correct = scenario.answer === selectedChoice;
    countEl.textContent = `${index + 1} / ${scenarios.length}`;
    progressEl.innerHTML = progressBar((index + (answered ? 1 : 0)) / scenarios.length, { size: 'sm', label: 'Avanzamento degli scenari' });
    card.innerHTML = `
      <div class="card quiz-card">
        <div class="quiz-tags">
          <span class="badge badge--primary">${escapeHtml(topicLabel(scenario.topic))}</span>
          <span class="badge">${difficultyLabel(scenario.difficulty)}</span>
          <span class="badge">Scenario didattico</span>
        </div>
        <h2 style="margin:8px 0 6px">${escapeHtml(scenario.title)}</h2>
        <p class="lead" style="margin-bottom:12px">${escapeHtml(scenario.situation)}</p>
        ${scenario.diagram && hasDiagram(scenario.diagram) ? `<div class="scenario-diagram">${diagramSVG(scenario.diagram)}</div>` : ''}
        <div class="scenario-choices">
          ${scenario.choices.map((choice, choiceIndex) => {
            const stateClass = answered
              ? choice.id === scenario.answer
                ? 'is-correct'
                : choice.id === selectedChoice
                  ? 'is-wrong'
                  : 'is-dim'
              : '';
            return `<button class="answer-btn scenario-choice ${stateClass}" type="button" data-choice="${escapeHtml(choice.id)}" ${answered ? 'disabled' : ''} aria-pressed="${choice.id === selectedChoice}">
              <span class="answer-btn__key">${String.fromCharCode(65 + choiceIndex)}</span> ${escapeHtml(choice.text)}
            </button>`;
          }).join('')}
        </div>
        ${answered ? `
          <div class="feedback ${correct ? 'feedback--ok' : 'feedback--ko'}">
            <div class="feedback__head">${icon(correct ? 'check' : 'x', 18)} ${correct ? 'Scelta corretta' : 'Scelta da rivedere'}</div>
            <div class="feedback__answer">La scelta corretta è <strong>${escapeHtml(scenario.choices.find((choice) => choice.id === scenario.answer)?.text || '')}</strong>.</div>
            <p class="small" style="margin:8px 0 0">${escapeHtml(scenario.explanation)}</p>
            ${chosen && !correct && scenario.whyWrong?.[chosen.id] ? `<div class="feedback__why"><strong>Perché la tua scelta non va bene:</strong> ${escapeHtml(scenario.whyWrong[chosen.id])}</div>` : ''}
            <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:10px">
              <a class="btn btn--sm btn--ghost" href="#/lezione/${encodeURIComponent(scenario.lessonId)}">${icon('book', 14)} Ripassa il modulo</a>
              <span class="badge">${escapeHtml(scenario.rule || 'Codice della Strada')}</span>
            </div>
          </div>
          <div class="quiz-footer">
            <button class="btn btn--primary" data-next>${index + 1 === scenarios.length ? 'Vedi il risultato' : 'Scenario successivo'} ${icon('arrow-right', 16)}</button>
            <span class="small muted">${correct ? 'Continua così.' : 'Leggi la spiegazione: è il momento in cui impari.'}</span>
          </div>` : `<div class="quiz-footer"><span class="small muted">Scegli la risposta che ti sembra più sicura.</span></div>`}
      </div>`;
  }

  function choose(choiceId) {
    if (answered) return;
    const scenario = scenarios[index];
    const correct = choiceId === scenario.answer;
    selectedChoice = choiceId;
    answered = true;
    results.push({ scenario, choiceId, correct });
    answerScenario(scenario, choiceId, correct, { responseMs: Math.max(0, Date.now() - scenarioStartedAt), sessionId });
    draw();
  }

  function next() {
    if (index + 1 >= scenarios.length) {
      const result = summaryView(scenarios, results, startedAt, { topic, sessionId });
      saved = true;
      node.querySelector('.quiz-top').style.display = 'none';
      card.replaceChildren(result.node);
      setPage({ title: result.title, subtitle: result.subtitle });
      refreshChrome();
      setDocumentTitle(result.title);
      return;
    }
    index += 1;
    answered = false;
    selectedChoice = null;
    scenarioStartedAt = Date.now();
    draw();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  card.addEventListener('click', (event) => {
    const choice = event.target.closest('[data-choice]');
    if (choice) {
      choose(choice.dataset.choice);
      return;
    }
    if (event.target.closest('[data-next]')) next();
  });

  const onKey = (event) => {
    if (event.target.matches('input, textarea, select')) return;
    if (answered && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      next();
    }
  };
  window.addEventListener('keydown', onKey);

  draw();

  return {
    node,
    title: 'Scenari in corso',
    subtitle: `${scenarios.length} situazioni · ${topic ? topicLabel(topic) : 'tutti gli argomenti'}`,
    cleanup() {
      window.removeEventListener('keydown', onKey);
      if (!saved && results.length) {
        const summary = summarizeScenarios(results);
        saved = true;
        saveScenarioSession({ id: sessionId, scenarios: scenarios.slice(0, results.length), summary, durationMs: Date.now() - startedAt });
      }
    }
  };
}

export async function render({ path, query }) {
  if (path.startsWith('/scenari/avvia')) return runnerView({ query });
  return introView();
}
