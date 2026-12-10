import { data, topicLabel } from '../data.js';
import { store } from '../store.js';
import { icon } from '../icons.js';
import { el, escapeHtml, ring, progressBar, masteryBadge, emptyState, sourceBadge } from '../ui.js';
import {
  readiness, levelInfo, lessonsDone, completion, overallAccuracy, totalAnswered,
  topicBreakdown, weakTopics, suggestedReview, sessionTrend, examStats, bestExam, MASTERY,
  SESSION_TYPES, scenarioSummary
} from '../core/stats.js';
import { formatDate, formatDateTime } from '../core/date.js';
import { formatElapsed, pct } from '../core/format.js';
import { CONFIDENCE, dueCount, nextDueAt, reviewLabel, scheduledCount } from '../core/srs.js';
import { FRAGILITY, confidenceStats, fragileCount, fragileQuestions } from '../core/insights.js';
import { recurringMistakes } from '../core/mistakes.js';

function lineChart(sessions) {
  if (sessions.length < 2) {
    return emptyState({
      iconName: 'chart',
      title: 'Il grafico arriva con il secondo quiz',
      text: 'Completa almeno due sessioni per vedere l’evoluzione della precisione nel tempo.'
    });
  }
  const width = 640;
  const height = 230;
  const pad = { top: 18, right: 18, bottom: 34, left: 38 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const x = (i) => pad.left + (sessions.length === 1 ? innerW / 2 : (i / (sessions.length - 1)) * innerW);
  const y = (ratio) => pad.top + (1 - ratio) * innerH;
  const points = sessions.map((session, i) => `${x(i).toFixed(1)},${y(session.ratio).toFixed(1)}`);
  const line = points.join(' ');
  const area = `${pad.left},${pad.top + innerH} ${line} ${pad.left + innerW},${pad.top + innerH}`;
  const gridLines = [0, 0.25, 0.5, 0.75, 1].map((value) => `
    <line class="chart__grid" x1="${pad.left}" y1="${y(value)}" x2="${pad.left + innerW}" y2="${y(value)}"/>
    <text class="chart__label" x="${pad.left - 8}" y="${y(value) + 3}" text-anchor="end">${Math.round(value * 100)}%</text>`).join('');
  const legend = Object.values(SESSION_TYPES).map((type) => `
    <span><i class="chart-key chart-key--${type.id}" aria-hidden="true"></i>${type.label}</span>`).join('');

  return `
    <div>
      <svg class="chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="Evoluzione della precisione nelle ultime sessioni. I punti sono colorati per tipologia: quiz, esame ministeriale, esame personalizzato e scenari.">
        <desc>Grafico cronologico della percentuale di risposte corrette. Ogni punto indica una sessione; il colore distingue la tipologia.</desc>
        <defs>
          <linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#4f46e5" stop-opacity=".35"/>
            <stop offset="100%" stop-color="#4f46e5" stop-opacity="0"/>
          </linearGradient>
        </defs>
        ${gridLines}
        <polygon class="chart__area" points="${area}"/>
        <polyline class="chart__line" points="${line}"/>
        ${sessions.map((session, i) => {
          const meta = SESSION_TYPES[session.type] || SESSION_TYPES.quiz;
          return `
            <circle class="chart__dot chart__dot--${meta.id}" cx="${x(i)}" cy="${y(session.ratio)}" r="4.5">
              <title>${meta.label} · ${formatDate(session.at)}: ${session.correct}/${session.total} (${Math.round(session.ratio * 100)}%)</title>
            </circle>`;
        }).join('')}
        ${sessions.map((session, i) => {
          if (sessions.length > 8 && i % 2 !== 0) return '';
          return `<text class="chart__label" x="${x(i)}" y="${height - 12}" text-anchor="middle">${new Date(session.at).toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit' })}</text>`;
        }).join('')}
      </svg>
      <div class="legend" aria-label="Legenda delle tipologie di sessione">${legend}</div>
    </div>`;
}

export async function render() {
  const state = store.state;
  const ready = readiness(state, data.lessons, { questionTotal: data.examQuestions.length, topics: data.topics });
  const level = levelInfo(state, data.lessons);
  const done = lessonsDone(state, data.lessons);
  const comp = completion(state, data.lessons);
  const accuracy = overallAccuracy(state);
  const answered = totalAnswered(state);
  const topics = topicBreakdown(state, data.topics);
  const weak = weakTopics(state, data.topics, 5);
  const review = suggestedReview(state, data.lessons, 3);
  const exams = examStats(state);
  const best = bestExam(state);
  const trend = sessionTrend(state, 12);
  const examList = state.sessions.filter((session) => session.type === 'exam').slice(-12).reverse();
  const quizList = state.sessions.filter((session) => session.type === 'quiz').length;
  const scenarioSessions = state.sessions.filter((session) => session.type === 'scenario').length;
  const scenarios = scenarioSummary(state, data.scenarios.length);
  const mistakes = recurringMistakes(state, data.questionsById, data.topics, { limit: 5 });
  const due = dueCount(state);
  const nextDue = nextDueAt(state);
  const scheduled = scheduledCount(state);
  const confidence = confidenceStats(state);
  const fragile = fragileQuestions(state, data.questions, { limit: 6 });
  const fragileTotal = fragileCount(state, data.questions);
  const recentConfidence = Object.entries(state.questionStats)
    .flatMap(([id, stat]) => (stat.confidenceLog || []).map((entry) => ({ ...entry, question: data.questionsById?.get(id) })))
    .filter((entry) => entry.question && CONFIDENCE[entry.value])
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
    .slice(0, 3);

  const srsCard = `
    <div class="card">
      <div class="card__head">
        <div>
          <div class="card__title">Ripasso programmato</div>
          <div class="card__sub">Il piano di memoria che decide quando riproporti una domanda</div>
        </div>
        <span class="badge ${due ? 'badge--warn' : 'badge--success'}">${due ? `${due} in scadenza` : 'In pari'}</span>
      </div>
      <div class="grid grid--3" style="margin-bottom:14px">
        <div class="card card--pad-sm" style="box-shadow:none">
          <div class="stat__value">${due}</div>
          <div class="stat__label">Da rivedere oggi</div>
          <div class="stat__hint">Domande scadute</div>
        </div>
        <div class="card card--pad-sm" style="box-shadow:none">
          <div class="stat__value">${scheduled}</div>
          <div class="stat__label">Nel piano</div>
          <div class="stat__hint">Domande con una revisione</div>
        </div>
        <div class="card card--pad-sm" style="box-shadow:none">
          <div class="stat__value" style="font-size:1.15rem">${nextDue ? reviewLabel({ dueAt: nextDue }) : '—'}</div>
          <div class="stat__label">Prossima revisione</div>
          <div class="stat__hint">${nextDue ? 'Dopo le scadenze di oggi' : 'Nessuna programmata'}</div>
        </div>
      </div>
      <p class="small muted" style="margin:0 0 12px">Una risposta sbagliata torna dopo pochi minuti; una risposta corretta allontana la prossima revisione. Le domande difficili restano più vicine, quelle sicure si diradano.</p>
      <div class="row" style="gap:8px;flex-wrap:wrap">
        ${due
          ? `<a class="btn btn--primary" href="#/quiz/avvia/programmato">${icon('play', 16)} Ripassa le ${due} domande</a>`
          : `<a class="btn btn--primary" href="#/allenati">${icon('target', 16)} Allenati</a>`}
        <a class="btn btn--ghost" href="#/allenati">Tutti i quiz</a>
      </div>
    </div>`;

  const scenarioCard = `
    <div class="card">
      <div class="card__head">
        <div>
          <div class="card__title">Scenari di guida</div>
          <div class="card__sub">Metriche separate da quelle delle domande</div>
        </div>
        <span class="badge badge--primary">${scenarios.completed}/${scenarios.total}</span>
      </div>
      <div class="grid grid--3" style="margin-bottom:12px">
        <div class="card card--pad-sm" style="box-shadow:none">
          <div class="stat__value">${scenarios.completed}</div>
          <div class="stat__label">Scenari completati</div>
          <div class="stat__hint">Su ${scenarios.total} · ${scenarios.remaining} da vedere</div>
        </div>
        <div class="card card--pad-sm" style="box-shadow:none">
          <div class="stat__value">${scenarios.accuracy == null ? '—' : pct(scenarios.accuracy)}</div>
          <div class="stat__label">Precisione scenari</div>
          <div class="stat__hint">${scenarios.correct} corrette su ${scenarios.seen}</div>
        </div>
        <div class="card card--pad-sm" style="box-shadow:none">
          <div class="stat__value">${scenarioSessions}</div>
          <div class="stat__label">Sessioni svolte</div>
          <div class="stat__hint">Da cinque scenari ciascuna</div>
        </div>
      </div>
      <p class="small muted" style="margin:0 0 12px">Gli scenari allenano la scelta pratica. Non entrano nella precisione sulle domande né nel punteggio di preparazione: restano un indicatore separato.</p>
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <a class="btn btn--primary btn--sm" href="#/scenari">${icon('play', 14)} Allenati con gli scenari</a>
      </div>
    </div>`;

  const confidenceCard = `
    <div class="card">
      <div class="card__head">
        <div>
          <div class="card__title">Sicurezza percepita</div>
          <div class="card__sub">Quanto ti sei sentita sicura dopo le risposte</div>
        </div>
        <span class="badge">${confidence.ratedQuestions} domande</span>
      </div>
      <div class="grid grid--3" style="margin-bottom:12px">
        <div class="card card--pad-sm" style="box-shadow:none">
          <div class="stat__value">${confidence.low}</div>
          <div class="stat__label">Poco</div>
          <div class="stat__hint">Da riprendere</div>
        </div>
        <div class="card card--pad-sm" style="box-shadow:none">
          <div class="stat__value">${confidence.medium}</div>
          <div class="stat__label">Abbastanza</div>
          <div class="stat__hint">Ritmo normale</div>
        </div>
        <div class="card card--pad-sm" style="box-shadow:none">
          <div class="stat__value">${confidence.high}</div>
          <div class="stat__label">Molto</div>
          <div class="stat__hint">Conoscenza solida</div>
        </div>
      </div>
      ${confidence.total
        ? `<p class="small muted" style="margin:0 0 10px">${confidence.total} valutazioni su ${confidence.ratedQuestions} domande. ${Math.round(confidence.lowRate * 100)}% sono “Poco”: sono le prime da riprendere.</p>`
        : `<p class="small muted" style="margin:0 0 10px">Dopo una risposta puoi indicare quanto eri sicura. La scelta resta salvata e alimenta il ripasso intelligente.</p>`}
      ${recentConfidence.length ? `<div class="stack--sm" style="display:grid;gap:6px;margin-bottom:12px">
        <div class="tiny muted"><strong>Ultime valutazioni</strong></div>
        ${recentConfidence.map((entry) => `<div class="row" style="gap:8px;align-items:flex-start">
          <span class="badge badge--${CONFIDENCE[entry.value].id === 'low' ? 'warn' : CONFIDENCE[entry.value].id === 'high' ? 'success' : 'primary'}">${CONFIDENCE[entry.value].short}</span>
          <span class="small" style="flex:1;min-width:0">${escapeHtml(entry.question.question.length > 90 ? `${entry.question.question.slice(0, 88)}…` : entry.question.question)}</span>
          <span class="tiny muted">${formatDate(entry.at)}</span>
        </div>`).join('')}
      </div>` : ''}
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <a class="btn btn--ghost btn--sm" href="#/quiz/avvia/fragili">${icon('shield', 14)} Domande fragili</a>
        <a class="btn btn--ghost btn--sm" href="#/quiz/avvia/intelligente">${icon('sparkles', 14)} Ripasso intelligente</a>
      </div>
    </div>`;

  const fragileCard = `
    <div class="card">
      <div class="card__head">
        <div>
          <div class="card__title">Domande fragili</div>
          <div class="card__sub">Errori, risposte lente e sicurezza bassa</div>
        </div>
        <span class="badge ${fragileTotal ? 'badge--warn' : 'badge--success'}">${fragileTotal}</span>
      </div>
      ${fragile.length ? `<div class="stack--sm" style="display:grid;gap:10px;margin-bottom:12px">
        ${fragile.map((row) => {
          const meta = FRAGILITY[row.category] || FRAGILITY.learning;
          return `<div class="review-item">
            <div class="review-item__q">${escapeHtml(row.question.question.length > 120 ? `${row.question.question.slice(0, 118)}…` : row.question.question)}</div>
            <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px">
              <span class="badge badge--${meta.tone}">${meta.label}</span>
              <span class="badge">${escapeHtml(topicLabel(row.question.topic))}</span>
              ${row.confidence.low ? `<span class="badge badge--warn">${row.confidence.low} “Poco”</span>` : ''}
            </div>
          </div>`;
        }).join('')}
      </div>` : `<p class="small muted" style="margin:0 0 12px">Nessun segnale di fragilità. Continua con quiz misti e simulazioni: se una domanda diventa incerta, comparirà qui.</p>`}
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <a class="btn btn--primary btn--sm" href="#/quiz/avvia/fragili">${icon('play', 14)} Allena le fragili</a>
        <a class="btn btn--ghost btn--sm" href="#/quiz/avvia/intelligente">${icon('sparkles', 14)} Ripasso intelligente</a>
      </div>
    </div>`;

  const mistakeQuestions = mistakes.repeatedQuestions.length ? mistakes.repeatedQuestions.slice(0, 4) : mistakes.questions.slice(0, 4);
  const mistakesCard = `
    <div class="card">
      <div class="card__head">
        <div>
          <div class="card__title">Errori ricorrenti</div>
          <div class="card__sub">Le domande che tornano e gli argomenti che pesano</div>
        </div>
        <span class="badge ${mistakes.repeatedCount ? 'badge--danger' : 'badge--success'}">${mistakes.repeatedCount ? `${mistakes.repeatedCount} domande ripetute` : 'Nessuna domanda ripetuta'}</span>
      </div>
      ${mistakes.hasData ? `
        <p class="small muted" style="margin:0 0 12px">${mistakes.topTopic ? `Il pattern più frequente è <strong>${escapeHtml(mistakes.topTopic.label)}</strong>: ${mistakes.topTopic.wrong} errori su ${mistakes.topTopic.seen} risposte.` : ''} ${mistakes.repeatedCount ? 'Concentrati sulle domande che hai sbagliato più di una volta: sono le più preziose da rileggere.' : 'Gli errori sono distribuiti: continua con quiz misti per far emergere le regole meno stabili.'}</p>
        <div class="grid grid--2" style="align-items:start">
          <div>
            <div class="card__title" style="font-size:.9rem;margin-bottom:8px">Domande che tornano</div>
            <div class="stack--sm" style="display:grid;gap:8px">
              ${mistakeQuestions.length ? mistakeQuestions.map((row) => `<div class="review-item">
                <div class="review-item__q">${escapeHtml(row.question.question.length > 120 ? `${row.question.question.slice(0, 118)}…` : row.question.question)}</div>
                <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px">
                  <span class="badge badge--danger">${row.wrong} ${row.wrong === 1 ? 'errore' : 'errori'}</span>
                  <span class="badge">${pct(row.accuracy)} precisione</span>
                  ${sourceBadge(row.question)}
                </div>
                <a class="btn btn--sm btn--soft" style="margin-top:8px" href="#/quiz/avvia/argomento?topic=${encodeURIComponent(row.question.topic)}">Rinforza ${escapeHtml(topicLabel(row.question.topic))}</a>
              </div>`).join('') : '<p class="small muted">Nessuna domanda da mostrare.</p>'}
            </div>
          </div>
          <div>
            <div class="card__title" style="font-size:.9rem;margin-bottom:8px">Argomenti con più errori</div>
            <div class="stack--sm" style="display:grid;gap:8px">
              ${mistakes.topics.length ? mistakes.topics.map((topic) => `<div class="row" style="gap:10px;flex-wrap:wrap;padding:9px 11px;border-radius:10px;background:var(--surface-2)">
                <div style="flex:1;min-width:140px"><div class="small" style="font-weight:750">${escapeHtml(topic.label)}</div><div class="tiny muted">${topic.wrong} errori su ${topic.seen} risposte</div></div>
                <span class="badge ${topic.accuracy < 0.65 ? 'badge--danger' : 'badge--warn'}">${pct(topic.accuracy)}</span>
                <a class="btn btn--sm btn--soft" href="#/quiz/avvia/argomento?topic=${encodeURIComponent(topic.id)}">Allena</a>
              </div>`).join('') : '<p class="small muted">Nessun argomento con errori.</p>'}
            </div>
          </div>
        </div>
        <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:14px">
          <a class="btn btn--primary btn--sm" href="#/quiz/avvia/errori">${icon('refresh', 14)} Ripassa gli errori</a>
          <a class="btn btn--ghost btn--sm" href="#/quiz/avvia/intelligente">${icon('sparkles', 14)} Ripasso intelligente</a>
        </div>` : emptyState({ iconName: 'check', title: 'Nessun errore ricorrente', text: 'Non hai ancora domande sbagliate più volte. Continua ad allenarti: qui vedrai i pattern che emergono.' })}
    </div>`;

  const topicTable = topics.map((topic) => `
    <tr>
      <td><strong>${escapeHtml(topic.short || topic.label)}</strong></td>
      <td class="num">${topic.seen}</td>
      <td class="num">${topic.accuracy == null ? '—' : pct(topic.accuracy)}</td>
      <td>${masteryBadge(topic.mastery)}</td>
      <td><a class="btn btn--sm btn--soft" href="#/quiz/avvia/argomento?topic=${encodeURIComponent(topic.id)}">${topic.seen ? 'Allena' : 'Inizia'}</a></td>
    </tr>`).join('');

  const node = el(`
    <div class="stack stack--lg">
      <section class="card progress-hero">
        ${ring({ value: ready.score / 100, size: 132, stroke: 11, label: `${ready.score}%`, sub: 'preparazione', light: true })}
        <div>
          <span class="eyebrow">${icon('chart', 14)} I miei progressi</span>
          <h1 style="margin:6px 0 8px">${escapeHtml(level.name)}</h1>
          <p class="lead" style="margin-bottom:12px">${escapeHtml(level.description)} ${escapeHtml(level.next)}</p>
          <div class="row" style="gap:8px;flex-wrap:wrap">
            <span class="badge badge--primary">${done}/${data.lessons.length} moduli</span>
            <span class="badge">${quizList} quiz</span>
            <span class="badge">${scenarios.completed}/${scenarios.total} scenari</span>
            <span class="badge">${exams.total} simulazioni</span>
            <span class="badge">${answered} domande svolte</span>
          </div>
        </div>
      </section>

      <div class="grid grid--4">
        <div class="card card--pad-sm"><div class="stat"><div class="stat__icon">${icon('book', 20)}</div><div><div class="stat__value">${pct(comp)}</div><div class="stat__label">Corso completato</div><div class="stat__hint">${done} moduli su ${data.lessons.length}</div></div></div></div>
        <div class="card card--pad-sm"><div class="stat"><div class="stat__icon stat__icon--success">${icon('check', 20)}</div><div><div class="stat__value">${accuracy == null ? '—' : pct(accuracy)}</div><div class="stat__label">Precisione sulle domande</div><div class="stat__hint">${answered} risposte · scenari esclusi</div></div></div></div>
        <div class="card card--pad-sm"><div class="stat"><div class="stat__icon stat__icon--accent">${icon('target', 20)}</div><div><div class="stat__value">${quizList}</div><div class="stat__label">Quiz completati</div><div class="stat__hint">${scenarioSessions} sessioni scenario</div></div></div></div>
        <div class="card card--pad-sm"><div class="stat"><div class="stat__icon stat__icon--warn">${icon('alert', 20)}</div><div><div class="stat__value">${Object.values(state.questionStats).filter((stat) => stat.lastCorrect === false).length}</div><div class="stat__label">Errori da rivedere</div><div class="stat__hint">Ultima risposta sbagliata</div></div></div></div>
        <div class="card card--pad-sm"><div class="stat"><div class="stat__icon stat__icon--accent">${icon('award', 20)}</div><div><div class="stat__value">${best ? `${best.correct}/${best.total}` : '—'}</div><div class="stat__label">Miglior esame</div><div class="stat__hint">${best?.passed ? 'Superato' : 'Nessun esame superato'}</div></div></div></div>
      </div>

      ${srsCard}

      ${scenarioCard}

      <div class="grid grid--2" style="align-items:start">
        ${confidenceCard}
        ${fragileCard}
      </div>

      <div class="grid grid--2" style="align-items:start">
        <div class="card">
          <div class="card__head">
            <div>
              <div class="card__title">Evoluzione dei risultati</div>
              <div class="card__sub">Ultime ${trend.length} sessioni · percentuale di risposte corrette</div>
            </div>
            ${icon('chart', 20)}
          </div>
          ${lineChart(trend)}
        </div>

        <div class="card">
          <div class="card__head">
            <div>
              <div class="card__title">Come funziona il punteggio di preparazione</div>
              <div class="card__sub">Preparazione e affidabilità sono cose diverse</div>
            </div>
            ${icon('info', 20)}
          </div>
          <div class="stack--sm" style="display:grid;gap:12px">
            <div>
              <div class="row row--between"><span class="small">Moduli completati</span><span class="small"><strong>${ready.lessonPart}%</strong> · peso 40%</span></div>
              ${progressBar(ready.lessonPart / 100, { size: 'sm', label: 'Percorso del corso' })}
            </div>
            <div>
              <div class="row row--between"><span class="small">Precisione sulle domande</span><span class="small"><strong>${ready.accuracyPart}%</strong> · peso 40%</span></div>
              ${progressBar(ready.accuracyPart / 100, { size: 'sm', label: 'Precisione delle risposte' })}
              <p class="tiny muted" style="margin:8px 0 0">Quiz, mini quiz ed esami. Gli scenari sono conteggiati a parte e non entrano in questo punteggio.</p>
            </div>
            <div>
              <div class="row row--between"><span class="small">Simulazioni recenti</span><span class="small"><strong>${ready.examPart}%</strong> · peso 20%</span></div>
              ${progressBar(ready.examPart / 100, { size: 'sm', label: 'Simulazioni recenti' })}
              <p class="tiny muted" style="margin:8px 0 0">Media ponderata ${ready.recentExamPart}% · ${ready.recentPassRate}% superate · ${ready.examSample} ${ready.examSample === 1 ? 'simulazione' : 'simulazioni'}${ready.examProvisional && ready.examSample ? ' · stima provvisoria' : ''}.</p>
            </div>
            <div class="divider"></div>
            <div>
              <div class="row row--between"><span class="small">Affidabilità della stima</span><span class="small"><strong>${ready.reliability}%</strong></span></div>
              ${progressBar(ready.reliability / 100, { size: 'sm', label: 'Affidabilità della stima' })}
              <p class="tiny muted" style="margin:8px 0 0">${ready.distinctQuestions} domande distinte${ready.coverage == null ? '' : ` · ${ready.coverage}% del listato`}${ready.topicCoverage == null ? '' : ` · ${ready.topicCoverage}% argomenti coperti`} · ${ready.recentExams} simulazioni recenti.</p>
            </div>
          </div>
          <div class="divider"></div>
          <div class="row" style="gap:8px;flex-wrap:wrap">
            <span class="badge">${exams.passed} esami superati</span>
            <span class="badge">${exams.failed} non superati</span>
            <span class="badge">${state.streak.current} ${Number(state.streak.current) === 1 ? 'giorno' : 'giorni'} di fila</span>
          </div>
        </div>
      </div>

      ${mistakesCard}

      ${weak.length ? `
        <div class="card">
          <div class="card__head">
            <div>
              <div class="card__title">Le tue lacune specifiche</div>
              <div class="card__sub">Argomenti con la precisione più bassa</div>
            </div>
            <span class="badge badge--danger">${weak.length}</span>
          </div>
          <div class="stack--sm" style="display:grid;gap:10px">
            ${weak.map((topic) => `
              <div class="row" style="gap:12px;flex-wrap:wrap">
                <div style="flex:1;min-width:180px">
                  <div class="small" style="font-weight:750">${escapeHtml(topic.short || topic.label)}</div>
                  <div class="tiny muted">${topic.wrong} errori su ${topic.seen} domande · ${escapeHtml(topic.mastery.hint)}</div>
                </div>
                <div style="width:120px">${progressBar(topic.accuracy ?? 0, { tone: 'danger', label: `Precisione: ${topic.label}` })}</div>
                <span class="badge badge--danger">${pct(topic.accuracy)}</span>
                <a class="btn btn--sm btn--soft" href="#/quiz/avvia/argomento?topic=${encodeURIComponent(topic.id)}">Rinforza</a>
              </div>`).join('')}
          </div>
        </div>` : ''}

      <div class="grid grid--2" style="align-items:start">
        <div class="card">
          <div class="card__head">
            <div>
              <div class="card__title">Lezioni consigliate</div>
              <div class="card__sub">In base agli argomenti più deboli</div>
            </div>
            ${icon('book', 20)}
          </div>
          ${review.length ? `
            <div class="stack--sm" style="display:grid;gap:8px">
              ${review.map((lesson) => `
                <a class="today__task" href="#/lezione/${lesson.id}" style="text-decoration:none;color:inherit">
                  ${icon('book-open', 18)}
                  <div><b>${escapeHtml(lesson.title)}</b><span>${escapeHtml(lesson.topicLabel || topicLabel(lesson.topic))} · ${lesson.minutes} min</span></div>
                  <div class="spacer"></div>
                  ${icon('chevron-right', 16)}
                </a>`).join('')}
            </div>` : emptyState({ iconName: 'check', title: 'Nessuna lezione urgente', text: 'Hai completato il corso e non hai lacune evidenti. Continua con le simulazioni.' })}
        </div>

        <div class="card">
          <div class="card__head">
            <div>
              <div class="card__title">Storico simulazioni</div>
              <div class="card__sub">${examList.length ? 'Dalla più recente' : 'Nessuna prova ancora'}</div>
            </div>
            ${icon('award', 20)}
          </div>
          ${examList.length ? `
            <div class="table-wrap" style="border:0" tabindex="0" role="region" aria-label="Storico delle simulazioni">
              <table class="table" style="min-width:0">
                <thead><tr><th>Data</th><th>Esito</th><th>Errori</th><th>Tempo</th></tr></thead>
                <tbody>
                  ${examList.map((exam) => `
                    <tr>
                      <td>${formatDate(exam.at)}</td>
                      <td><span class="badge ${exam.passed ? 'badge--success' : 'badge--danger'}">${exam.correct}/${exam.total}</span></td>
                      <td class="num">${exam.wrong}</td>
                      <td class="num">${formatElapsed(exam.durationMs)}</td>
                    </tr>`).join('')}
                </tbody>
              </table>
            </div>` : emptyState({ iconName: 'award', title: 'Nessuna simulazione', text: 'Il simulatore è pronto quando lo sei tu.', action: '<a class="btn btn--primary btn--sm" href="#/esame">Vai all’esame</a>' })}
        </div>
      </div>

      <div class="card">
        <div class="card__head">
          <div>
            <div class="card__title">Tutti gli argomenti</div>
            <div class="card__sub">${topics.filter((topic) => topic.seen).length} argomenti già iniziati su ${topics.length}</div>
          </div>
          <a class="link-arrow small" href="#/allenati">Allenati ${icon('arrow-right', 14)}</a>
        </div>
        <div class="table-wrap" style="border:0" tabindex="0" role="region" aria-label="Tabella degli argomenti">
          <table class="table" style="min-width:520px">
            <thead><tr><th>Argomento</th><th>Domande</th><th>Precisione</th><th>Livello</th><th></th></tr></thead>
            <tbody>${topicTable}</tbody>
          </table>
        </div>
        <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:14px">
          ${Object.values(MASTERY).map((mastery) => `<span class="row" style="gap:5px">${masteryBadge(mastery)}</span>`).join('')}
        </div>
      </div>

      <div class="card card--flat" style="background:var(--surface-2)">
        <div class="row row--between" style="flex-wrap:wrap;gap:10px">
          <div class="row" style="gap:10px">
            ${icon('shield', 18)}
            <p class="tiny muted" style="margin:0">Progressi salvati solo su questo dispositivo. Esporta un backup dalle impostazioni.</p>
          </div>
          <a class="btn btn--sm btn--outline" href="#/impostazioni">${icon('download', 15)} Backup e dati</a>
        </div>
      </div>
    </div>`);

  return {
    node,
    title: 'I miei progressi',
    subtitle: `${level.name} · ${ready.score}% di preparazione · ${due} da ripassare`,
    cleanup: null
  };
}
