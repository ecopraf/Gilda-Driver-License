import { data } from '../data.js';
import { addSession, answerQuestion } from '../store.js';
import { buildExam, evaluateExam, topicDistribution, EXAM, Countdown } from '../core/exam.js';
import { icon } from '../icons.js';
import { el, escapeHtml, toast, confirmDialog, emptyState } from '../ui.js';
import { formatDuration } from '../core/format.js';
import { readActive, writeActive, clearActive, saveResult, questionFromId } from './exam-session.js';

export function renderRunner() {
  return runner(readActive());
}

function runner(active) {
  if (!active) {
    const questions = buildExam(data.examQuestions);
    if (!questions.length) {
      return {
        node: el(`<div class="card">${emptyState({ iconName: 'alert', title: 'Banca dati vuota', text: 'Non ci sono domande disponibili per la simulazione.' })}</div>`),
        title: 'Simulazione',
        subtitle: 'Errore'
      };
    }
    active = {
      id: `exam_${Date.now().toString(36)}`,
      startedAt: Date.now(),
      answers: {},
      index: 0,
      questionIds: questions.map((question) => question.id),
      durationMs: EXAM.durationMs,
      maxErrors: EXAM.maxErrors
    };
    writeActive(active);
  }

  const questions = active.questionIds.map(questionFromId).filter(Boolean);
  if (!questions.length) {
    clearActive();
    window.location.hash = '#/esame';
    return { node: el('<div class="boot"><p>Preparo la simulazione…</p></div>'), title: 'Simulazione', subtitle: '' };
  }

  const answers = { ...active.answers };
  let index = Math.min(Math.max(0, Number(active.index) || 0), questions.length - 1);
  const durationLimit = Number(active.durationMs) || EXAM.durationMs;
  const maxErrors = Number(active.maxErrors) || EXAM.maxErrors;
  const custom = Boolean(active.custom);
  const examTitle = active.title || (custom ? 'Simulazione personalizzata' : 'Simulazione d’esame');
  const clock = new Countdown({ durationMs: durationLimit, startedAt: active.startedAt });
  let submitted = false;
  let tickTimer = null;
  const responseTimes = {};
  let questionStartedAt = Date.now();

  const node = el(`
    <div class="stack">
      <h1 class="sr-only">${escapeHtml(examTitle)}</h1>
      <div class="exam-bar">
        <span class="badge badge--primary">${escapeHtml(examTitle)}</span>
        <span class="timer" id="exam-timer" role="timer">${icon('clock', 15)} <span>${formatDuration(durationLimit)}</span></span>
        <span class="small muted" id="exam-position">Domanda 1 di ${questions.length}</span>
        <div class="spacer"></div>
        <span class="badge badge--warn">Max ${maxErrors} ${maxErrors === 1 ? 'errore' : 'errori'}</span>
        <button class="btn btn--danger btn--sm" id="exam-submit" type="button">${icon('check', 15)} Consegna</button>
      </div>
      <div style="display:grid;grid-template-columns:minmax(0,1fr) 286px;gap:20px;align-items:start" id="exam-layout">
        <div class="card quiz-card" id="exam-card"></div>
        <aside class="card" style="position:sticky;top:140px">
          <div class="card__head" style="margin-bottom:10px">
            <div>
              <div class="card__title" style="font-size:.9rem">Le tue risposte</div>
              <div class="card__sub" id="exam-answered">0 di ${questions.length}</div>
            </div>
          </div>
          <div class="exam-grid" id="exam-grid"></div>
          <div class="row" style="gap:10px;margin-top:12px;flex-wrap:wrap;font-size:.68rem;color:var(--muted)">
            <span class="row" style="gap:4px"><i style="width:10px;height:10px;border-radius:3px;background:var(--primary-soft);display:inline-block"></i> risposta</span>
            <span class="row" style="gap:4px"><i style="width:10px;height:10px;border-radius:3px;border:1px solid var(--line);display:inline-block"></i> da fare</span>
          </div>
          <div class="divider" style="margin:12px 0"></div>
          <p class="tiny muted" style="margin-bottom:10px">Puoi cambiare risposta fino alla consegna. Le domande senza risposta contano come errori.</p>
          <button class="btn btn--primary btn--block" id="exam-submit-2" type="button">Consegna la prova</button>
        </aside>
      </div>
    </div>`);

  const card = node.querySelector('#exam-card');
  const grid = node.querySelector('#exam-grid');
  const timerEl = node.querySelector('#exam-timer');
  const positionEl = node.querySelector('#exam-position');
  const answeredEl = node.querySelector('#exam-answered');

  function save() {
    writeActive({ ...active, answers, index });
  }

  function drawTimer() {
    const remaining = clock.remainingMs();
    const minutes = remaining / 60000;
    timerEl.querySelector('span').textContent = formatDuration(remaining);
    timerEl.classList.toggle('is-warning', minutes <= 5 && minutes > 1);
    timerEl.classList.toggle('is-danger', minutes <= 1);
    if (remaining <= 0 && !submitted) submit(true);
  }

  function drawGrid() {
    grid.innerHTML = questions.map((question, i) => {
      const answered = typeof answers[question.id] === 'boolean';
      return `<button type="button" class="exam-dot ${answered ? 'is-answered' : ''} ${i === index ? 'is-current' : ''}" data-jump="${i}" aria-label="Domanda ${i + 1}${answered ? ', risposta data' : ', senza risposta'}">${i + 1}</button>`;
    }).join('');
    answeredEl.textContent = `${Object.keys(answers).length} di ${questions.length}`;
    positionEl.textContent = `Domanda ${index + 1} di ${questions.length}`;
  }

  function drawQuestion() {
    const question = questions[index];
    const given = answers[question.id];
    card.innerHTML = `
      <div class="quiz-tags">
        <span class="badge badge--primary">Domanda ${index + 1} di ${questions.length}</span>
        <span class="badge">Vero o falso</span>
      </div>
      <div class="quiz-q">${escapeHtml(question.question)}</div>
      ${question.image ? `<img src="${escapeHtml(question.image)}" alt="Immagine della domanda" class="quiz-image" loading="lazy" decoding="async">` : ''}
      <div class="quiz-options">
        <button class="answer-btn ${given === true ? 'is-selected' : ''}" data-choice="true" type="button" aria-pressed="${given === true}">
          <span class="answer-btn__key">V</span> VERO
        </button>
        <button class="answer-btn ${given === false ? 'is-selected' : ''}" data-choice="false" type="button" aria-pressed="${given === false}">
          <span class="answer-btn__key">F</span> FALSO
        </button>
      </div>
      <div class="quiz-footer" style="justify-content:space-between">
        <button class="btn btn--ghost btn--sm" data-prev ${index === 0 ? 'disabled' : ''}>${icon('arrow-left', 15)} Precedente</button>
        <span class="tiny muted">Nessun feedback durante la prova</span>
        <button class="btn btn--soft btn--sm" data-next ${index === questions.length - 1 ? 'disabled' : ''}>Successiva ${icon('arrow-right', 15)}</button>
      </div>`;
    drawGrid();
    drawTimer();
    questionStartedAt = Date.now();
  }

  function choose(value) {
    if (submitted) return;
    const question = questions[index];
    if (responseTimes[question.id] == null) {
      responseTimes[question.id] = Math.max(0, Date.now() - questionStartedAt);
    }
    answers[question.id] = value;
    save();
    drawQuestion();
  }

  function go(delta) {
    const nextIndex = index + delta;
    if (nextIndex < 0 || nextIndex >= questions.length) return;
    index = nextIndex;
    save();
    drawQuestion();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function submit(auto = false) {
    if (submitted) return;
    const unanswered = questions.filter((question) => typeof answers[question.id] !== 'boolean').length;
    if (!auto) {
      const ok = await confirmDialog({
        title: 'Consegnare la prova?',
        message: unanswered
          ? `Hai lasciato ${unanswered} ${unanswered === 1 ? 'domanda senza risposta' : 'domande senza risposta'}. Contano come errori. Vuoi consegnare comunque?`
          : 'Hai risposto a tutte le domande. Vuoi consegnare la prova?',
        confirmLabel: 'Consegna',
        cancelLabel: 'Continua la prova',
        danger: true
      });
      if (!ok) return;
    }
    submitted = true;
    clearInterval(tickTimer);
    const durationMs = Math.min(durationLimit, clock.elapsedMs());
    const evaluation = evaluateExam(questions, answers, { maxErrors });
    const at = new Date().toISOString();
    const sessionId = addSession({
      id: active.id,
      type: custom ? 'custom-exam' : 'exam',
      mode: custom ? 'personalizzata' : 'esame',
      custom,
      maxErrors,
      at,
      total: questions.length,
      correct: evaluation.correct,
      wrong: evaluation.wrong,
      unanswered: evaluation.unanswered,
      passed: evaluation.passed,
      durationMs,
      topics: topicDistribution(questions)
    });
    for (const question of questions) {
      const given = answers[question.id];
      const hasAnswer = typeof given === 'boolean';
      const isCorrect = hasAnswer && given === question.answer;
      answerQuestion(question, isCorrect, {
        responseMs: hasAnswer ? responseTimes[question.id] ?? null : null,
        mode: custom ? 'custom-exam' : 'exam',
        sessionId: active.id,
        answerGiven: hasAnswer ? given : null,
        answerCorrect: hasAnswer ? isCorrect : null
      });
    }
    saveResult({
      id: sessionId,
      at,
      durationMs,
      answers,
      questions,
      total: questions.length,
      correct: evaluation.correct,
      wrong: evaluation.wrong,
      unanswered: evaluation.unanswered,
      passed: evaluation.passed,
      maxErrors,
      custom,
      title: examTitle,
      durationLimitMs: durationLimit
    });
    clearActive();
    if (auto) toast('Tempo scaduto: prova consegnata automaticamente.', { type: 'warn', duration: 4200 });
    window.location.hash = `#/esame/esito/${sessionId}`;
  }

  card.addEventListener('click', (event) => {
    const choice = event.target.closest('[data-choice]');
    if (choice) {
      choose(choice.dataset.choice === 'true');
      return;
    }
    if (event.target.closest('[data-prev]')) go(-1);
    if (event.target.closest('[data-next]')) go(1);
  });

  grid.addEventListener('click', (event) => {
    const dot = event.target.closest('[data-jump]');
    if (!dot) return;
    index = Number(dot.dataset.jump);
    save();
    drawQuestion();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  node.querySelector('#exam-submit').addEventListener('click', () => submit(false));
  node.querySelector('#exam-submit-2').addEventListener('click', () => submit(false));

  const onKey = (event) => {
    if (event.target.matches('input, textarea, select')) return;
    const key = event.key.toLowerCase();
    if (['v', '1'].includes(key)) {
      event.preventDefault();
      choose(true);
    } else if (['f', '2', '0'].includes(key)) {
      event.preventDefault();
      choose(false);
    } else if (key === 'arrowleft') {
      event.preventDefault();
      go(-1);
    } else if (key === 'arrowright') {
      event.preventDefault();
      go(1);
    }
  };
  window.addEventListener('keydown', onKey);

  const beforeUnload = (event) => {
    if (submitted) return;
    save();
    event.preventDefault();
    event.returnValue = '';
  };
  window.addEventListener('beforeunload', beforeUnload);

  drawQuestion();
  tickTimer = setInterval(drawTimer, 500);
  if (clock.isExpired()) submit(true);

  return {
    node,
    title: custom ? 'Simulazione personalizzata in corso' : 'Simulazione in corso',
    subtitle: `${questions.length} domande · tempo rimasto`,
    cleanup() {
      clearInterval(tickTimer);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('beforeunload', beforeUnload);
      if (!submitted) save();
    }
  };
}
