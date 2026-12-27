import { createIdentity } from './identity.js';
import { REPOSITORY_SCHEMA_VERSION } from '../core/app-meta.js';
import {
  REPOSITORY_CONTRACT_VERSION,
  REPOSITORY_ERROR_CODES,
  STATE_ALLOWED_KEYS,
  STATE_VERSION,
  createRepositoryError,
  isRepositoryError,
  isDateString,
  validateState
} from '../core/storage.js';

const APP_ID = 'gilda-drive-license';
const EVENTS_APP_ID = 'gilda-drive-license-events';
const DEVICE_KEY = 'gdl.device.v1';
const BACKUP_TOP_LEVEL_KEYS = Object.freeze([
  'app', 'version', 'exportedAt', 'state', 'events',
  'backupFormat', 'backupVersion', 'kind', 'product', 'stateVersion',
  'eventSchemaVersion', 'appVersion', 'contentVersion', 'eventsIncluded',
  'eventCount', 'meta'
]);

function collectUnknownKeys(parsed, state, errors = []) {
  const keys = [];
  const add = (key) => {
    if (typeof key === 'string' && key && !keys.includes(key)) keys.push(key);
  };
  for (const key of Object.keys(parsed)) {
    if (!BACKUP_TOP_LEVEL_KEYS.includes(key)) add(key);
  }
  if (state && typeof state === 'object' && !Array.isArray(state)) {
    for (const key of Object.keys(state)) {
      if (!STATE_ALLOWED_KEYS.includes(key)) add(key);
    }
  }
  for (const error of errors) {
    if (!String(error).includes('campo sconosciuto')) continue;
    const [field] = String(error).split(':');
    if (field.startsWith('state.')) {
      const rest = field.slice(6);
      add(rest.includes('.') || rest.includes('[') ? field : rest);
    }
  }
  return keys;
}

const clone = (value) => {
  if (typeof structuredClone === 'function') return structuredClone(value);
  return JSON.parse(JSON.stringify(value));
};

function eventKey(event) {
  return typeof event?.id === 'string' ? event.id : null;
}

function sameEvent(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

function cloneState(value) {
  if (typeof structuredClone === 'function') return structuredClone(value);
  return JSON.parse(JSON.stringify(value));
}

function parseJson(input) {
  if (typeof input !== 'string') return input;
  try {
    return JSON.parse(input);
  } catch (cause) {
    throw createRepositoryError(REPOSITORY_ERROR_CODES.IMPORT_ERROR, 'Il file non contiene un JSON valido.', { cause });
  }
}

function validationError(message, details) {
  return createRepositoryError(REPOSITORY_ERROR_CODES.VALIDATION_ERROR, message, { details });
}

function storageError(cause, { stateChanged = false, persisted = false, details } = {}) {
  return createRepositoryError(
    REPOSITORY_ERROR_CODES.STORAGE_UNAVAILABLE,
    'Salvataggio locale non disponibile.',
    { cause, stateChanged, persisted, details }
  );
}

function recoveryActiveError(operation) {
  return createRepositoryError(
    REPOSITORY_ERROR_CODES.RECOVERY_ACTIVE,
    'Recupero locale richiesto prima di modificare o cancellare i dati.',
    { details: { operation }, stateChanged: false, persisted: false }
  );
}

export function createLocalRepository({
  identity = createIdentity(),
  store,
  eventStore,
  now = () => Date.now()
} = {}) {
  if (!store) throw new Error('LocalRepository richiede uno store locale.');
  if (!eventStore) throw new Error('LocalRepository richiede un event store.');

  let lastError = null;
  let lastErrorSource = null;
  let lastPersistedAt = store.lastPersistedAt || null;
  let lastWriteError = null;
  let completedWrites = 0;
  let writeSeq = 0;
  const writeErrors = [];
  const successfulWriteSeqs = new Set();
  let pendingWrites = 0;
  let writeChain = Promise.resolve();

  function setError(error, source = 'unknown') {
    lastError = isRepositoryError(error) ? error : storageError(error);
    lastErrorSource = source;
    return lastError;
  }

  function recoveryActive() {
    return Boolean(store.recovery?.active);
  }

  function assertRecoveryClear(operation) {
    if (recoveryActive()) throw recoveryActiveError(operation);
  }

  function markStatePersisted() {
    if (store.lastPersistError) {
      setError(storageError(store.lastPersistError, { stateChanged: true, persisted: false }));
      return false;
    }
    lastPersistedAt = store.lastPersistedAt || lastPersistedAt;
    return true;
  }

  function enqueue(task) {
    pendingWrites += 1;
    const seq = (writeSeq += 1);
    const run = writeChain.then(task, task);
    writeChain = run.then(
      (result) => {
        completedWrites += 1;
        lastWriteError = null;
        if (result && result.ok === false) {
          const error = isRepositoryError(result.error) ? result.error : storageError(result.error);
          writeErrors.push({ seq, error });
          lastError = error;
          lastErrorSource = 'event';
          return;
        }
        successfulWriteSeqs.add(seq);
      },
      (error) => {
        lastWriteError = isRepositoryError(error) ? error : storageError(error);
        lastError = lastWriteError;
        lastErrorSource = 'event';
        writeErrors.push({ seq, error: lastWriteError });
      }
    );
    return run.finally(() => { pendingWrites = Math.max(0, pendingWrites - 1); });
  }

  async function load(options = {}) {
    if (store.recovery?.active) {
      const error = createRepositoryError(
        REPOSITORY_ERROR_CODES.INTEGRITY_ERROR,
        'Recupero locale richiesto prima di caricare i progressi.',
        { details: { recovery: store.recovery } }
      );
      setError(error, 'state');
      if (options.strict) throw error;
    }
    if (options.strict && store.lastPersistError) {
      throw storageError(store.lastPersistError);
    }
    return cloneState(store.state);
  }

  function mutationError(error) {
    if (isRepositoryError(error)) return error;
    if (error?.code === REPOSITORY_ERROR_CODES.INTEGRITY_ERROR) {
      return createRepositoryError(
        REPOSITORY_ERROR_CODES.INTEGRITY_ERROR,
        error.message || 'Recupero locale richiesto.',
        { cause: error }
      );
    }
    return createRepositoryError(
      REPOSITORY_ERROR_CODES.VALIDATION_ERROR,
      error?.message || 'Operazione rifiutata.',
      { cause: error }
    );
  }

  function clearStateError() {
    if (lastErrorSource === 'state') {
      lastError = null;
      lastErrorSource = null;
    }
  }

  function update(mutator, options) {
    try {
      const state = store.update(mutator, options);
      markStatePersisted();
      clearStateError();
      return cloneState(state);
    } catch (error) {
      setError(mutationError(error), 'state');
      throw error;
    }
  }

  function replace(next, options) {
    try {
      const state = store.replace(next, options);
      markStatePersisted();
      clearStateError();
      return cloneState(state);
    } catch (error) {
      setError(mutationError(error), 'state');
      throw error;
    }
  }

  function subscribe(listener) {
    return store.subscribe(listener);
  }

  function validateEvent(event) {
    if (!event || typeof event !== 'object' || Array.isArray(event)) {
      throw validationError('Evento non valido: atteso un oggetto.');
    }
    const id = eventKey(event);
    if (!id) throw validationError('Evento senza id.');
    if (typeof event.type !== 'string' || !event.type) {
      throw validationError('Evento senza type.');
    }
    return event;
  }

  function eventResult(event, result) {
    const backend = result.backend || eventStore.backend || 'memory';
    const durable = result.ok === true && backend !== 'memory';
    return {
      ok: result.ok === true,
      durable,
      status: result.ok === true ? (durable ? 'persisted' : 'memory') : 'memory',
      eventId: event.id,
      backend,
      error: result.ok === true ? undefined : result.error
    };
  }

  async function saveEvent(event, options = {}) {
    assertRecoveryClear('saveEvent');
    const normalized = validateEvent(event);
    return enqueue(async () => {
      const existing = await eventStore.get?.(normalized.id);
      if (existing) {
        if (sameEvent(existing, normalized)) {
          return {
            ok: true,
            durable: eventStore.backend !== 'memory',
            status: 'duplicate',
            duplicate: true,
            eventId: normalized.id,
            backend: eventStore.backend || 'memory'
          };
        }
        throw createRepositoryError(
          REPOSITORY_ERROR_CODES.CONFLICT,
          `Evento ${normalized.id} già presente con contenuto diverso.`,
          { details: { eventId: normalized.id } }
        );
      }

      let result;
      try {
        result = await eventStore.append(normalized);
      } catch (cause) {
        const error = storageError(cause, { details: { eventId: normalized.id } });
        setError(error);
        return {
          ok: false,
          durable: false,
          status: 'memory',
          eventId: normalized.id,
          backend: eventStore.backend || 'memory',
          error
        };
      }

      const mapped = eventResult(normalized, result);
      if (!mapped.ok) {
        const error = storageError(result.error || 'Evento non persistito.', {
          details: { eventId: normalized.id, backend: mapped.backend }
        });
        setError(error);
        mapped.error = error;
      }
      return mapped;
    });
  }

  const saveAttempt = (attempt, options) => saveEvent(attempt, options);
  const saveSession = (session, options) => saveEvent(session, options);
  const saveScenarioAttempt = (attempt, options) => saveEvent(attempt, options);
  const saveLessonProgress = (event, options) => saveEvent(event, options);
  const saveConfidence = (event, options) => saveEvent(event, options);

  async function listEvents(options = {}) {
    const events = await eventStore.all(options);
    return cloneState(events);
  }

  async function countEvents(options = {}) {
    return eventStore.count(options);
  }

  async function exportEvents() {
    return cloneState(await eventStore.exportAll());
  }

  async function importEvents(archive) {
    assertRecoveryClear('importEvents');
    const parsed = parseJson(archive);
    const events = Array.isArray(parsed) ? parsed : parsed?.events;
    if (!Array.isArray(events)) {
      throw createRepositoryError(REPOSITORY_ERROR_CODES.IMPORT_ERROR, 'Archivio eventi non riconosciuto.');
    }
    if (parsed && parsed.app && parsed.app !== EVENTS_APP_ID) {
      throw createRepositoryError(REPOSITORY_ERROR_CODES.IMPORT_ERROR, 'Archivio eventi di un’altra applicazione.');
    }
    for (const event of events) validateEvent(event);

    return enqueue(async () => {
      // 1) classificazione completa prima di qualunque scrittura
      const toImport = [];
      const batch = new Map();
      let duplicateEvents = 0;
      for (const event of events) {
        if (batch.has(event.id)) {
          if (sameEvent(batch.get(event.id), event)) { duplicateEvents += 1; continue; }
          throw createRepositoryError(REPOSITORY_ERROR_CODES.CONFLICT, `Evento ${event.id} duplicato con contenuto diverso nel batch.`);
        }
        batch.set(event.id, event);
        const existing = await eventStore.get?.(event.id);
        if (existing) {
          if (sameEvent(existing, event)) { duplicateEvents += 1; continue; }
          throw createRepositoryError(REPOSITORY_ERROR_CODES.CONFLICT, `Evento ${event.id} in conflitto.`);
        }
        toImport.push(event);
      }
      if (!toImport.length) return { ok: true, importedEvents: 0, duplicateEvents, warnings: [] };

      // 2) scrittura del batch in un'unica operazione: tutto o niente
      const result = await eventStore.appendMany(toImport);
      if (!result || result.ok !== true) {
        const conflict = result?.conflict === true;
        throw createRepositoryError(
          conflict ? REPOSITORY_ERROR_CODES.CONFLICT : REPOSITORY_ERROR_CODES.IMPORT_ERROR,
          conflict
            ? 'Evento già presente durante la scrittura: import annullato senza modifiche.'
            : (result?.error ? `Import eventi non riuscito: ${result.error}` : 'Import eventi non riuscito.'),
          { details: { batchSize: toImport.length, wrote: 0 } }
        );
      }
      return { ok: true, importedEvents: toImport.length, duplicateEvents, warnings: [] };
    });
  }

  async function deleteEvents(eventIds = []) {
    assertRecoveryClear('deleteEvents');
    if (!Array.isArray(eventIds)) throw validationError('deleteEvents richiede un array di id.');
    return enqueue(async () => {
      const result = await eventStore.deleteMany(eventIds);
      if (!result.ok) {
        const error = storageError(result.error || 'Cancellazione eventi non riuscita.');
        setError(error);
        return { ok: false, deleted: 0, missing: result.missing || eventIds, error };
      }
      return { ok: true, deleted: result.deleted, missing: result.missing || [] };
    });
  }

  async function validateBackup(input) {
    let parsed;
    try {
      parsed = parseJson(input);
    } catch (error) {
      return { ok: false, product: null, kind: null, backupVersion: null, stateVersion: null, warnings: [], unknownKeys: [], error };
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {
        ok: false,
        product: null,
        kind: null,
        backupVersion: null,
        stateVersion: null,
        warnings: [],
        unknownKeys: [],
        error: createRepositoryError(REPOSITORY_ERROR_CODES.IMPORT_ERROR, 'Backup non riconosciuto.')
      };
    }
    const unknownTopLevel = collectUnknownKeys(parsed, parsed.state);
    if (parsed.exportedAt !== undefined && !isDateString(parsed.exportedAt)) {
      return {
        ok: false,
        product: parsed.product || null,
        kind: parsed.kind || null,
        backupVersion: null,
        stateVersion: parsed.stateVersion ?? null,
        warnings: [],
        unknownKeys: unknownTopLevel,
        error: createRepositoryError(REPOSITORY_ERROR_CODES.IMPORT_ERROR, 'Backup non valido: exportedAt non è una data ISO UTC valida.')
      };
    }
    if ('backupVersion' in parsed) {
      return {
        ok: false,
        product: parsed.product || null,
        kind: parsed.kind || null,
        backupVersion: parsed.backupVersion,
        stateVersion: parsed.stateVersion ?? null,
        warnings: unknownTopLevel.length ? [`Campi non riconosciuti preservati nel file: ${unknownTopLevel.join(', ')}.`] : [],
        unknownKeys: unknownTopLevel,
        error: createRepositoryError(
          REPOSITORY_ERROR_CODES.UNSUPPORTED_VERSION,
          'Il formato backup v2 sarà introdotto in B1-05.'
        )
      };
    }
    if (parsed.app === APP_ID && parsed.state && typeof parsed.state === 'object') {
      const candidate = parsed.state;
      const stateVersion = parsed.version ?? candidate.version ?? STATE_VERSION;
      const unknownKeys = collectUnknownKeys(parsed, candidate);
      if (Number(stateVersion) !== STATE_VERSION) {
        return {
          ok: false,
          product: 'individual',
          kind: 'progress',
          backupVersion: 1,
          stateVersion,
          warnings: [],
          unknownKeys,
          error: createRepositoryError(REPOSITORY_ERROR_CODES.UNSUPPORTED_VERSION, `Versione stato non supportata: ${stateVersion}.`)
        };
      }
      const errors = validateState(candidate);
      const allUnknownKeys = collectUnknownKeys(parsed, candidate, errors);
      if (errors.length) {
        return {
          ok: false,
          product: 'individual',
          kind: 'progress',
          backupVersion: 1,
          stateVersion,
          warnings: allUnknownKeys.length ? [`Campi non riconosciuti non importati: ${allUnknownKeys.join(', ')}.`] : [],
          unknownKeys: allUnknownKeys,
          error: createRepositoryError(
            REPOSITORY_ERROR_CODES.IMPORT_ERROR,
            `Backup non valido: ${errors[0]}`,
            { details: { errors } }
          )
        };
      }
      return {
        ok: true,
        product: 'individual',
        kind: 'progress',
        backupVersion: 1,
        stateVersion,
        warnings: allUnknownKeys.length ? [`Campi non riconosciuti non importati: ${allUnknownKeys.join(', ')}.`] : [],
        unknownKeys: allUnknownKeys
      };
    }
    if (parsed.app === EVENTS_APP_ID && Array.isArray(parsed.events)) {
      return {
        ok: true,
        product: 'individual',
        kind: 'events',
        backupVersion: 1,
        stateVersion: null,
        warnings: unknownTopLevel.length ? [`Campi non riconosciuti preservati nel file: ${unknownTopLevel.join(', ')}.`] : [],
        unknownKeys: unknownTopLevel
      };
    }
    return {
      ok: false,
      product: null,
      kind: null,
      backupVersion: null,
      stateVersion: null,
      warnings: [],
      unknownKeys: [],
      error: createRepositoryError(REPOSITORY_ERROR_CODES.IMPORT_ERROR, 'Il file non è un backup Gilda riconosciuto.')
    };
  }

  async function exportData(options = {}) {
    if (options && (options.kind === 'full' || options.kind === 'events')) {
      throw createRepositoryError(
        REPOSITORY_ERROR_CODES.UNSUPPORTED_VERSION,
        'Il backup canonico v2 sarà introdotto in B1-05.'
      );
    }
    return store.exportData();
  }

  function exportText() {
    return store.exportText();
  }

  const unknownKeysOf = (validation) => (Array.isArray(validation?.unknownKeys) ? [...validation.unknownKeys] : []);

  async function importData(backup) {
    if (recoveryActive()) {
      const error = recoveryActiveError('importData');
      setError(error, 'import');
      return { ok: false, error, state: cloneState(store.state), warnings: [], unknownKeys: [] };
    }
    let text;
    try {
      text = typeof backup === 'string' ? backup : JSON.stringify(backup);
    } catch (cause) {
      const error = createRepositoryError(REPOSITORY_ERROR_CODES.IMPORT_ERROR, 'Backup non serializzabile.', { cause });
      setError(error, 'import');
      return { ok: false, error, state: cloneState(store.state), unknownKeys: [] };
    }
    let validation = null;
    try {
      validation = await validateBackup(backup);
    } catch {
      // validateBackup ha gia classificato l'errore: store.importText resta la fonte definitiva
    }
    if (validation && validation.ok !== true) {
      const error = validation.error || createRepositoryError(
        REPOSITORY_ERROR_CODES.IMPORT_ERROR,
        'Backup non valido.'
      );
      setError(error, 'import');
      return { ok: false, error, state: cloneState(store.state), warnings: [], unknownKeys: unknownKeysOf(validation) };
    }
    const result = store.importText(text);
    if (!result.ok) {
      const code = result.code === REPOSITORY_ERROR_CODES.STORAGE_UNAVAILABLE
        ? REPOSITORY_ERROR_CODES.STORAGE_UNAVAILABLE
        : result.code === REPOSITORY_ERROR_CODES.UNSUPPORTED_VERSION
          ? REPOSITORY_ERROR_CODES.UNSUPPORTED_VERSION
          : result.code === REPOSITORY_ERROR_CODES.INTEGRITY_ERROR
            ? REPOSITORY_ERROR_CODES.INTEGRITY_ERROR
            : REPOSITORY_ERROR_CODES.IMPORT_ERROR;
      const error = code === REPOSITORY_ERROR_CODES.STORAGE_UNAVAILABLE
        ? storageError(result.cause || result.error, { details: { operation: 'import' } })
        : createRepositoryError(code, result.error || 'Import non riuscito.', { cause: result.cause, details: result.details });
      setError(error, 'import');
      return { ok: false, error, state: cloneState(store.state), unknownKeys: unknownKeysOf(validation) };
    }
    markStatePersisted();
    if (lastErrorSource === 'import') {
      lastError = null;
      lastErrorSource = null;
    }
    return {
      ...result,
      state: result.state ? cloneState(result.state) : cloneState(store.state),
      warnings: validation?.ok ? (validation.warnings || []) : (result.warnings || []),
      unknownKeys: unknownKeysOf(validation)
    };
  }

  function resetOptions(options) {
    if (options === undefined) return { scope: 'legacy', confirm: true };
    if (typeof options === 'string') return { scope: options, confirm: false };
    return { scope: options?.scope, confirm: options?.confirm === true };
  }

  async function clearEventStore() {
    assertRecoveryClear('clearEventStore');
    try {
      const events = await eventStore.clear();
      return {
        ok: events.ok === true,
        eventsCleared: events.ok === true,
        eventBackend: events.backend || eventStore.backend || 'memory',
        eventError: events.error || null
      };
    } catch (error) {
      return {
        ok: false,
        eventsCleared: false,
        eventBackend: eventStore.backend || 'memory',
        eventError: error?.message || 'Cancellazione dell’archivio eventi non riuscita.'
      };
    }
  }

  function markEventClearFailure(events) {
    if (events.eventsCleared) return false;
    setError(
      createRepositoryError(
        REPOSITORY_ERROR_CODES.STORAGE_UNAVAILABLE,
        events.eventError || 'Cancellazione dell’archivio eventi non riuscita.',
        { details: { operation: 'reset-events' } }
      ),
      'reset'
    );
    return true;
  }

  function clearResetError() {
    if (lastErrorSource === 'reset') {
      lastError = null;
      lastErrorSource = null;
    }
  }

  async function reset(options) {
    assertRecoveryClear('reset');
    const opts = resetOptions(options);
    const validScopes = new Set(['legacy', 'learning', 'events', 'all']);
    if (!validScopes.has(opts.scope)) {
      throw validationError(`Scope di reset sconosciuto: ${opts.scope}.`);
    }
    if (opts.scope !== 'legacy' && opts.confirm !== true) {
      throw validationError('Il reset richiede confirm:true.');
    }

    if (opts.scope === 'legacy') {
      const events = await clearEventStore();
      const state = store.resetLearningData();
      markStatePersisted();
      markEventClearFailure(events);
      if (events.eventsCleared && !store.lastPersistError) clearResetError();
      return {
        ok: events.eventsCleared && !store.lastPersistError,
        scope: 'legacy',
        state: cloneState(state),
        stateReset: true,
        statePersisted: !store.lastPersistError,
        eventsCleared: events.eventsCleared,
        eventBackend: events.eventBackend,
        eventError: events.eventError,
        warnings: []
      };
    }

    if (opts.scope === 'learning') {
      const state = store.resetLearningData();
      markStatePersisted();
      if (!store.lastPersistError) clearResetError();
      return {
        ok: !store.lastPersistError,
        scope: 'learning',
        state: cloneState(state),
        stateReset: true,
        statePersisted: !store.lastPersistError,
        eventsCleared: false,
        eventBackend: eventStore.backend || 'memory',
        eventError: null,
        warnings: []
      };
    }

    if (opts.scope === 'events') {
      const events = await clearEventStore();
      markEventClearFailure(events);
      if (events.eventsCleared) clearResetError();
      return {
        ok: events.eventsCleared,
        scope: 'events',
        state: cloneState(store.state),
        stateReset: false,
        statePersisted: null,
        eventsCleared: events.eventsCleared,
        eventBackend: events.eventBackend,
        eventError: events.eventError,
        warnings: []
      };
    }

    const events = await clearEventStore();
    const state = store.reset();
    markEventClearFailure(events);
    let deviceRemoved = false;
    try {
      deviceRemoved = Boolean(store.removeKey?.(DEVICE_KEY));
    } catch (error) {
      deviceRemoved = false;
      setError(storageError(error, { details: { operation: 'reset-device' } }), 'reset');
    }
    const deviceError = deviceRemoved ? null : 'Impossibile rimuovere il device ID.';
    if (!deviceRemoved) {
      setError(
        createRepositoryError(REPOSITORY_ERROR_CODES.STORAGE_UNAVAILABLE, deviceError, {
          details: { operation: 'reset-device' }
        }),
        'reset'
      );
    }
    markStatePersisted();
    if (events.eventsCleared && deviceRemoved && !store.lastPersistError) clearResetError();
    return {
      ok: events.eventsCleared && !store.lastPersistError && deviceRemoved,
      scope: 'all',
      state: cloneState(state),
      stateReset: true,
      statePersisted: !store.lastPersistError,
      eventsCleared: events.eventsCleared,
      eventBackend: events.eventBackend,
      eventError: events.eventError,
      deviceRemoved,
      deviceError,
      warnings: []
    };
  }

  async function flush() {
    const targetSeq = writeSeq;
    await writeChain;
    const errors = writeErrors.filter((entry) => entry.seq <= targetSeq);
    for (const entry of errors) {
      const index = writeErrors.indexOf(entry);
      if (index >= 0) writeErrors.splice(index, 1);
    }
    const eventError = errors[0]?.error || null;
    const stateError = lastErrorSource === 'state' ? lastError : null;
    const error = eventError || stateError
      || (store.lastPersistError ? storageError(store.lastPersistError) : null);
    const persisted = [...successfulWriteSeqs].filter((seq) => seq <= targetSeq).length;
    if (!error && lastErrorSource === 'event') {
      lastError = null;
      lastErrorSource = null;
    }
    return {
      ok: !error,
      pending: 0,
      persisted,
      error: error || undefined,
      errors: errors.map((entry) => entry.error)
    };
  }

  return {
    contractVersion: REPOSITORY_CONTRACT_VERSION,
    schemaVersion: REPOSITORY_SCHEMA_VERSION,
    kind: 'local',
    identity,
    eventBackend: eventStore.backend || 'memory',
    get state() {
      return cloneState(store.state);
    },
    get lastError() {
      return lastError;
    },
    get lastPersistedAt() {
      return lastPersistedAt;
    },
    update,
    replace,
    subscribe,
    load,
    saveEvent,
    saveAttempt,
    saveSession,
    saveScenarioAttempt,
    saveLessonProgress,
    saveConfidence,
    listEvents,
    countEvents,
    exportEvents,
    importEvents,
    deleteEvents,
    validateBackup,
    exportData,
    exportText,
    importData,
    reset,
    flush,
    now
  };
}
