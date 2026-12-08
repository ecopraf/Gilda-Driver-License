import { store, updateSettings, updateProfile } from '../store.js';
import { icon } from '../icons.js';
import { el, escapeHtml, toast } from '../ui.js';

export function profileSection() {
  const state = store.state;
  const node = el(`
    <div class="card">
      <div class="card__head">
        <div><div class="card__title">Profilo</div><div class="card__sub">Come vuoi essere chiamata nell’app</div></div>
        ${icon('user', 20)}
      </div>
      <form id="profile-form" style="display:grid;gap:12px">
        <div class="field">
          <label for="set-name">Nome</label>
          <input class="input" id="set-name" maxlength="40" value="${escapeHtml(state.profile.name || '')}" placeholder="Il tuo nome">
        </div>
        <div><button class="btn btn--primary btn--sm" type="submit">Salva nome</button></div>
      </form>
      <div class="divider"></div>
      <div class="field">
        <label for="set-goal">Obiettivo giornaliero</label>
        <select class="select" id="set-goal">
          ${[5, 10, 20, 30, 50].map((value) => `<option value="${value}" ${state.settings.dailyGoal === value ? 'selected' : ''}>${value} domande al giorno</option>`).join('')}
        </select>
        <span class="hint">Serve a darti un ritmo sostenibile, non a metterti fretta.</span>
      </div>
      <div class="divider"></div>
      <label class="switch" for="set-motivational">
        <input type="checkbox" id="set-motivational" ${state.settings.motivational ? 'checked' : ''}>
        <span class="switch__track"></span>
        <span class="small">Messaggi motivazionali nella dashboard</span>
      </label>
    </div>`);

  node.querySelector('#profile-form').addEventListener('submit', (event) => {
    event.preventDefault();
    updateProfile({ name: node.querySelector('#set-name').value.trim().slice(0, 40) });
    toast('Nome aggiornato.', { type: 'success' });
  });
  node.querySelector('#set-goal').addEventListener('change', (event) => {
    updateSettings({ dailyGoal: Number(event.target.value) || 10 });
    toast('Obiettivo giornaliero aggiornato.', { type: 'success' });
  });
  node.querySelector('#set-motivational').addEventListener('change', (event) => {
    updateSettings({ motivational: event.target.checked });
  });
  return node;
}

export function appearanceSection() {
  const state = store.state;
  const node = el(`
    <div class="card">
      <div class="card__head">
        <div><div class="card__title">Aspetto</div><div class="card__sub">Tema chiaro, scuro o automatico</div></div>
        ${icon('sun', 20)}
      </div>
      <div class="row" style="gap:8px;flex-wrap:wrap" id="theme-choices">
        ${[['auto', 'Automatico'], ['light', 'Chiaro'], ['dark', 'Scuro']].map(([value, label]) => `
          <button class="chip ${state.settings.theme === value ? 'is-active' : ''}" type="button" data-theme-value="${value}">${label}</button>`).join('')}
      </div>
      <p class="tiny muted" style="margin-top:12px">Il tema automatico segue l’impostazione del dispositivo. La scelta resta salvata anche offline.</p>
      <div class="divider"></div>
      <div class="row" style="gap:10px;flex-wrap:wrap">
        <span class="badge">${icon('flame', 12)} ${state.streak.current} ${Number(state.streak.current) === 1 ? 'giorno' : 'giorni'} di fila</span>
        <span class="badge">Record ${state.streak.best}</span>
        <span class="badge">${state.sessions.length} sessioni</span>
      </div>
    </div>`);

  node.querySelector('#theme-choices').addEventListener('click', (event) => {
    const button = event.target.closest('[data-theme-value]');
    if (!button) return;
    updateSettings({ theme: button.dataset.themeValue });
    node.querySelectorAll('[data-theme-value]').forEach((chip) => chip.classList.toggle('is-active', chip === button));
  });
  return node;
}
