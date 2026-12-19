import { data, topicLabel, loadExplanations } from '../data.js';
import { store } from '../store.js';
import { evaluateExam, Countdown } from '../core/exam.js';
import { icon } from '../icons.js';
import { el, escapeHtml, ring, progressBar, emptyState, sourceBadge, difficultyLabel, reviewLessonLink, answerExplanation } from '../ui.js';
import { formatDuration, formatElapsed, pct } from '../core/format.js';
import { formatDateTime } from '../core/date.js';
import { readActive, readResult, questionFromId } from './exam-session.js';
import { renderRunner } from './exam-runner.js';

function introView() {
  const state = store.state;
  const exams = state.sessions.filter((session) => session.type === 'exam');
  const customExams = state.sessions.filter((session) => session.type === 'custom-exam');
  const passed = exams.filter((session) => session.passed).length;
  const best = exams.reduce((acc, exam) => {
    const ratio = exam.total ? exam.correct / exam.total : 0;
    return ratio > (acc?.ratio ?? -1) ? { exam, ratio } : acc;
  }, null);
  const active = readActive();
  const activeQuestions = active ? (active.questionIds || []).map(questionFromId).filter(Boolean) : [];
  const remaining = active ? new Countdown({ durationMs: Number(active.durationMs) || 20 * 60 * 1000, startedAt: active.startedAt }).remainingMs() : 0;

  const node = el(`
    <div class="stack stack--lg">
      <section class="hero">
        <div>
          <div class="hero__greeting">Simulazione d’esame</div>
          <h1>Il formato dell’esame, spiegato bene.</h1>
          <p>30 domande vero/falso, 20 minuti e massimo 3 errori. Nessun suggerimento durante la prova: formato e soglia della prova di teoria. La selezione è bilanciata a scopo didattico e non riproduce il generatore ministeriale.</p>
          <div class="row" style="gap:10px;flex-wrap:wrap">
            <a class="btn btn--primary" href="#/esame/run">${icon('play', 17)} ${active && activeQuestions.length ? 'Riprendi la simulazione' : 'Inizia la simulazione'}</a>
            <a class="btn btn--ghost" href="#/allenati">${icon('target', 17)} Prima allenati</a>
          </div>
          ${active && activeQuestions.length ? `<p class="tiny" style="margin-top:10px;opacity:.85">Prova in corso: ${activeQuestions.length - Object.keys(active.answers || {}).length} domande ancora senza risposta · tempo rimasto ${formatDuration(remaining)}</p>` : ''}
        </div>
        <div class="hero__ring">
          ${ring({ value: best ? best.ratio : 0, size: 132, stroke: 11, label: best ? `${best.exam.correct}/${best.exam.total}` : '—', sub: 'miglior esito' })}
        </div>
      </section>

      <div class="grid grid--4">
        <div class="card card--pad-sm"><div class="stat"><div class="stat__icon">${icon('list', 20)}</div><div><div class="stat__value">30</div><div class="stat__label">Domande</div></div></div></div>
        <div class="card card--pad-sm"><div class="stat"><div class="stat__icon stat__icon--accent">${icon('clock', 20)}</div><div><div class="stat__value">20:00</div><div class="stat__label">Tempo</div></div></div></div>
        <div class="card card--pad-sm"><div class="stat"><div class="stat__icon stat__icon--warn">${icon('alert', 20)}</div><div><div class="stat__value">3</div><div class="stat__label">Errori massimi</div></div></div></div>
        <div class="card card--pad-sm"><div class="stat"><div class="stat__icon stat__icon--success">${icon('award', 20)}</div><div><div class="stat__value">${exams.length ? `${passed}/${exams.length}` : '—'}</div><div class="stat__label">Prove superate</div></div></div></div>
      </div>

      <div class="grid grid--2" style="align-items:start">
        <div class="card">
          <div class="card__head">
            <div>
              <div class="card__title">Come funziona</div>
              <div class="card__sub">Formato e soglia della prova, selezione didattica</div>
            </div>
            ${icon('shield', 20)}
          </div>
          <ul class="small" style="padding-left:1.1em;color:var(--text-soft)">
            <li>Le 30 domande sono estratte casualmente, senza ripetizioni e con un bilanciamento didattico tra VERO e FALSO.</li>
            <li>Puoi rispondere, cambiare idea e tornare alle domande precedenti.</li>
            <li>Le domande senza risposta contano come <strong>errori</strong>: rispondi sempre.</li>
            <li>Con <strong>4 errori</strong> l’esame non è superato. Con 3 errori sei promossa.</li>
            <li>Allo scadere del tempo la prova viene consegnata automaticamente.</li>
            <li>Durante la prova non vedrai spiegazioni né feedback.</li>
          </ul>
          <div class="notice" style="margin-top:6px">${icon('info', 16)}<span>Il timer parte quando inizi. Se chiudi o ricarichi la pagina, puoi riprendere la prova dal tempo rimasto.</span></div>
          <p class="tiny muted" style="margin:10px 0 0">La simulazione rispetta formato e soglia di superamento. L’estrazione è casuale dal listato: non replichiamo una distribuzione per argomento non pubblicata dal Ministero.</p>
        </div>

        <div class="card">
          <div class="card__head">
            <div>
              <div class="card__title">I tuoi esami</div>
              <div class="card__sub">${exams.length ? `Ultimo: ${formatDateTime(exams[exams.length - 1].at)}` : 'Nessuna simulazione ancora'}</div>
            </div>
            <a class="link-arrow small" href="#/progressi">Progressi ${icon('arrow-right', 14)}</a>
          </div>
          ${exams.length ? `
            <div class="stack--sm" style="display:grid;gap:8px">
              ${exams.slice(-4).reverse().map((exam) => `
                <div class="row row--between" style="padding:9px 11px;border-radius:10px;background:var(--surface-2)">
                  <div>
                    <div class="small" style="font-weight:700">${formatDateTime(exam.at)}</div>
                    <div class="tiny muted">${exam.wrong} errori · ${formatElapsed(exam.durationMs)}</div>
                  </div>
                  <div class="row" style="gap:6px">
                    <span class="badge">${exam.correct}/${exam.total}</span>
                    <span class="badge ${exam.passed ? 'badge--success' : 'badge--danger'}">${exam.passed ? 'Superato' : 'Non superato'}</span>
                  </div>
                </div>`).join('')}
            </div>` : emptyState({ iconName: 'award', title: 'Ancora nessuna prova', text: 'Quando ti senti pronta, inizia la prima simulazione. Puoi ripeterla tutte le volte che vuoi.' })}
          <div class="notice" style="margin-top:12px">${icon('shield', 16)}<span>Banca dati attuale: ${data.questions.length} domande, di cui ${data.sourceCounts.official} dal listato ufficiale e ${data.sourceCounts.original} didattiche originali. La simulazione usa solo domande ufficiali.</span></div>
        </div>
      </div>

      <section class="card" style="background:linear-gradient(135deg,var(--primary-soft),transparent);border-color:color-mix(in srgb,var(--primary) 22%,var(--line))">
        <div class="row" style="gap:14px;align-items:flex-start;flex-wrap:wrap">
          <div class="stat__icon">${icon('settings', 20)}</div>
          <div style="flex:1;min-width:220px">
            <div class="card__title">Simulazione personalizzata</div>
            <p class="small muted" style="margin:4px 0 10px">Scegli un argomento, il numero di domande e il tempo. La soglia è proporzionale: 1 errore su 10 domande, 2 su 20, 3 su 30.</p>
            <div class="row" style="gap:8px;flex-wrap:wrap">
              <a class="btn btn--primary" href="#/esame/personalizzato">${icon('target', 16)} Costruisci la prova</a>
              ${customExams.length ? `<span class="badge">${customExams.length} ${customExams.length === 1 ? 'prova personalizzata' : 'prove personalizzate'} nello storico</span>` : ''}
            </div>
          </div>
        </div>
      </section>
    </div>`);

  return {
    node,
    title: 'Simulazione d’esame',
    subtitle: '30 domande · 20 minuti · massimo 3 errori'
  };
}

function resultView(id) {
  const snapshot = readResult(id);
  if (!snapshot) {
    return {
      node: el(`<div class="card">${emptyState({
        iconName: 'alert',
        title: 'Risultato non disponibile',
        text: 'Il riepilogo di questa simulazione non è più memorizzato. Puoi iniziare una nuova prova.',
        action: '<a class="btn btn--primary" href="#/esame">Torna al simulatore</a>'
      })}</div>`),
      title: 'Esito esame',
      subtitle: 'Simulazione'
    };
  }

  const questions = snapshot.questions || [];
  const maxErrors = Number(snapshot.maxErrors) || 3;
  const custom = Boolean(snapshot.custom);
  const evaluation = evaluateExam(questions, snapshot.answers || {}, { maxErrors });
  const passed = evaluation.passed;
  const mistakes = evaluation.wrongList;
  const passedLabel = custom ? 'Simulazione superata' : 'Esame superato';
  const failedLabel = custom ? 'Simulazione non superata' : 'Esame non superato';

  const node = el(`
    <div class="stack stack--lg">
      <section class="result-hero ${passed ? 'result-hero--pass' : 'result-hero--fail'}">
        <div class="result-hero__label">${passed ? passedLabel : failedLabel}</div>
        <div class="result-hero__score">${evaluation.correct}/${evaluation.total}</div>
        <p>${passed
          ? `Hai concluso la prova con ${evaluation.wrong} ${evaluation.wrong === 1 ? 'errore' : 'errori'}. Il limite è ${maxErrors}: puoi stare tranquilla.`
          : `Hai concluso con ${evaluation.wrong} errori. Il limite è ${maxErrors}: ripassa gli errori e riprova.`}</p>
        <div class="result-stats">
          <div class="result-stat"><b>${evaluation.correct}</b><span>Corrette</span></div>
          <div class="result-stat"><b>${evaluation.wrong}</b><span>Errate</span></div>
          <div class="result-stat"><b>${evaluation.unanswered}</b><span>Non risposte</span></div>
          <div class="result-stat"><b>${formatElapsed(snapshot.durationMs)}</b><span>Tempo</span></div>
        </div>
      </section>

      <div class="grid grid--2" style="align-items:start">
        <div class="card">
          <div class="card__head">
            <div>
              <div class="card__title">Cosa fare adesso</div>
              <div class="card__sub">Un passo alla volta</div>
            </div>
            ${icon('target', 20)}
          </div>
          <div class="stack--sm" style="display:grid;gap:8px">
            ${mistakes.length ? `<button class="btn btn--primary btn--block" data-retry>${icon('refresh', 16)} Ripeti solo le ${mistakes.length} domande sbagliate</button>` : ''}
            <a class="btn ${passed ? 'btn--primary' : 'btn--soft'} btn--block" href="${custom ? '#/esame/personalizzato' : '#/esame'}">${icon('award', 16)} ${custom ? 'Nuova simulazione personalizzata' : 'Nuova simulazione'}</a>
            <a class="btn btn--ghost btn--block" href="#/allenati">${icon('target', 16)} Allenamento mirato</a>
            <a class="btn btn--ghost btn--block" href="#/progressi">${icon('chart', 16)} Vedi i progressi</a>
          </div>
          <div class="divider"></div>
          <div class="row" style="gap:8px;flex-wrap:wrap">
            <span class="badge ${passed ? 'badge--success' : 'badge--danger'}">${pct(evaluation.percentage)} corrette</span>
            <span class="badge">Soglia: max ${maxErrors} ${maxErrors === 1 ? 'errore' : 'errori'}</span>
          </div>
        </div>

        <div class="card">
          <div class="card__head">
            <div>
              <div class="card__title">Riepilogo della prova</div>
              <div class="card__sub">${formatDateTime(snapshot.at)}</div>
            </div>
            ${icon('list', 20)}
          </div>
          ${mistakes.length ? `
            <div class="row" style="gap:8px;flex-wrap:wrap">
              <span class="badge badge--danger">${evaluation.wrong} errori</span>
              <span class="badge badge--warn">${evaluation.unanswered} non risposte</span>
            </div>
            <p class="small muted" style="margin-top:10px">Le domande sbagliate e quelle non risposte sono elencate qui sotto con la spiegazione. Rileggile prima di riprovare.</p>
          ` : '<p class="small muted">Nessun errore: prova perfetta. Continua a mantenere questo ritmo con una simulazione ogni tanto.</p>'}
        </div>
      </div>

      ${mistakes.length ? `
        <section>
          <div class="section-head" style="margin-top:0">
            <div>
              <h2>Domande da rivedere</h2>
              <p>Risposta data, risposta corretta e spiegazione didattica.</p>
            </div>
            <span class="badge badge--danger">${mistakes.length}</span>
          </div>
          <div class="stack--sm" style="display:grid;gap:10px">
            ${mistakes.map(({ question, given, unanswered }) => `
              <div class="review-item">
                <div class="review-item__q">${escapeHtml(question.question)}</div>
                <div class="review-item__row"><b>La tua risposta</b> <span class="badge ${unanswered ? 'badge--warn' : 'badge--danger'}">${unanswered ? 'Non data' : given ? 'VERO' : 'FALSO'}</span></div>
                <div class="review-item__row"><b>Risposta corretta</b> <span class="badge badge--success">${question.answer ? 'VERO' : 'FALSO'}</span></div>
                ${answerExplanation(question)}
                ${question.whyWrong ? `<p class="tiny muted" style="margin:6px 0 0"><strong>Perché l’altra opzione non va bene:</strong> ${escapeHtml(question.whyWrong)}</p>` : ''}
                <div style="margin-top:8px">${reviewLessonLink(question)}</div>
                <div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap">
                  ${sourceBadge(question)}
                  <span class="badge">${escapeHtml(topicLabel(question.topic))}</span>
                  <span class="badge">${difficultyLabel(question.difficulty)}</span>
                </div>
              </div>`).join('')}
          </div>
        </section>` : ''}
    </div>`);

  node.querySelector('[data-retry]')?.addEventListener('click', () => {
    sessionStorage.setItem('gdl.retry.ids', JSON.stringify(mistakes.map((item) => item.question.id)));
    window.location.hash = `#/quiz/avvia/ripasso?r=${Date.now()}`;
  });

  return {
    node,
    title: passed ? passedLabel : failedLabel,
    subtitle: `${evaluation.correct}/${evaluation.total} corrette · ${evaluation.wrong} errori`
  };
}

export async function render({ path, params }) {
  if (path === '/esame') loadExplanations().catch(() => {});
  else await loadExplanations();
  if (path.startsWith('/esame/esito/')) return resultView(params.id);
  if (path.startsWith('/esame/run')) return renderRunner();
  return introView();
}
