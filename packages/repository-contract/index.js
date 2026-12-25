/**
 * Contratto esplicito del repository didattico.
 *
 * Il motore (`LearningService`) dipende solo da `LearningRepository`.
 * Gli adapter (`LocalRepository`, futuro `SchoolRepository`) devono
 * implementare la stessa forma senza che il core conosca il prodotto,
 * Supabase, l'autenticazione o il workspace.
 *
 * @typedef {Object} LearningRepository
 * @property {Object} state Snapshot sincrono dello stato per il rendering.
 * @property {(mutator: Function, options?: Object) => Object} update Aggiorna lo stato.
 * @property {(attempt: Object) => Promise<Object>} saveAttempt Accoda un tentativo.
 * @property {(session: Object) => Promise<Object>} saveSession Accoda una sessione.
 * @property {(attempt: Object) => Promise<Object>} saveScenarioAttempt Accoda uno scenario.
 * @property {(event: Object) => Promise<Object>} saveLessonProgress Accoda un progresso lezione.
 * @property {(event: Object) => Promise<Object>} saveConfidence Accoda una valutazione di sicurezza.
 *
 * @typedef {LearningRepository & {
 *   load: () => Promise<Object>,
 *   replace: (state: Object, options?: Object) => Object,
 *   subscribe: (listener: Function) => Function,
 *   listEvents: (options?: Object) => Promise<Array>,
 *   countEvents: (options?: Object) => Promise<number>,
 *   exportData: (options?: Object) => Promise<Object>,
 *   exportText: (options?: Object) => string,
 *   importData: (backup: Object|string) => Promise<Object>,
 *   reset: () => Promise<Object>
 * }} LearningRepositoryContract
 */

export const REPOSITORY_CONTRACT_VERSION = 1;

export const LEARNING_REPOSITORY_METHODS = Object.freeze([
  'update',
  'saveAttempt',
  'saveSession',
  'saveScenarioAttempt',
  'saveLessonProgress',
  'saveConfidence'
]);

export const REPOSITORY_METHODS = Object.freeze([
  'load',
  ...LEARNING_REPOSITORY_METHODS,
  'replace',
  'subscribe',
  'listEvents',
  'countEvents',
  'exportData',
  'exportText',
  'importData',
  'reset'
]);

export const REPOSITORY_OPTIONAL_MEMBERS = Object.freeze([
  'schemaVersion',
  'contractVersion',
  'kind',
  'identity',
  'eventBackend',
  'now'
]);

function requireObject(repository, label) {
  if (!repository || typeof repository !== 'object') {
    throw new TypeError(`${label}: repository non valido.`);
  }
}

function requireState(repository, label) {
  if (!('state' in repository)) {
    throw new TypeError(`${label}: manca la proprietà "state".`);
  }
}

function requireMethods(repository, methods, label) {
  for (const method of methods) {
    if (typeof repository[method] !== 'function') {
      throw new TypeError(`${label}: manca il metodo "${method}".`);
    }
  }
}

export function assertLearningRepository(repository, { label = 'repository' } = {}) {
  requireObject(repository, label);
  requireState(repository, label);
  requireMethods(repository, LEARNING_REPOSITORY_METHODS, label);
  return repository;
}

export function assertRepositoryContract(repository, { label = 'repository' } = {}) {
  assertLearningRepository(repository, { label });
  requireMethods(repository, REPOSITORY_METHODS, label);
  return repository;
}

export function describeRepositoryContract() {
  return Object.freeze({
    version: REPOSITORY_CONTRACT_VERSION,
    learningMethods: LEARNING_REPOSITORY_METHODS,
    methods: REPOSITORY_METHODS,
    optionalMembers: REPOSITORY_OPTIONAL_MEMBERS
  });
}
