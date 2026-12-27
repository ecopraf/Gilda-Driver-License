import { icon } from './icons.js';
import { clamp, escapeHtml } from './core/format.js';
import { CONFIDENCE, CONFIDENCE_ORDER } from './core/srs.js';

export { escapeHtml };

export function el(html) {
  const template = document.createElement('template');
  template.innerHTML = String(html).trim();
  return template.content.firstElementChild;
}

export function frag(html) {
  const template = document.createElement('template');
  template.innerHTML = String(html);
  return template.content;
}

export function qs(selector, root = document) {
  return root.querySelector(selector);
}

export function qsa(selector, root = document) {
  return [...root.querySelectorAll(selector)];
}

export function debounce(fn, wait = 200) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}

export function toast(message, { type = 'default', duration = 3200 } = {}) {
  const root = document.getElementById('toast-root');
  if (!root) return () => {};
  const node = el(`<div class="toast ${type !== 'default' ? `toast--${type}` : ''}" role="status">${icon(type === 'success' ? 'check' : type === 'danger' ? 'alert' : type === 'warn' ? 'info' : 'sparkles', 18)}<span>${escapeHtml(message)}</span></div>`);
  root.appendChild(node);
  const remove = () => {
    node.classList.add('is-out');
    setTimeout(() => node.remove(), 220);
  };
  const timer = setTimeout(remove, duration);
  node.addEventListener('click', () => {
    clearTimeout(timer);
    remove();
  });
  return remove;
}

let activeModal = null;

export function openModal({ title = '', body = '', footer = '', wide = false, dismissible = true, onClose = null, labelledBy = 'modal-title' } = {}) {
  closeModal();
  const root = document.getElementById('modal-root');
  const backdrop = el(`
    <div class="modal-backdrop" role="presentation">
      <div class="modal ${wide ? 'modal--wide' : ''}" role="dialog" aria-modal="true" aria-labelledby="${labelledBy}">
        ${title ? `<div class="modal__head"><h2 id="${labelledBy}">${title}</h2><div class="spacer"></div>${dismissible ? `<button class="icon-btn" data-close aria-label="Chiudi">${icon('x', 18)}</button>` : ''}</div>` : ''}
        <div class="modal__body">${typeof body === 'string' ? body : ''}</div>
        ${footer ? `<div class="modal__foot">${typeof footer === 'string' ? footer : ''}</div>` : ''}
      </div>
    </div>
  `);
  if (typeof body !== 'string') backdrop.querySelector('.modal__body').appendChild(body);
  if (typeof footer !== 'string' && footer) backdrop.querySelector('.modal__foot')?.appendChild(footer);

  const previouslyFocused = document.activeElement;
  root.appendChild(backdrop);

  const close = () => {
    if (!backdrop.isConnected) return;
    backdrop.remove();
    document.removeEventListener('keydown', onKey);
    activeModal = null;
    if (previouslyFocused && previouslyFocused.focus) previouslyFocused.focus();
    if (onClose) onClose();
  };

  const onKey = (event) => {
    if (event.key === 'Escape' && dismissible) {
      event.preventDefault();
      close();
    }
    if (event.key === 'Tab') {
      const focusables = qsa('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])', backdrop)
        .filter((node) => !node.disabled && node.offsetParent !== null);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  };

  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop && dismissible) close();
  });
  backdrop.querySelectorAll('[data-close]').forEach((button) => button.addEventListener('click', close));
  document.addEventListener('keydown', onKey);

  const focusTarget = backdrop.querySelector('input, textarea, select, .btn--primary, button');
  setTimeout(() => focusTarget?.focus(), 30);

  activeModal = { close, root: backdrop };
  return activeModal;
}

export function closeModal() {
  if (activeModal) activeModal.close();
}

// Contratto: title e message sono TESTO SEMPLICE, mai HTML. Il corpo viene
// costruito come nodo DOM e riempito con textContent, così nessun valore
// dinamico (es. nomi di file) può diventare markup o codice eseguibile.
// Per HTML intenzionale usare openModal direttamente, che ha contratto esplicito.
export function confirmDialog({
  title = 'Confermi?',
  message = '',
  confirmLabel = 'Conferma',
  cancelLabel = 'Annulla',
  danger = false
} = {}) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      modal.close();
      resolve(value);
    };
    const body = document.createElement('p');
    body.className = 'muted';
    body.style.margin = '0';
    body.textContent = String(message ?? '');
    const modal = openModal({
      title: escapeHtml(String(title ?? '')),
      body,
      footer: `<button class="btn btn--ghost" data-cancel>${escapeHtml(cancelLabel)}</button><button class="btn ${danger ? 'btn--danger-solid' : 'btn--primary'}" data-ok>${escapeHtml(confirmLabel)}</button>`,
      onClose: () => finish(false)
    });
    modal.root.querySelector('[data-cancel]').addEventListener('click', () => finish(false));
    modal.root.querySelector('[data-ok]').addEventListener('click', () => finish(true));
  });
}

export function ring({ value = 0, size = 112, stroke = 10, label = '', sub = '', light = false } = {}) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamp(value, 0, 1));
  return `
    <div class="ring ${light ? 'ring--light' : ''}" style="width:${size}px;height:${size}px">
      <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">
        <circle class="ring__track" cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="none" stroke-width="${stroke}"/>
        <circle class="ring__value" cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="none" stroke-width="${stroke}"
          stroke-dasharray="${circumference.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}"/>
      </svg>
      <div class="ring__label"><b>${escapeHtml(label)}</b><span>${escapeHtml(sub)}</span></div>
    </div>`;
}

export function progressBar(value, { size = '', tone = '', label = 'Avanzamento' } = {}) {
  const percent = Math.round(clamp(value, 0, 1) * 100);
  return `<div class="progress ${size ? `progress--${size}` : ''}" role="progressbar" aria-label="${escapeHtml(label)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}"><div class="progress__bar ${tone ? `progress__bar--${tone}` : ''}" style="--value:${percent}"></div></div>`;
}

export function masteryBadge(mastery) {
  const tone = { muted: '', warn: 'badge--warn', danger: 'badge--danger', primary: 'badge--primary', success: 'badge--success' }[mastery.tone] ?? '';
  return `<span class="badge ${tone}">${escapeHtml(mastery.label)}</span>`;
}

export function sourceBadge(question) {
  const source = String(question?.source || 'original');
  if (source === 'official' || source === 'ministeriale' || source === 'ufficiale') {
    return `<span class="badge badge--official" title="Domanda proveniente dal listato ministeriale ufficiale">${icon('shield', 12)} Ministeriale</span>`;
  }
  if (source === 'imported') {
    return `<span class="badge" title="Domanda importata da una fonte esterna">${icon('upload', 12)} Importata</span>`;
  }
  return `<span class="badge" title="Domanda didattica originale, non ufficiale">${icon('book-open', 12)} Didattica originale</span>`;
}

export function difficultyLabel(difficulty) {
  return { easy: 'Base', medium: 'Media', hard: 'Avanzata' }[difficulty] || 'Media';
}


export function reviewLessonLink(question) {
  if (!question?.lessonId) return '';
  return `<a class="btn btn--ghost btn--sm" href="#/lezione/${encodeURIComponent(question.lessonId)}">${icon('book', 14)} Ripassa il modulo</a>`;
}

export function confidencePicker(srs, { correct = true } = {}) {
  if (!srs) return '';
  const selected = CONFIDENCE[srs.confidence];
  if (selected) {
    return `<div class="confidence confidence--done">${icon('check', 14)} Sicurezza registrata: <strong>${selected.label}</strong></div>`;
  }
  const heading = correct ? 'Quanto ti sentivi sicura?' : 'Quanto eri sicura prima di rispondere?';
  const note = correct
    ? 'La scelta calibra la prossima revisione. Non cambia la correttezza della risposta.'
    : 'La risposta resta da rivedere tra 10 minuti. La sicurezza serve a capire meglio la tua lacuna.';
  return `<div class="confidence">
    <div class="confidence__head">${icon('sparkles', 14)} ${heading}</div>
    <div class="confidence__options">
      ${CONFIDENCE_ORDER.map((id) => {
        const item = CONFIDENCE[id];
        return `<button class="confidence__btn" type="button" data-confidence="${id}"><b>${item.short}</b><span>${item.hint}</span></button>`;
      }).join('')}
    </div>
    <p class="confidence__note">${note}</p>
  </div>`;
}

export function answerExplanation(question) {
  const source = String(question?.source || 'original');
  const editorial = String(question?.editorialExplanation || '').trim();
  if (editorial) {
    const refs = (Array.isArray(question?.normRefs) ? question.normRefs : [])
      .map((ref) => String(ref || '').trim())
      .filter(Boolean);
    const verified = question?.explanationStatus === 'verified';
    const guided = question?.explanationMethod === 'module-link';
    const tone = guided ? 'guided' : verified ? 'editorial' : 'synthetic';
    const title = guided ? 'Ripasso guidato' : verified ? 'Spiegazione didattica' : 'Spiegazione sintetica';
    const badge = guided ? 'non ministeriale · apri il modulo' : verified ? 'non ministeriale' : 'non ministeriale · da verificare';
    const meta = guided
      ? 'La risposta VERO/FALSO è quella ufficiale del listato. La spiegazione specifica di questo quesito è in preparazione.'
      : verified
        ? 'La risposta VERO/FALSO è quella ufficiale del listato ministeriale.'
        : 'Confronto automatico con affermazioni corrette dello stesso listato. La risposta VERO/FALSO è quella ufficiale.';
    return `<div class="answer-note answer-note--${tone}">
      <div class="answer-note__title">${icon('book-open', 14)} ${title} <span class="badge badge--soft">${badge}</span></div>
      <p>${escapeHtml(editorial)}</p>
      ${refs.length ? `<p class="answer-note__refs"><strong>Riferimenti:</strong> ${refs.map(escapeHtml).join(' · ')}</p>` : ''}
      <p class="answer-note__meta">${meta}</p>
    </div>`;
  }
  if (source === 'official' || source === 'ministeriale' || source === 'ufficiale') {
    return `<div class="answer-note">
      <div class="answer-note__title">${icon('shield', 14)} Risposta ufficiale</div>
      <p>La risposta corretta è quella del listato ministeriale. Il listato non contiene una spiegazione didattica: per capire il perché, ripassa il modulo collegato.</p>
    </div>`;
  }
  const explanation = String(question?.explanation || '').trim();
  return explanation ? `<p>${escapeHtml(explanation)}</p>` : '';
}

export function emptyState({ iconName = 'sparkles', title = '', text = '', action = '' } = {}) {
  return `
    <div class="empty">
      ${icon(iconName, 34)}
      <h3>${escapeHtml(title)}</h3>
      <p class="small" style="margin:0;max-width:46ch">${escapeHtml(text)}</p>
      ${action}
    </div>`;
}

export function statTile({ iconName = 'chart', value = '', label = '', hint = '', tone = '' }) {
  return `
    <div class="card card--pad-sm">
      <div class="stat">
        <div class="stat__icon ${tone ? `stat__icon--${tone}` : ''}">${icon(iconName, 20)}</div>
        <div>
          <div class="stat__value">${value}</div>
          <div class="stat__label">${escapeHtml(label)}</div>
          ${hint ? `<div class="stat__hint">${escapeHtml(hint)}</div>` : ''}
        </div>
      </div>
    </div>`;
}

export function topicRow({ label, accuracy, seen, mastery, href = '', meta = '' }) {
  const percent = accuracy == null ? 0 : Math.round(accuracy * 100);
  const tone = accuracy == null ? '' : accuracy < 0.65 ? 'danger' : accuracy < 0.85 ? 'warn' : 'success';
  return `
    <div class="topic-row">
      <div>
        <div class="topic-row__name">${escapeHtml(label)}</div>
        <div class="topic-row__meta">${escapeHtml(meta || `${seen} domande svolte`)}</div>
      </div>
      ${progressBar(percent / 100, { tone, label: `Precisione: ${label}` })}
      <div class="topic-row__pct">${accuracy == null ? '—' : `${percent}%`}</div>
      <div>${href ? `<a class="btn btn--sm btn--soft" href="${href}">${mastery?.id === 'new' ? 'Inizia' : 'Allena'}</a>` : masteryBadge(mastery)}</div>
    </div>`;
}

export function setDocumentTitle(title) {
  document.title = title ? `${title} · Gilda Drive License` : 'Gilda Drive License — Impara, allenati e conquista la tua patente';
}

export function focusView() {
  const view = document.getElementById('view');
  if (view) {
    view.focus({ preventScroll: true });
  }
}


export function downloadFile(filename, text, type = 'application/json') {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
