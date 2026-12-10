import { data } from '../data.js';
import { store } from '../store.js';
import { icon } from '../icons.js';
import { el, ring, progressBar, statTile, topicRow, escapeHtml, sourceBadge } from '../ui.js';
import {
  readiness, levelInfo, lessonsDone, completion, overallAccuracy, totalAnswered,
  dailyProgress, weakTopics, recommendedLesson, studyPlan, weeklyActivity, examStats, bestExam,
  scenarioSummary
} from '../core/stats.js';
import { dayKey, formatDate, weekdayShort } from '../core/date.js';
import { dueCount, nextDueAt, reviewLabel } from '../core/srs.js';
import { recurringMistakes } from '../core/mistakes.js';
import { formatElapsed, pct } from '../core/format.js';

function greeting() {
  const hour = new Date().getHours();
  if (hour < 6) return 'Buonanotte';
  if (hour < 13) return 'Buongiorno';
  if (hour < 18) return 'Buon pomeriggio';
  return 'Buonasera';
}

function motivational() {
  const messages = data.config?.motivational || ['Un passo alla volta, ogni giorno.'];
  const index = Math.floor(Date.now() / 86400000) % messages.length;
  return messages[index];
}

function miniBars(days) {
  const max = Math.max(1, ...days.map((day) => day.questions));
  return `
    <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px;align-items:end;height:82px">
      ${days.map((day) => {
        const height = Math.max(6, Math.round((day.questions / max) * 66));
        const today = day.day === dayKey();
        return `<div style="display:grid;gap:5px;justify-items:center;align-content:end;height:100%" title="${day.questions} domande il ${formatDate(day.day)}">
          <div style="width:100%;max-width:26px;height:${height}px;border-radius:6px;background:${today ? 'linear-gradient(180deg,var(--primary),var(--violet))' : 'var(--surface-3)'}"></div>
          <span class="tiny muted">${weekdayShort(day.day)}</span>
        </div>`;
      }).join('')}
    </div>`;
}

export async function render() {
  const state = store.state;
  const name = state.profile.name?.trim() || 'Gilda';
  const ready = readiness(state, data.lessons, { questionTotal: data.examQuestions.length, topics: data.topics });
  const level = levelInfo(state, data.lessons);
  const done = lessonsDone(state, data.lessons);
  const comp = completion(state, data.lessons);
  const accuracy = overallAccuracy(state);
  const answered = totalAnswered(state);
  const daily = dailyProgress(state, state.settings.dailyGoal);
  const rec = recommendedLesson(state, data.lessons);
  const plan = studyPlan(state, data.lessons, data.topics);
  const weak = weakTopics(state, data.topics, 3);
  const unstarted = data.topics.filter((topic) => !state.topicStats[topic.id]?.seen).slice(0, 3);
  const focusTopics = weak.length ? weak : unstarted;
  const exams = examStats(state);
  const best = bestExam(state);
  const lastExam = [...state.sessions].reverse().find((session) => session.type === 'exam');
  const quizCount = state.sessions.filter((session) => session.type === 'quiz').length;
  const week = weeklyActivity(state, 7);
  const due = dueCount(state);
  const nextDue = nextDueAt(state);
  const info = data.sourceCounts;
  const mistakeInsight = recurringMistakes(state, data.questionsById, data.topics, { limit: 3 });
  const scenarioSessions = state.sessions.filter((session) => session.type === 'scenario').length;
  const scenarios = scenarioSummary(state, data.scenarios.length);

  const stats = `
    <div class="grid grid--4">
      ${statTile({ iconName: 'book', value: `${done}<span class="muted" style="font-size:.85rem;font-weight:700">/${data.lessons.length}</span>`, label: 'Lezioni completate', hint: pct(comp) + ' del corso' })}
      ${statTile({ iconName: 'target', value: String(quizCount), label: 'Quiz completati', hint: `${answered} domande affrontate`, tone: 'accent' })}
      ${statTile({ iconName: 'check', value: accuracy == null ? '—' : pct(accuracy), label: 'Precisione sulle domande', hint: accuracy == null ? 'Inizia con un quiz' : 'Quiz, mini quiz ed esami · scenari esclusi', tone: 'success' })}
      ${statTile({ iconName: 'award', value: lastExam ? `${lastExam.correct}/${lastExam.total}` : '—', label: 'Ultimo esame', hint: lastExam ? (lastExam.passed ? 'Superato' : 'Non superato') : 'Nessuna simulazione', tone: lastExam ? (lastExam.passed ? 'success' : 'warn') : '' })}
    </div>`;

  const planCard = `
    <div class="card">
      <div class="card__head">
        <div>
          <div class="card__title">Il piano di oggi</div>
          <div class="card__sub">${plan.length} passi scelti in base ai tuoi risultati</div>
        </div>
        <span class="badge badge--primary">${escapeHtml(level.short)}</span>
      </div>
      <div class="stack--sm" style="display:grid;gap:10px">
        ${plan.map((item) => `
          <a class="today__task" href="${item.href}" style="text-decoration:none;color:inherit">
            ${icon(item.icon, 18)}
            <div style="min-width:0">
              <b>${escapeHtml(item.title)}</b>
              <span>${escapeHtml(item.detail)}</span>
            </div>
            <div class="spacer"></div>
            <span class="link-arrow small" style="white-space:nowrap">${escapeHtml(item.action)} ${icon('chevron-right', 14)}</span>
          </a>`).join('')}
      </div>
    </div>`;

  const goalCard = `
    <div class="card dashboard-goal">
      <div class="card__head">
        <div>
          <div class="card__title">Obiettivo giornaliero</div>
          <div class="card__sub">${daily.done} di ${daily.goal} domande · ${daily.lessons} lezioni</div>
        </div>
        ${icon('flame', 20)}
      </div>
      <div class="row" style="gap:18px;align-items:center">
        ${ring({ value: daily.ratio, size: 92, stroke: 9, label: `${Math.round(daily.ratio * 100)}%`, sub: 'oggi', light: true })}
        <div style="flex:1;min-width:0">
          ${miniBars(week)}
        </div>
      </div>
      <div class="row" style="margin-top:12px;gap:8px;flex-wrap:wrap">
        <span class="badge badge--warn">${icon('flame', 12)} ${state.streak.current} ${Number(state.streak.current) === 1 ? 'giorno' : 'giorni'} di fila</span>
        <span class="badge">Record: ${state.streak.best}</span>
      </div>
    </div>`;

  const topicsCard = `
    <div class="card">
      <div class="card__head">
        <div>
          <div class="card__title">${weak.length ? 'Argomenti da migliorare' : 'Da dove iniziare'}</div>
          <div class="card__sub">${weak.length ? 'Ordinati per precisione più bassa' : 'Argomenti ancora da esplorare'}</div>
        </div>
        <a class="link-arrow small" href="#/progressi">Tutti ${icon('arrow-right', 14)}</a>
      </div>
      ${focusTopics.length ? focusTopics.map((topic) => topicRow({
        label: topic.short || topic.label,
        accuracy: topic.accuracy ?? null,
        seen: topic.seen ?? 0,
        mastery: topic.mastery || { id: 'new', label: 'Da iniziare', tone: 'muted' },
        href: `#/quiz/avvia/argomento?topic=${encodeURIComponent(topic.id)}`,
        meta: topic.seen ? `${topic.seen} domande · ${pct(topic.accuracy)}` : 'Nessuna domanda svolta'
      })).join('') : `<p class="muted small">Nessun argomento da segnalare: continua così!</p>`}
    </div>`;

  const continueCard = rec ? `
    <div class="card">
      <div class="card__head">
        <div>
          <div class="card__title">Riprendi il percorso</div>
          <div class="card__sub">${escapeHtml(rec.reason)}</div>
        </div>
        ${icon('book', 20)}
      </div>
      <a class="lesson-card" href="#/lezione/${rec.lesson.id}" style="min-height:0;box-shadow:none;border-color:var(--line)">
        <div class="lesson-card__top">
          <span class="lesson-card__num">MODULO ${String(rec.lesson.order).padStart(2, '0')}</span>
          <span class="badge">${rec.lesson.minutes} min</span>
        </div>
        <h3>${escapeHtml(rec.lesson.title)}</h3>
        <div class="lesson-card__sub">${escapeHtml(rec.lesson.subtitle)}</div>
        <div class="lesson-card__foot">
          <span>${escapeHtml(rec.lesson.topicLabel)}</span>
          <span class="link-arrow">Apri ${icon('arrow-right', 14)}</span>
        </div>
      </a>
    </div>` : '';

  const srsCard = `
    <div class="card">
      <div class="card__head">
        <div>
          <div class="card__title">Ripasso programmato</div>
          <div class="card__sub">La memoria si allena a intervalli</div>
        </div>
        ${icon('clock', 20)}
      </div>
      <div class="row" style="gap:12px;align-items:flex-start;flex-wrap:wrap">
        <div class="stat__icon ${due ? 'stat__icon--warn' : 'stat__icon--success'}">${icon(due ? 'clock' : 'check', 20)}</div>
        <div style="flex:1;min-width:180px">
          <div class="small" style="font-weight:800">${due ? `${due} ${due === 1 ? 'domanda da rivedere' : 'domande da rivedere'} oggi` : 'Nessuna revisione in scadenza'}</div>
          <p class="tiny muted" style="margin:4px 0 0">${due
            ? 'Sono le domande che stai per dimenticare: ripassale ora, mentre il ricordo è ancora fresco.'
            : nextDue
              ? `La prossima revisione è ${reviewLabel({ dueAt: nextDue })}. Intanto puoi consolidare con un quiz.`
              : 'Rispondi a qualche domanda: il piano di memoria costruirà le tue revisioni.'}</p>
        </div>
      </div>
      <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:12px">
        ${due
          ? `<a class="btn btn--primary" href="#/quiz/avvia/programmato">${icon('play', 16)} Ripassa ora</a>`
          : `<a class="btn btn--primary" href="#/allenati">${icon('target', 16)} Allenati</a>`}
        <a class="btn btn--ghost" href="#/quiz/avvia/intelligente">${icon('sparkles', 16)} Ripasso intelligente</a>
        <a class="btn btn--ghost" href="#/progressi">Vedi il piano</a>
      </div>
    </div>`;

  const scenarioCard = `
    <div class="card">
      <div class="card__head">
        <div>
          <div class="card__title">Scenari di guida</div>
          <div class="card__sub">La regola applicata a una situazione reale</div>
        </div>
        ${icon('road', 20)}
      </div>
      <p class="small muted" style="margin-bottom:10px">Leggi la scena, scegli cosa faresti e scopri subito il perché. Ogni scenario è collegato al modulo che spiega la regola.</p>
      <div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:12px">
        <span class="badge">${scenarios.completed}/${scenarios.total} completati</span>
        <span class="badge">${scenarios.accuracy == null ? '—' : pct(scenarios.accuracy)} precisione</span>
        <span class="badge">${scenarioSessions} sessioni</span>
      </div>
      <p class="tiny muted" style="margin:0 0 12px">${scenarios.seen ? `${scenarios.seen} risposte sugli scenari. Questa precisione è separata da quella delle domande e non entra nella preparazione.` : 'Le metriche degli scenari sono separate da quelle delle domande.'}</p>
      <a class="btn btn--primary btn--sm" href="#/scenari">${icon('play', 14)} Allenati con gli scenari</a>
    </div>`;

  const mistakesCard = `
    <div class="card">
      <div class="card__head">
        <div>
          <div class="card__title">Errori ricorrenti</div>
          <div class="card__sub">Le regole che continuano a sfuggirti</div>
        </div>
        ${icon('refresh', 20)}
      </div>
      ${mistakeInsight.hasData ? `
        <p class="small muted" style="margin-bottom:10px">${mistakeInsight.topTopic ? `Il tema con più errori è <strong>${escapeHtml(mistakeInsight.topTopic.label)}</strong>: ${mistakeInsight.topTopic.wrong} errori su ${mistakeInsight.topTopic.seen} risposte.` : ''}</p>
        ${mistakeInsight.questions.slice(0, 2).map((row) => `<div class="row" style="gap:8px;align-items:flex-start;padding:7px 0;border-bottom:1px solid var(--line)">
          <span class="badge badge--danger">${row.wrong}</span>
          <span class="small" style="flex:1;min-width:0">${escapeHtml(row.question.question.length > 95 ? `${row.question.question.slice(0, 93)}…` : row.question.question)}</span>
        </div>`).join('')}
        <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:12px">
          <a class="btn btn--primary btn--sm" href="#/progressi">${icon('chart', 14)} Analizza gli errori</a>
          <a class="btn btn--ghost btn--sm" href="#/quiz/avvia/errori">Ripassa</a>
        </div>` : `<p class="small muted" style="margin-bottom:12px">Nessun errore ricorrente: continua con quiz e scenari per far emergere le regole meno stabili.</p><a class="btn btn--ghost btn--sm" href="#/allenati">${icon('target', 14)} Allenati</a>`}
    </div>`;

  const examCard = `
    <div class="card">
      <div class="card__head">
        <div>
          <div class="card__title">Simulazione d’esame</div>
          <div class="card__sub">30 domande · 20 minuti · massimo 3 errori</div>
        </div>
        ${icon('award', 20)}
      </div>
      ${lastExam ? `
        <div class="row" style="gap:10px;margin-bottom:10px;flex-wrap:wrap">
          <span class="badge ${lastExam.passed ? 'badge--success' : 'badge--danger'}">${lastExam.passed ? 'Ultima prova superata' : 'Ultima prova non superata'}</span>
          <span class="badge">${lastExam.correct}/${lastExam.total} corrette</span>
          <span class="badge">${lastExam.wrong} errori</span>
        </div>
        <p class="small muted" style="margin-bottom:12px">${formatDate(lastExam.at)} · tempo ${formatElapsed(lastExam.durationMs)}</p>
      ` : `<p class="small muted" style="margin-bottom:12px">Non hai ancora svolto una simulazione completa. Il simulatore riproduce il formato della prova di teoria.</p>`}
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <a class="btn btn--primary" href="#/esame">${icon('play', 16)} ${lastExam ? 'Nuova simulazione' : 'Inizia la simulazione'}</a>
        ${exams.total ? `<a class="btn btn--ghost" href="#/progressi">Storico (${exams.total})</a>` : ''}
      </div>
      ${best ? `<p class="tiny muted" style="margin-top:10px">Miglior risultato: ${best.correct}/${best.total}${best.passed ? ' · esame superato' : ''}</p>` : ''}
    </div>`;

  const node = el(`
    <div class="stack stack--lg">
      <section class="hero">
        <div>
          <div class="hero__greeting">${greeting()}, ${escapeHtml(name)}</div>
          <h1>Oggi ci avviciniamo<br>alla tua patente.</h1>
          <p>${escapeHtml(motivational())}</p>
          <div class="row" style="gap:10px;flex-wrap:wrap">
            ${rec ? `<a class="btn btn--primary" href="#/lezione/${rec.lesson.id}">${icon('play', 17)} Continua: ${escapeHtml(rec.lesson.title.length > 32 ? rec.lesson.title.slice(0, 30) + '…' : rec.lesson.title)}</a>` : ''}
            <a class="btn btn--ghost" href="#/allenati">${icon('target', 17)} Allenati</a>
            <a class="btn btn--ghost" href="#/scenari">${icon('road', 17)} Scenari</a>
            ${due ? `<span class="badge badge--warn">${icon('clock', 12)} ${due} da ripassare</span>` : ''}
          </div>
        </div>
        <div class="hero__ring">
          ${ring({ value: ready.score / 100, size: 132, stroke: 11, label: `${ready.score}%`, sub: 'preparazione' })}
          <p class="tiny muted" style="margin-top:8px;text-align:center">Affidabilità ${ready.reliability}% · ${ready.distinctQuestions} domande distinte${ready.examProvisional && ready.examSample ? ' · stima esame provvisoria' : ''}</p>
        </div>
      </section>

      ${stats}

      <div class="grid grid--2 dashboard-row">
        ${planCard}
        ${goalCard}
      </div>

      <div class="grid grid--2 dashboard-row">
        ${topicsCard}
        ${srsCard}
      </div>

      <div class="grid grid--2 dashboard-row">
        ${scenarioCard}
        ${mistakesCard}
      </div>

      ${continueCard ? `<div class="grid grid--2 dashboard-row">
        ${continueCard}
        ${examCard}
      </div>` : examCard}

      <div class="card card--flat" style="background:var(--surface-2)">
        <div class="row" style="gap:12px;align-items:flex-start;flex-wrap:wrap">
          <div class="stat__icon" style="background:var(--surface)">${icon('shield', 18)}</div>
          <div style="flex:1;min-width:220px">
            <div class="card__title" style="font-size:.9rem">Trasparenza sulle domande</div>
            <p class="tiny muted" style="margin:4px 0 0">
              ${info.original} domande didattiche originali · ${info.official} domande del listato ufficiale · ${info.imported} importate da altre fonti.
              Le domande originali sono esercizi non ufficiali: servono per capire, non sostituiscono il listato del Ministero.
            </p>
          </div>
          <a class="btn btn--sm btn--outline" href="#/impostazioni">Gestisci banca dati</a>
        </div>
      </div>
    </div>`);

  return {
    node,
    title: 'Dashboard',
    subtitle: `${level.name} · ${done}/${data.lessons.length} moduli · ${due} da ripassare`,
    cleanup: null
  };
}
