import { data, topicLabel } from '../data.js';
import { buildCustomExam, customExamPool, customExamMaxErrors, CUSTOM_EXAM } from '../core/exam.js';
import { icon } from '../icons.js';
import { el, escapeHtml, toast, confirmDialog } from '../ui.js';
import { readActive, startCustomExam } from './exam-session.js';

export async function render() {
  const active = readActive();
  const topics = data.topics;

  const node = el(`
    <div class="stack stack--lg">
      <section class="hero">
        <div>
          <div class="hero__greeting">Simulazione personalizzata</div>
          <h1>Allenati sulle regole che vuoi rinforzare.</h1>
          <p>Scegli un argomento, il numero di domande e la durata. La soglia è proporzionale: 1 errore su 10 domande, 2 su 20, 3 su 30. Questa prova non sostituisce la simulazione ministeriale da 30 domande e 20 minuti.</p>
          <div class="row" style="gap:10px;flex-wrap:wrap">
            <a class="btn btn--ghost" href="#/esame">${icon('award', 16)} Torna all’esame completo</a>
            ${active ? `<a class="btn btn--soft" href="#/esame/run">${icon('play', 16)} Riprendi la prova in corso</a>` : ''}
          </div>
        </div>
        <div class="hero__ring">
          ${icon('settings', 54)}
          <p class="tiny muted" style="margin-top:8px;text-align:center">La tua prova,<br>le tue regole</p>
        </div>
      </section>

      <div class="grid grid--2" style="align-items:start">
        <section class="card">
          <div class="card__head">
            <div>
              <div class="card__title">Costruisci la simulazione</div>
              <div class="card__sub">Le domande vengono estratte senza ripetizioni</div>
            </div>
            ${icon('target', 20)}
          </div>

          <label class="field">
            <span class="field__label">Argomento</span>
            <select class="input" id="custom-topic">
              <option value="">Tutti gli argomenti</option>
              ${topics.map((topic) => `<option value="${escapeHtml(topic.id)}">${escapeHtml(topic.label)}</option>`).join('')}
            </select>
          </label>

          <div class="field">
            <span class="field__label">Numero di domande</span>
            <div class="row" style="gap:8px;flex-wrap:wrap" id="custom-counts">
              ${CUSTOM_EXAM.counts.map((count) => `<button class="chip ${count === 10 ? 'is-active' : ''}" type="button" data-count="${count}" aria-pressed="${count === 10}">${count} domande</button>`).join('')}
            </div>
          </div>

          <div class="field">
            <span class="field__label">Tempo</span>
            <div class="row" style="gap:8px;flex-wrap:wrap" id="custom-minutes">
              ${CUSTOM_EXAM.minutes.map((minutes) => `<button class="chip ${minutes === 10 ? 'is-active' : ''}" type="button" data-minutes="${minutes}" aria-pressed="${minutes === 10}">${minutes} min</button>`).join('')}
            </div>
          </div>

          <label class="row" style="gap:10px;align-items:flex-start;margin:14px 0">
            <input type="checkbox" id="custom-original" style="margin-top:4px">
            <span class="small">Aggiungi anche le domande didattiche originali. Se non selezioni, uso solo il listato ufficiale.</span>
          </label>

          <div class="notice" id="custom-availability" role="status"></div>

          <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:14px">
            <button class="btn btn--primary" id="custom-start" type="button">${icon('play', 16)} Inizia la simulazione</button>
            <a class="btn btn--ghost" href="#/allenati">${icon('target', 16)} Allenamento libero</a>
          </div>
        </section>

        <section class="card">
          <div class="card__head">
            <div>
              <div class="card__title">Come funziona</div>
              <div class="card__sub">Una prova su misura, con le regole dell’esame</div>
            </div>
            ${icon('info', 20)}
          </div>
          <ul class="small" style="padding-left:1.1em;color:var(--text-soft)">
            <li>Le domande sono estratte casualmente e senza ripetizioni.</li>
            <li>Puoi navigare avanti e indietro e cambiare risposta prima della consegna.</li>
            <li>Le domande senza risposta contano come errori.</li>
            <li>Il limite di errori dipende dal numero di domande: <strong>1 su 10</strong>, <strong>2 su 20</strong>, <strong>3 su 30</strong>.</li>
            <li>Allo scadere del tempo la prova viene consegnata automaticamente.</li>
            <li>Non ricevi feedback durante la prova: il riepilogo arriva alla fine.</li>
          </ul>
          <div class="notice" style="margin-top:12px">${icon('shield', 16)}<span>La simulazione personalizzata è un allenamento didattico. L’esame ufficiale resta quello da 30 domande, 20 minuti e massimo 3 errori.</span></div>
          ${active ? `<div class="notice" style="margin-top:12px;background:var(--warn-soft)">${icon('clock', 16)}<span>C’è una prova in corso. Se ne avvii una nuova, quella precedente verrà sostituita.</span></div>` : ''}
        </section>
      </div>
    </div>`);

  const topicSelect = node.querySelector('#custom-topic');
  const originalCheck = node.querySelector('#custom-original');
  const availability = node.querySelector('#custom-availability');
  const startButton = node.querySelector('#custom-start');
  let count = 10;
  let minutes = 10;

  function currentPool() {
    return originalCheck.checked ? data.questions : data.examQuestions;
  }

  function selectedTopics() {
    return topicSelect.value ? [topicSelect.value] : [];
  }

  function refreshAvailability() {
    const available = customExamPool(currentPool(), { topics: selectedTopics() }).length;
    const requested = Math.min(count, available);
    const label = topicSelect.value ? topicLabel(topicSelect.value) : 'tutti gli argomenti';
    const maxErrors = customExamMaxErrors(requested);
    availability.innerHTML = `${icon('info', 16)}<span>${available} domande disponibili per ${escapeHtml(label)}. La prova userà ${requested} ${requested === 1 ? 'domanda' : 'domande'} · massimo ${maxErrors} ${maxErrors === 1 ? 'errore' : 'errori'}.</span>`;
  }

  function selectChip(group, value) {
    for (const chip of group.querySelectorAll('[data-count], [data-minutes]')) {
      const selected = Number(chip.dataset.count || chip.dataset.minutes) === value;
      chip.classList.toggle('is-active', selected);
      chip.setAttribute('aria-pressed', String(selected));
    }
  }

  node.querySelector('#custom-counts').addEventListener('click', (event) => {
    const chip = event.target.closest('[data-count]');
    if (!chip) return;
    count = Number(chip.dataset.count);
    selectChip(node.querySelector('#custom-counts'), count);
    refreshAvailability();
  });

  node.querySelector('#custom-minutes').addEventListener('click', (event) => {
    const chip = event.target.closest('[data-minutes]');
    if (!chip) return;
    minutes = Number(chip.dataset.minutes);
    selectChip(node.querySelector('#custom-minutes'), minutes);
  });

  topicSelect.addEventListener('change', refreshAvailability);
  originalCheck.addEventListener('change', refreshAvailability);

  startButton.addEventListener('click', async () => {
    const questions = buildCustomExam(currentPool(), { topics: selectedTopics(), count });
    if (!questions.length) {
      toast('Non ci sono domande disponibili per questa selezione.', { type: 'danger' });
      return;
    }
    if (readActive()) {
      const ok = await confirmDialog({
        title: 'Sostituire la prova in corso?',
        message: 'C’è già una simulazione aperta. Se inizi questa, la precedente verrà persa.',
        confirmLabel: 'Inizia la nuova prova',
        cancelLabel: 'Torna indietro',
        danger: true
      });
      if (!ok) return;
    }
    const topicName = topicSelect.value ? topicLabel(topicSelect.value) : 'tutti gli argomenti';
    startCustomExam({
      questions,
      durationMs: minutes * 60 * 1000,
      maxErrors: customExamMaxErrors(questions.length),
      title: topicSelect.value ? `Simulazione · ${topicName}` : 'Simulazione personalizzata',
      topics: selectedTopics()
    });
    if (questions.length < count) toast(`Disponibili ${questions.length} domande: la prova è stata adattata.`, { type: 'warn', duration: 4200 });
    window.location.hash = '#/esame/run';
  });

  refreshAvailability();

  return {
    node,
    title: 'Simulazione personalizzata',
    subtitle: 'Scegli argomento, domande e tempo'
  };
}
