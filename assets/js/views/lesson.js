import { data, getQuestion, topicLabel, loadExplanations } from '../data.js';
import { store, startLesson, saveLessonScroll, pauseLessonSession, resumeLessonSession, endLessonSession, completeLesson, toggleFavorite, isFavorite, answerQuestion, rateQuestion } from '../store.js';
import { createEventId } from '../events/model.js';
import { icon } from '../icons.js';
import { el, escapeHtml, toast, progressBar, sourceBadge, difficultyLabel, reviewLessonLink, answerExplanation, confidencePicker } from '../ui.js';
import { diagramSVG, hasDiagram } from '../diagrams.js';
import { signVisual } from '../sign-visual.js';
import { openSign } from './signs.js';
import { formatDate } from '../core/date.js';
import { clamp } from '../core/format.js';
import { reviewLabel } from '../core/srs.js';

const EXTRA_LESSON_SIGNS = {
  L01: ['autostrada', 'una-direzione', 'strada-senza-uscita'],
  L12: ['senso-vietato', 'una-direzione'],
  L14: ['pannello-distanza'],
  L16: ['direzione-dritto', 'direzione-destra', 'direzione-sinistra', 'rotatoria-obbligo'],
  L22: ['catene-neve', 'limite-altezza'],
  L23: ['autostrada', 'limite-altezza', 'divieto-mezzi-pesanti'],
  L24: ['limite-50', 'limite-30', 'divieto-clacson'],
  L25: ['divieto-clacson', 'area-servizio']
};

const CALLOUTS = {
  example: { icon: 'lightbulb', label: 'Esempio pratico', cls: 'example' },
  errors: { icon: 'alert', label: 'Errori frequenti nei quiz', cls: 'error' },
  trick: { icon: 'sparkles', label: 'Trucco per ricordare', cls: 'trick' },
  key: { icon: 'target', label: 'Da memorizzare', cls: 'key' },
  summary: { icon: 'check', label: 'Riepilogo', cls: 'summary' },
  note: { icon: 'info', label: 'Nota', cls: '' }
};

function sectionHTML(section, index) {
  const id = section.id || `sezione-${index + 1}`;
  if (section.kind === 'figure') {
    if (!section.diagram || !hasDiagram(section.diagram)) return '';
    return `<figure class="figure" id="${id}">${diagramSVG(section.diagram)}<figcaption>${section.caption || ''}</figcaption></figure>`;
  }
  const callout = CALLOUTS[section.kind];
  if (!callout) {
    return `<section id="${id}">
      ${section.title ? `<h2>${section.title}</h2>` : ''}
      ${section.html || ''}
    </section>`;
  }
  return `<section id="${id}">
    <div class="callout callout--${callout.cls}">
      <div class="callout__head">${icon(callout.icon, 16)} ${callout.label}</div>
      ${section.title ? `<h3 style="margin:0 0 8px;font-size:1rem">${section.title}</h3>` : ''}
      ${section.html || ''}
    </div>
  </section>`;
}


function sourcesHTML(lesson) {
  const refs = lesson.references || [];
  if (!refs.length) return '';
  const reviewed = lesson.audit?.status === 'reviewed';
  const status = reviewed
    ? `<span class="badge badge--soft">${icon('check', 12)} Verificato al ${formatDate(lesson.audit.verifiedAt)}</span>`
    : '<span class="badge badge--warn">Fonti mappate · verifica in corso</span>';
  return `<details id="fonti-modulo" class="lesson-sources">
    <summary>
      <span class="lesson-sources__label">${icon('shield', 14)} Fonti e verifica</span>
      ${status}
    </summary>
    <div class="lesson-sources__body">
      <p class="small muted" style="margin:0 0 10px">${escapeHtml(lesson.audit?.notes || '')}</p>
      <ul class="small" style="margin:0;padding-left:1.1em">
        ${refs.map((ref) => `<li><a href="${escapeHtml(ref.url)}" target="_blank" rel="noopener">${escapeHtml(ref.label)}</a></li>`).join('')}
      </ul>
      <p class="tiny muted" style="margin:10px 0 0">Verifica normativa aggiornata al ${formatDate(lesson.audit?.normativeCutoff)}. Le fonti ufficiali prevalgono sempre su questo materiale didattico.</p>
    </div>
  </details>`;
}

function mountMiniQuiz(container, questions, lesson, sessionId) {
  let index = 0;
  let answered = false;
  const answers = new Map();
  let finished = false;
  let questionStartedAt = Date.now();

  function scheduleNote(question) {
    const srs = store.state.questionStats[question.id]?.srs;
    if (!srs) return '';
    return `<div class="feedback__schedule">${icon('clock', 14)} Prossima revisione: <strong>${escapeHtml(reviewLabel(srs))}</strong></div>`;
  }

  function draw() {
    if (finished) {
      const correct = questions.filter((question) => answers.get(question.id) === question.answer).length;
      const ratio = correct / questions.length;
      container.innerHTML = `
        <div class="card__head">
          <div>
            <div class="card__title">Verifica del modulo</div>
            <div class="card__sub">${correct} risposte corrette su ${questions.length}</div>
          </div>
          <span class="badge ${ratio >= 0.8 ? 'badge--success' : ratio >= 0.6 ? 'badge--warn' : 'badge--danger'}">${Math.round(ratio * 100)}%</span>
        </div>
        ${progressBar(ratio, { tone: ratio >= 0.8 ? 'success' : ratio >= 0.6 ? 'warn' : 'danger', label: 'Padronanza dell’argomento' })}
        <p class="small" style="margin-top:14px">${ratio >= 0.8
          ? 'Ottimo: hai capito i punti chiave del modulo. Puoi passare al quiz completo per consolidare.'
          : ratio >= 0.6
            ? 'Buona base, ma qualche regola va ripassata. Rileggi le sezioni evidenziate e riprova.'
            : 'Meglio fermarsi un momento: rileggi il modulo e rifai la verifica. Nessuna fretta.'}</p>
        <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:12px">
          <button class="btn btn--primary" data-restart>${icon('refresh', 16)} Ripeti la verifica</button>
          <a class="btn btn--ghost" href="#/quiz/avvia/argomento?topic=${encodeURIComponent(lesson.topic)}">${icon('target', 16)} Quiz completo sull’argomento</a>
        </div>`;
      return;
    }

    const question = questions[index];
    const given = answers.get(question.id);
    const isAnswered = typeof given === 'boolean';
    const correct = isAnswered && given === question.answer;

    container.innerHTML = `
      <div class="card__head">
        <div>
          <div class="card__title">Verifica del modulo</div>
          <div class="card__sub">Domanda ${index + 1} di ${questions.length}</div>
        </div>
        <span class="badge badge--soft">Mini quiz</span>
      </div>
      ${progressBar((index + (isAnswered ? 1 : 0)) / questions.length, { size: 'sm', label: 'Avanzamento del mini quiz' })}
      <div class="quiz-tags" style="margin-top:14px">
        <span class="badge">${escapeHtml(topicLabel(question.topic))}</span>
        <span class="badge">${difficultyLabel(question.difficulty)}</span>
        ${sourceBadge(question)}
      </div>
      <div class="quiz-q">${escapeHtml(question.question)}</div>
      <div class="quiz-options">
        <button class="answer-btn ${isAnswered ? (question.answer === true ? 'is-correct' : 'is-dim') : ''}" data-choice="true" ${isAnswered ? 'disabled' : ''}>
          <span class="answer-btn__key">V</span> VERO
        </button>
        <button class="answer-btn ${isAnswered ? (question.answer === false ? 'is-correct' : 'is-dim') : ''}" data-choice="false" ${isAnswered ? 'disabled' : ''}>
          <span class="answer-btn__key">F</span> FALSO
        </button>
      </div>
      ${isAnswered ? `
        <div class="feedback ${correct ? 'feedback--ok' : 'feedback--ko'}">
          <div class="feedback__head">${icon(correct ? 'check' : 'x', 18)} ${correct ? 'Risposta corretta' : 'Risposta sbagliata'}</div>
          <div class="feedback__answer">La risposta giusta è <strong>${question.answer ? 'VERO' : 'FALSO'}</strong>.</div>
          ${answerExplanation(question)}
          ${scheduleNote(question)}
          ${confidencePicker(store.state.questionStats[question.id]?.srs, { correct })}
          ${question.whyWrong ? `<div class="feedback__why"><strong>Perché l’altra risposta non va bene:</strong> ${escapeHtml(question.whyWrong)}</div>` : ''}
          ${reviewLessonLink(question)}
        </div>
        <div class="quiz-footer">
          <button class="btn btn--primary" data-next>${index + 1 === questions.length ? 'Vedi il risultato' : 'Domanda successiva'} ${icon('arrow-right', 16)}</button>
        </div>` : ''}`;
  }

  container.addEventListener('click', (event) => {
    const choice = event.target.closest('[data-choice]');
    if (choice && !answered) {
      const question = questions[index];
      const value = choice.dataset.choice === 'true';
      const responseMs = Math.max(0, Date.now() - questionStartedAt);
      answers.set(question.id, value);
      answered = true;
      answerQuestion(question, value === question.answer, { responseMs, mode: 'lesson', sessionId });
      draw();
      questionStartedAt = Date.now();
      return;
    }
    const confidence = event.target.closest('[data-confidence]');
    if (confidence) {
      rateQuestion(questions[index], confidence.dataset.confidence);
      draw();
      return;
    }
    if (event.target.closest('[data-next]')) {
      if (index + 1 >= questions.length) finished = true;
      else {
        index += 1;
        answered = answers.has(questions[index].id);
      }
      draw();
      questionStartedAt = Date.now();
      return;
    }
    if (event.target.closest('[data-restart]')) {
      index = 0;
      answered = false;
      finished = false;
      answers.clear();
      draw();
      questionStartedAt = Date.now();
    }
  });

  draw();
}

export async function render({ params }) {
  loadExplanations().catch(() => {});
  const lesson = data.lessonById.get(params.id);
  if (!lesson) {
    return {
      node: el(`<div class="card">${icon('alert', 28)}<h1>Modulo non trovato</h1><p class="muted">Il modulo richiesto non esiste.</p><a class="btn btn--primary" href="#/impara">Torna al corso</a></div>`),
      title: 'Modulo non trovato',
      subtitle: 'Impara'
    };
  }

  startLesson(lesson.id);
  if (!document.hidden) resumeLessonSession(lesson.id);
  const lessonSessionId = createEventId('lesson-session');
  const state = store.state;
  const entry = state.lessons[lesson.id] || {};
  const sections = (lesson.sections || []).filter(Boolean);
  const toc = sections.filter((section) => section.title && section.kind !== 'figure');
  const miniQuestions = (lesson.miniQuiz || []).map((id) => getQuestion(id)).filter(Boolean);
  const extraSignIds = EXTRA_LESSON_SIGNS[lesson.id] || [];
  const relatedSigns = data.signs.filter((sign) => sign.lesson === lesson.id || extraSignIds.includes(sign.id));
  const index = data.lessons.findIndex((item) => item.id === lesson.id);
  const prev = data.lessons[index - 1] || null;
  const next = data.lessons[index + 1] || null;
  const favorite = isFavorite('lessons', lesson.id);
  let completed = entry.status === 'done';

  const node = el(`
    <div>
      <div class="reading-bar" aria-hidden="true"><div class="reading-bar__fill" id="reading-fill"></div></div>
      <div class="lesson-hero">
        <div class="lesson-hero__meta">
          <a class="chip" href="#/impara">${icon('arrow-left', 14)} Corso</a>
          <span class="badge badge--primary">Modulo ${String(lesson.order).padStart(2, '0')}</span>
          <span class="badge">${escapeHtml(topicLabel(lesson.topic))}</span>
          <span class="badge">${icon('clock', 12)} ${lesson.minutes} min</span>
          <span class="badge">${lesson.level === 1 ? 'Base' : lesson.level === 2 ? 'Intermedia' : 'Avanzata'}</span>
          <span class="badge">Aggiornato ${formatDate(lesson.updatedAt)}</span>
          <div class="spacer"></div>
          <button class="btn btn--sm ${favorite ? 'btn--soft' : 'btn--ghost'}" id="fav-btn" type="button">
            ${icon('bookmark', 15)} <span>${favorite ? 'Nei preferiti' : 'Salva'}</span>
          </button>
        </div>
        <h1>${escapeHtml(lesson.title)}</h1>
        <p class="lead">${escapeHtml(lesson.subtitle)}</p>
        <div class="row" style="gap:12px;flex-wrap:wrap">
          ${progressBar(entry.scroll || 0, { size: 'sm', label: 'Avanzamento di lettura' })}
          <span class="tiny muted" id="read-label">${Math.round((entry.scroll || 0) * 100)}% letto</span>
          <div class="spacer"></div>
          <button class="btn btn--sm ${completed ? 'btn--ghost' : 'btn--primary'}" id="complete-btn" type="button" ${completed ? 'disabled' : ''}>
            ${icon(completed ? 'check' : 'book-open', 15)} ${completed ? 'Modulo completato' : 'Segna come completato'}
          </button>
        </div>
      </div>

      <div class="reader">
        <article class="reader__body" id="article">
          ${lesson.objectives?.length ? `
            <div class="callout callout--key">
              <div class="callout__head">${icon('target', 16)} Al termine di questo modulo saprai</div>
              <ul>${lesson.objectives.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>
            </div>` : ''}
          ${relatedSigns.length ? `
            <section class="lesson-signs" id="segnali-modulo">
              <div class="lesson-signs__head">
                <div>
                  <div class="eyebrow">${icon('signs', 14)} Segnaletica del modulo</div>
                  <h2>Riconosci i segnali sulla strada</h2>
                  <p class="small muted">Tocca un segnale per aprire la scheda completa. Immagini ufficiali e schemi coerenti con la segnaletica italiana.</p>
                </div>
                <a class="link-arrow small" href="#/ripassa">Tutti i segnali ${icon('arrow-right', 14)}</a>
              </div>
              <div class="lesson-signs__grid">
                ${relatedSigns.map((sign) => `
                  <button class="sign-ref" type="button" data-sign-ref="${sign.id}" aria-label="Apri la scheda di ${escapeHtml(sign.name)}">
                    <span class="sign-ref__art">${signVisual(sign, { size: 64 })}</span>
                    <span class="sign-ref__name">${escapeHtml(sign.name)}</span>
                  </button>`).join('')}
              </div>
            </section>` : ''}
          ${sections.map(sectionHTML).join('')}
          <div id="mini-quiz" class="card" style="margin-top:28px"></div>
          ${sourcesHTML(lesson)}
          <div class="lesson-nav">
            ${prev ? `<a href="#/lezione/${prev.id}"><span>${icon('arrow-left', 13)} Modulo precedente</span><b>${escapeHtml(prev.title)}</b></a>` : '<span></span>'}
            ${next ? `<a href="#/lezione/${next.id}" style="text-align:right"><span>Modulo successivo ${icon('arrow-right', 13)}</span><b>${escapeHtml(next.title)}</b></a>` : '<span></span>'}
          </div>
        </article>

        <aside class="reader__aside">
          <div class="card card--pad-sm">
            <div class="card__title" style="font-size:.85rem;margin-bottom:8px">In questo modulo</div>
            <div class="reader__toc">
              ${relatedSigns.length ? `<a href="#/lezione/${lesson.id}" data-scroll="segnali-modulo">Segnali del modulo</a>` : ''}
              ${toc.map((section, i) => `<a href="#/lezione/${lesson.id}" data-scroll="${section.id || `sezione-${sections.indexOf(section) + 1}`}">${escapeHtml(section.title)}</a>`).join('')}
            </div>
          </div>
          <div class="card card--pad-sm">
            <div class="card__title" style="font-size:.85rem">Dopo questo modulo</div>
            <p class="tiny muted" style="margin:6px 0 10px">Fai la verifica e poi un quiz da 10 domande sull’argomento.</p>
            <a class="btn btn--soft btn--sm btn--block" href="#/quiz/avvia/argomento?topic=${encodeURIComponent(lesson.topic)}">${icon('target', 15)} Allenati</a>
            ${next ? `<a class="btn btn--ghost btn--sm btn--block" style="margin-top:8px" href="#/lezione/${next.id}">Modulo successivo ${icon('arrow-right', 14)}</a>` : ''}
          </div>
        </aside>
      </div>
    </div>`);

  const fill = node.querySelector('#reading-fill');
  const readLabel = node.querySelector('#read-label');
  const completeBtn = node.querySelector('#complete-btn');
  const article = node.querySelector('#article');

  function updateCompleteUI() {
    if (completed) {
      completeBtn.disabled = true;
      completeBtn.className = 'btn btn--sm btn--ghost';
      completeBtn.innerHTML = `${icon('check', 15)} Modulo completato`;
      readLabel.textContent = '100% letto';
    }
  }

  function markDone(silent = false) {
    if (completed) return;
    const isNew = completeLesson(lesson.id);
    completed = true;
    updateCompleteUI();
    if (isNew && !silent) {
      toast('Modulo completato. Bel passo avanti!', { type: 'success' });
    }
  }

  completeBtn.addEventListener('click', () => markDone(false));

  node.querySelector('#fav-btn').addEventListener('click', (event) => {
    const on = toggleFavorite('lessons', lesson.id);
    const button = event.currentTarget;
    button.className = `btn btn--sm ${on ? 'btn--soft' : 'btn--ghost'}`;
    button.innerHTML = `${icon('bookmark', 15)} <span>${on ? 'Nei preferiti' : 'Salva'}</span>`;
  });

  node.querySelectorAll('[data-sign-ref]').forEach((button) => {
    button.addEventListener('click', () => openSign(button.dataset.signRef));
  });

  node.querySelectorAll('[data-scroll]').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      const target = node.querySelector(`#${CSS.escape(link.dataset.scroll)}`);
      if (target) {
        const top = target.getBoundingClientRect().top + window.scrollY - 86;
        window.scrollTo({ top, behavior: 'smooth' });
      }
    });
  });

  let saveTimer = null;
  let lastPercent = -1;
  let raf = 0;

  function saveCurrentScroll() {
    const doc = document.documentElement;
    const max = doc.scrollHeight - window.innerHeight;
    if (max > 0) saveLessonScroll(lesson.id, clamp(window.scrollY / max, 0, 1));
  }

  function onVisibilityChange() {
    if (document.hidden) {
      clearTimeout(saveTimer);
      saveTimer = null;
      pauseLessonSession(lesson.id);
      saveCurrentScroll();
    } else if (!completed) {
      resumeLessonSession(lesson.id);
    }
  }

  function onPageHide() {
    clearTimeout(saveTimer);
    saveTimer = null;
    pauseLessonSession(lesson.id);
    saveCurrentScroll();
  }

  function onPageShow() {
    if (!document.hidden && !completed) resumeLessonSession(lesson.id);
  }

  function onScroll() {
    if (document.hidden) return;
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      if (document.hidden) return;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? clamp(window.scrollY / max, 0, 1) : 1;
      fill.style.width = `${Math.round(ratio * 100)}%`;
      const percent = Math.round(ratio * 100);
      if (percent !== lastPercent) {
        lastPercent = percent;
        readLabel.textContent = `${percent}% letto`;
      }
      if (ratio >= 0.985 && doc.scrollHeight > window.innerHeight + 260 && !completed) markDone(true);
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => saveLessonScroll(lesson.id, ratio), 700);

      let currentId = null;
      for (const section of sections) {
        const sectionId = section.id;
        if (!sectionId) continue;
        const element = node.querySelector(`#${CSS.escape(sectionId)}`);
        if (element && element.getBoundingClientRect().top < 140) currentId = sectionId;
      }
      node.querySelectorAll('[data-scroll]').forEach((link) => {
        link.classList.toggle('is-current', link.dataset.scroll === currentId);
      });
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('pagehide', onPageHide);
  window.addEventListener('pageshow', onPageShow);
  if (document.hidden) pauseLessonSession(lesson.id);
  onScroll();

  if (miniQuestions.length) mountMiniQuiz(node.querySelector('#mini-quiz'), miniQuestions, lesson, lessonSessionId);
  else node.querySelector('#mini-quiz')?.remove();

  const saved = Number(entry.scroll) || 0;
  let resumeTimer = null;
  if (!completed && saved > 0.12 && saved < 0.94) {
    resumeTimer = setTimeout(() => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      if (max > 0) {
        window.scrollTo({ top: saved * max, behavior: 'smooth' });
        toast('Ripreso dal punto in cui eri rimasta.', { duration: 2400 });
      }
    }, 320);
  }

  return {
    node,
    title: lesson.title,
    subtitle: `Modulo ${String(lesson.order).padStart(2, '0')} · ${lesson.topicLabel || topicLabel(lesson.topic)}`,
    cleanup() {
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('pageshow', onPageShow);
      cancelAnimationFrame(raf);
      clearTimeout(saveTimer);
      clearTimeout(resumeTimer);
      saveCurrentScroll();
      endLessonSession(lesson.id);
    }
  };
}
