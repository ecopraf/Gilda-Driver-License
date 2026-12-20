import { data, topicLabel, loadExplanations } from '../data.js';
import { store, answerQuestion, rateQuestion, saveQuizSession, toggleFlag } from '../store.js';
import { createEventId } from '../events/model.js';
import { buildQuiz, summarizeQuiz, QUIZ_MODES } from '../core/quiz.js';
import { icon } from '../icons.js';
import { el, escapeHtml, toast, progressBar, ring, sourceBadge, difficultyLabel, emptyState, reviewLessonLink, answerExplanation, confidencePicker } from '../ui.js';
import { formatElapsed, pct } from '../core/format.js';
import { reviewLabel } from '../core/srs.js';

function retryIds() {
  try {
    return JSON.parse(sessionStorage.getItem('gdl.retry.ids') || '[]');
  } catch {
    return [];
  }
}

function emptyView(mode, topic) {
  const message = mode === 'errori'
    ? 'Non ci sono errori da ripassare. Ottimo! Prova un quiz misto o affronta domande mai viste.'
    : mode === 'nuove'
      ? 'Hai già affrontato tutte le domande disponibili. Prova un quiz adattivo per consolidare.'
      : mode === 'segnalibri'
        ? 'Non hai ancora salvato domande. Durante un quiz tocca il segnalibro per metterle da parte.'
        : mode === 'programmato'
          ? 'Non ci sono revisioni in scadenza. Il piano di memoria ti riproporrà le domande al momento giusto: nel frattempo puoi fare un quiz misto.'
          : mode === 'ripasso'
            ? 'La sessione da ripassare non è più disponibile. Avvia un nuovo quiz.'
            : 'Non ci sono domande disponibili per questa selezione.';
  return {
    node: el(`<div class="card">${emptyState({
      iconName: 'target',
      title: 'Nessuna domanda disponibile',
      text: message,
      action: '<a class="btn btn--primary" href="#/allenati">Torna ad Allenati</a>'
    })}</div>`),
    title: 'Quiz',
    subtitle: topic ? topicLabel(topic) : QUIZ_MODES[mode]?.label || 'Allenamento'
  };
}

export async function render({ params, query }) {
  await loadExplanations();
  const mode = params.mode || 'rapido';
  const topic = query.topic || null;
  const ids = mode === 'ripasso' ? retryIds() : null;
  const built = buildQuiz(data.questions, { mode, topic, state: store.state, ids });
  const questions = built.questions;
  const sessionId = createEventId('quiz-session');

  if (!questions.length) return emptyView(mode, topic);

  let index = 0;
  const answers = new Map();
  const startedAt = Date.now();
  let saved = false;
  let finished = false;
  let elapsedTimer = null;
  let questionStartedAt = Date.now();

  const label = mode === 'argomento' && topic ? `Quiz · ${topicLabel(topic)}` : QUIZ_MODES[mode]?.label || 'Quiz';

  const node = el(`
    <div class="stack">
      <h1 class="sr-only">${escapeHtml(label)}</h1>
      <div class="quiz-top">
        <a class="btn btn--sm btn--ghost" href="#/allenati">${icon('arrow-left', 15)} Allenati</a>
        <span class="quiz-top__count" id="q-count">1 / ${questions.length}</span>
        <div id="q-progress"></div>
        <span class="pill" id="q-timer">${icon('clock', 13)} 00:00</span>
        <button class="btn btn--sm btn--ghost bookmark-btn" id="q-flag" type="button" aria-pressed="false">${icon('bookmark', 15)} <span>Salva</span></button>
      </div>
      <div class="card quiz-card" id="quiz-card"></div>
      <div id="quiz-summary"></div>
    </div>`);

  const card = node.querySelector('#quiz-card');
  const summaryRoot = node.querySelector('#quiz-summary');
  const countEl = node.querySelector('#q-count');
  const progressEl = node.querySelector('#q-progress');
  const timerEl = node.querySelector('#q-timer');
  const flagButton = node.querySelector('#q-flag');

  function updateTimer() {
    timerEl.innerHTML = `${icon('clock', 13)} ${formatElapsed(Date.now() - startedAt)}`;
  }
  updateTimer();
  elapsedTimer = setInterval(updateTimer, 1000);

  function currentQuestion() {
    return questions[index];
  }

  function scheduleNote(question) {
    const srs = store.state.questionStats[question.id]?.srs;
    if (!srs) return '';
    return `<div class="feedback__schedule">${icon('clock', 14)} Prossima revisione: <strong>${escapeHtml(reviewLabel(srs))}</strong></div>`;
  }

  function syncFlag() {
    const question = currentQuestion();
    const flagged = Boolean(store.state.questionStats[question.id]?.flagged);
    flagButton.classList.toggle('is-on', flagged);
    flagButton.setAttribute('aria-pressed', String(flagged));
    flagButton.innerHTML = `${icon('bookmark', 15)} <span>${flagged ? 'Salvata' : 'Salva'}</span>`;
  }

  function drawQuestion() {
    const question = currentQuestion();
    const given = answers.get(question.id);
    const isAnswered = typeof given === 'boolean';
    const correct = isAnswered && given === question.answer;

    countEl.textContent = `${index + 1} / ${questions.length}`;
    progressEl.innerHTML = progressBar(index / questions.length, { size: 'sm', label: 'Avanzamento del quiz' });
    syncFlag();

    const optionClass = (value) => {
      if (!isAnswered) return '';
      if (question.answer === value) return 'is-correct';
      if (given === value) return 'is-wrong';
      return 'is-dim';
    };

    card.innerHTML = `
      <div class="quiz-tags">
        <span class="badge badge--primary">${escapeHtml(topicLabel(question.topic))}</span>
        <span class="badge">${difficultyLabel(question.difficulty)}</span>
        ${sourceBadge(question)}
      </div>
      <div class="quiz-q">${escapeHtml(question.question)}</div>
      ${question.image ? `<img src="${escapeHtml(question.image)}" alt="Immagine ufficiale della domanda" class="quiz-image" loading="lazy" decoding="async">` : ''}
      <div class="quiz-options">
        <button class="answer-btn ${optionClass(true)}" data-choice="true" ${isAnswered ? 'disabled' : ''}>
          <span class="answer-btn__key">V</span> VERO
        </button>
        <button class="answer-btn ${optionClass(false)}" data-choice="false" ${isAnswered ? 'disabled' : ''}>
          <span class="answer-btn__key">F</span> FALSO
        </button>
      </div>
      ${isAnswered ? `
        <div class="feedback ${correct ? 'feedback--ok' : 'feedback--ko'}">
          <div class="feedback__head">${icon(correct ? 'check' : 'x', 18)} ${correct ? 'Risposta corretta' : 'Risposta sbagliata'}</div>
          <div class="feedback__answer">
            Risposta data: <strong>${given ? 'VERO' : 'FALSO'}</strong>
            ${correct ? '' : ` · Risposta corretta: <strong>${question.answer ? 'VERO' : 'FALSO'}</strong>`}
          </div>
          ${answerExplanation(question)}
          ${scheduleNote(question)}
          ${confidencePicker(store.state.questionStats[question.id]?.srs, { correct })}
          ${question.whyWrong ? `<div class="feedback__why"><strong>Perché l’altra opzione non va bene:</strong> ${escapeHtml(question.whyWrong)}</div>` : ''}
          ${reviewLessonLink(question)}
        </div>
        <div class="quiz-footer">
          <button class="btn btn--primary" data-next>
            ${index + 1 === questions.length ? 'Vedi il risultato' : 'Domanda successiva'} ${icon('arrow-right', 16)}
          </button>
          <span class="small muted">${isAnswered ? (correct ? 'Continua così.' : 'Leggi la spiegazione: è il momento in cui impari.') : ''}</span>
        </div>` : `
        <div class="quiz-footer">
          <span class="small muted">Scegli VERO o FALSO. La spiegazione appare subito dopo la risposta.</span>
        </div>`}`;
  }

  function showSummary() {
    finished = true;
    clearInterval(elapsedTimer);
    const summary = summarizeQuiz(questions, Object.fromEntries(answers));
    const duration = Date.now() - startedAt;

    if (!saved) {
      saved = true;
      saveQuizSession({ id: sessionId, mode, questions, summary, durationMs: duration });
      if (summary.ratio >= 0.8) toast('Bel risultato! Continua così.', { type: 'success' });
    }

    card.style.display = 'none';
    node.querySelector('.quiz-top').style.display = 'none';
    const mistakes = summary.mistakes;

    summaryRoot.innerHTML = `
      <div class="stack">
        <div class="card center" style="display:grid;gap:12px;justify-items:center;padding:30px 20px">
          ${ring({ value: summary.ratio, size: 132, stroke: 11, label: pct(summary.ratio), sub: 'corrette', light: true })}
          <div>
            <h1 style="font-size:1.6rem">${summary.ratio >= 0.9 ? 'Ottimo lavoro!' : summary.ratio >= 0.7 ? 'Buona sessione' : 'Da consolidare'}</h1>
            <p class="muted small" style="margin-top:4px">${summary.correct} corrette su ${summary.total} · ${mistakes.length} ${mistakes.length === 1 ? 'errore' : 'errori'} · ${formatElapsed(duration)}</p>
          </div>
          <div class="row" style="gap:8px;flex-wrap:wrap;justify-content:center">
            ${mistakes.length ? `<button class="btn btn--primary" data-retry>${icon('refresh', 16)} Ripeti i ${mistakes.length} errori</button>` : `<a class="btn btn--primary" href="#/esame">${icon('award', 16)} Prova una simulazione</a>`}
            <button class="btn btn--ghost" data-again>${icon('play', 16)} Nuovo quiz</button>
            <a class="btn btn--ghost" href="#/allenati">Torna ad Allenati</a>
          </div>
          ${summary.ratio >= 0.8 ? `<p class="tiny muted">Se ti senti pronta, mettiti alla prova con l’esame completo: 30 domande in 20 minuti.</p>` : ''}
        </div>

        ${mistakes.length ? `
          <div class="card">
            <div class="card__head">
              <div>
                <div class="card__title">Da rivedere (${mistakes.length})</div>
                <div class="card__sub">Risposta data, risposta corretta e spiegazione</div>
              </div>
              ${icon('alert', 20)}
            </div>
            <div class="stack--sm" style="display:grid;gap:10px">
              ${mistakes.map(({ question, given }) => `
                <div class="review-item">
                  <div class="review-item__q">${escapeHtml(question.question)}</div>
                  <div class="review-item__row"><b>La tua risposta</b> <span class="badge badge--danger">${given === null ? 'Non data' : given ? 'VERO' : 'FALSO'}</span></div>
                  <div class="review-item__row"><b>Risposta corretta</b> <span class="badge badge--success">${question.answer ? 'VERO' : 'FALSO'}</span></div>
                  ${answerExplanation(question)}
                  <div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap">${sourceBadge(question)}<span class="badge">${escapeHtml(topicLabel(question.topic))}</span>${reviewLessonLink(question)}</div>
                </div>`).join('')}
            </div>
          </div>` : ''}
      </div>`;

    summaryRoot.querySelector('[data-retry]')?.addEventListener('click', () => {
      sessionStorage.setItem('gdl.retry.ids', JSON.stringify(mistakes.map((item) => item.question.id)));
      window.location.hash = `#/quiz/avvia/ripasso?r=${Date.now()}`;
    });
    summaryRoot.querySelector('[data-again]')?.addEventListener('click', () => {
      window.location.hash = `#/quiz/avvia/${mode}${topic ? `?topic=${encodeURIComponent(topic)}&r=${Date.now()}` : `?r=${Date.now()}`}`;
    });
  }

  function answer(value) {
    const question = currentQuestion();
    if (typeof answers.get(question.id) === 'boolean') return;
    const responseMs = Math.max(0, Date.now() - questionStartedAt);
    answers.set(question.id, value);
    answerQuestion(question, value === question.answer, { responseMs, mode, sessionId });
    drawQuestion();
    questionStartedAt = Date.now();
  }

  function next() {
    if (index + 1 >= questions.length) {
      showSummary();
      return;
    }
    index += 1;
    drawQuestion();
    questionStartedAt = Date.now();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  card.addEventListener('click', (event) => {
    const choice = event.target.closest('[data-choice]');
    if (choice) {
      answer(choice.dataset.choice === 'true');
      return;
    }
    const confidence = event.target.closest('[data-confidence]');
    if (confidence) {
      rateQuestion(currentQuestion(), confidence.dataset.confidence);
      drawQuestion();
      return;
    }
    if (event.target.closest('[data-next]')) next();
  });

  flagButton.addEventListener('click', () => {
    const on = toggleFlag(currentQuestion().id);
    syncFlag();
    toast(on ? 'Domanda salvata per il ripasso.' : 'Domanda rimossa dai salvati.', { duration: 1800 });
  });

  const onKey = (event) => {
    if (event.target.matches('input, textarea, select')) return;
    if (event.target.closest('[data-confidence]')) return;
    const key = event.key.toLowerCase();
    const question = currentQuestion();
    const isAnswered = typeof answers.get(question.id) === 'boolean';
    if (!isAnswered && ['v', '1'].includes(key)) {
      event.preventDefault();
      answer(true);
    } else if (!isAnswered && ['f', '2', '0'].includes(key)) {
      event.preventDefault();
      answer(false);
    } else if (isAnswered && (key === 'enter' || key === ' ')) {
      event.preventDefault();
      next();
    }
  };
  window.addEventListener('keydown', onKey);

  drawQuestion();

  return {
    node,
    title: label,
    subtitle: `${questions.length} ${questions.length === 1 ? 'domanda' : 'domande'} · ${mode === 'argomento' && topic ? topicLabel(topic) : 'feedback immediato'}`,
    cleanup() {
      clearInterval(elapsedTimer);
      window.removeEventListener('keydown', onKey);
      if (!saved && answers.size) {
        const summary = summarizeQuiz(questions, Object.fromEntries(answers));
        saved = true;
        saveQuizSession({ id: sessionId, mode, questions, summary, durationMs: Date.now() - startedAt });
      }
    }
  };
}
