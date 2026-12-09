import { icon } from '../icons.js';
import { el, escapeHtml } from '../ui.js';
import { data } from '../data.js';
import { profileSection, appearanceSection } from './settings-profile.js';
import { backupSection } from './settings-backup.js';
import { bankSection } from './settings-bank.js';
import { appSection, infoSection } from './settings-app.js';

export async function render() {
  const node = el(`
    <div class="stack stack--lg">
      <section class="card">
        <div class="row row--between" style="gap:10px;flex-wrap:wrap">
          <span class="eyebrow">${icon('settings', 14)} Impostazioni</span>
          <span class="version-chip" title="Versione dell’app in esecuzione">v${escapeHtml(data.config?.version || '—')}</span>
        </div>
        <h1 style="margin:6px 0 8px">Il tuo spazio di studio.</h1>
        <p class="lead" style="margin:0">Profilo, obiettivi, backup dei progressi e gestione della banca dati. Nessun account: tutto resta sul tuo dispositivo.</p>
      </section>
      <div class="grid grid--2" id="settings-profile" style="align-items:start"></div>
      <div id="settings-backup"></div>
      <div id="settings-bank"></div>
      <div class="grid grid--2" id="settings-app" style="align-items:start"></div>
    </div>`);

  node.querySelector('#settings-profile').append(profileSection(), appearanceSection());
  node.querySelector('#settings-backup').append(backupSection());
  node.querySelector('#settings-bank').append(bankSection());
  node.querySelector('#settings-app').append(appSection(), infoSection());

  return {
    node,
    title: 'Impostazioni',
    subtitle: 'Profilo, backup e banca dati',
    cleanup: null
  };
}
