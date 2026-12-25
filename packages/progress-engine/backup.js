import { EVENT_SCHEMA_VERSION, fromEventEnvelope, toEventEnvelope, validateEventEnvelope } from '../learning-events/envelope.js';

export const BACKUP_FORMAT = 'gilda-drive-license-backup';
export const BACKUP_VERSION = 2;
export const BACKUP_KIND_PROGRESS = 'progress';
export const BACKUP_KIND_EVENTS = 'events';
export const BACKUP_PRODUCT_INDIVIDUAL = 'individual';
export const BACKUP_PRODUCT_AUTOSCUOLE = 'autoscuole';
export const LEGACY_APP_ID = 'gilda-drive-license';
export const EVENT_ARCHIVE_APP = 'gilda-drive-license-events';

const KNOWN_TOP_LEVEL = new Set([
  'app',
  'backupFormat',
  'backupVersion',
  'kind',
  'product',
  'version',
  'stateVersion',
  'eventSchemaVersion',
  'appVersion',
  'contentVersion',
  'exportedAt',
  'eventsIncluded',
  'eventCount',
  'state',
  'events',
  'meta'
]);

const PROGRESS_KEYS = ['lessons', 'questionStats', 'sessions', 'activity', 'profile', 'settings'];

function isObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function iso(value = Date.now()) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toISOString() : new Date().toISOString();
}

function progressState(value) {
  return isObject(value) && PROGRESS_KEYS.some((key) => key in value);
}

function normalizeEvents(events = []) {
  const normalized = [];
  const warnings = [];
  for (const [index, event] of (Array.isArray(events) ? events : []).entries()) {
    try {
      if (event?.eventId) {
        const validation = validateEventEnvelope(event);
        if (!validation.ok) {
          warnings.push(`Evento ${index + 1}: ${validation.errors.join(' ')}`);
          continue;
        }
        normalized.push({ envelope: event, legacy: fromEventEnvelope(event) });
      } else {
        const envelope = toEventEnvelope(event);
        normalized.push({ envelope, legacy: fromEventEnvelope(envelope) });
      }
    } catch (error) {
      warnings.push(`Evento ${index + 1}: ${error.message}`);
    }
  }
  return {
    events: normalized.map((item) => item.legacy),
    envelopes: normalized.map((item) => item.envelope),
    warnings
  };
}

export function createBackup({
  state,
  events = [],
  includeEvents = false,
  product = BACKUP_PRODUCT_INDIVIDUAL,
  appVersion = 'unknown',
  contentVersion = 'unknown',
  exportedAt = Date.now(),
  meta = {}
} = {}) {
  if (!isObject(state)) throw new TypeError('Backup senza stato valido.');
  const normalized = includeEvents ? normalizeEvents(events) : { envelopes: [], warnings: [] };
  return {
    app: LEGACY_APP_ID,
    backupFormat: BACKUP_FORMAT,
    backupVersion: BACKUP_VERSION,
    kind: BACKUP_KIND_PROGRESS,
    product,
    version: Number.isInteger(state.version) ? state.version : 1,
    stateVersion: Number.isInteger(state.version) ? state.version : 1,
    eventSchemaVersion: EVENT_SCHEMA_VERSION,
    appVersion,
    contentVersion,
    exportedAt: iso(exportedAt),
    eventsIncluded: Boolean(includeEvents),
    eventCount: normalized.envelopes.length,
    state,
    events: normalized.envelopes,
    meta: isObject(meta) ? { ...meta } : {}
  };
}

export function createEventArchive({
  events = [],
  product = BACKUP_PRODUCT_INDIVIDUAL,
  appVersion = 'unknown',
  contentVersion = 'unknown',
  exportedAt = Date.now(),
  meta = {}
} = {}) {
  const normalized = normalizeEvents(events);
  return {
    app: EVENT_ARCHIVE_APP,
    backupFormat: BACKUP_FORMAT,
    backupVersion: BACKUP_VERSION,
    kind: BACKUP_KIND_EVENTS,
    product,
    version: 1,
    stateVersion: null,
    eventSchemaVersion: EVENT_SCHEMA_VERSION,
    appVersion,
    contentVersion,
    exportedAt: iso(exportedAt),
    eventsIncluded: true,
    eventCount: normalized.envelopes.length,
    state: null,
    events: normalized.envelopes,
    meta: isObject(meta) ? { ...meta } : {},
    warnings: normalized.warnings
  };
}

export function parseBackup(input) {
  let parsed;
  try {
    parsed = typeof input === 'string' ? JSON.parse(input) : input;
  } catch {
    return { ok: false, error: 'Il file non contiene un JSON valido.' };
  }
  if (!isObject(parsed)) {
    return { ok: false, error: 'Il file non contiene un backup riconoscibile.' };
  }
  if (parsed.kind === BACKUP_KIND_EVENTS || parsed.app === EVENT_ARCHIVE_APP) {
    return { ok: false, error: 'Questo file è un archivio eventi, non un backup dei progressi.', kind: BACKUP_KIND_EVENTS };
  }
  if (parsed.app && parsed.app !== LEGACY_APP_ID) {
    return { ok: false, error: `Backup di un'altra applicazione (${parsed.app}).` };
  }

  const candidate = isObject(parsed.state) ? parsed.state : parsed;
  if (!progressState(candidate)) {
    return { ok: false, error: 'Il file non contiene progressi riconoscibili.' };
  }

  const normalized = normalizeEvents(parsed.events);
  const unknownKeys = Object.keys(parsed).filter((key) => !KNOWN_TOP_LEVEL.has(key));
  const warnings = [...normalized.warnings];
  if (unknownKeys.length) warnings.push(`Campi non riconosciuti preservati nel file: ${unknownKeys.join(', ')}.`);

  return {
    ok: true,
    kind: BACKUP_KIND_PROGRESS,
    backup: parsed,
    state: candidate,
    events: normalized.events,
    eventEnvelopes: normalized.envelopes,
    legacy: !parsed.backupFormat,
    backupVersion: Number.isInteger(parsed.backupVersion) ? parsed.backupVersion : 1,
    unknownKeys,
    warnings
  };
}

export function parseEventArchive(input) {
  let parsed;
  try {
    parsed = typeof input === 'string' ? JSON.parse(input) : input;
  } catch {
    return { ok: false, error: 'Il file non contiene un JSON valido.' };
  }
  if (!isObject(parsed) || (parsed.kind !== BACKUP_KIND_EVENTS && parsed.app !== EVENT_ARCHIVE_APP)) {
    return { ok: false, error: 'Il file non è un archivio eventi riconosciuto.' };
  }
  const normalized = normalizeEvents(parsed.events);
  return {
    ok: true,
    kind: BACKUP_KIND_EVENTS,
    backup: parsed,
    events: normalized.events,
    eventEnvelopes: normalized.envelopes,
    warnings: normalized.warnings
  };
}
