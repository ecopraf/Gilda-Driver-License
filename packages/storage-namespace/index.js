export const STORAGE_NAMESPACE_VERSION = 1;

export const STORAGE_PRODUCTS = Object.freeze({
  INDIVIDUAL: 'individual',
  AUTOSCUOLE: 'autoscuole'
});

export const INDIVIDUAL_NAMESPACE = Object.freeze({
  product: STORAGE_PRODUCTS.INDIVIDUAL,
  prefix: 'gdl',
  stateKey: 'gdl.state.v1',
  eventsDb: 'gdl-events',
  bankDb: 'gdl-db'
});

export const AUTOSCUOLE_NAMESPACE_PREFIX = 'gdl.schools';

function requireId(value, label) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new TypeError(`${label} richiesto per il namespace Autoscuole.`);
  }
  return value.trim();
}

export function createStorageNamespace({
  product = STORAGE_PRODUCTS.INDIVIDUAL,
  workspaceId = null,
  userId = null
} = {}) {
  if (product === STORAGE_PRODUCTS.INDIVIDUAL) {
    return { ...INDIVIDUAL_NAMESPACE, workspaceId: null, userId: null };
  }
  if (product !== STORAGE_PRODUCTS.AUTOSCUOLE) {
    throw new TypeError(`Prodotto storage non supportato: ${product}.`);
  }
  const workspace = requireId(workspaceId, 'workspaceId');
  const user = requireId(userId, 'userId');
  return {
    product: STORAGE_PRODUCTS.AUTOSCUOLE,
    prefix: `${AUTOSCUOLE_NAMESPACE_PREFIX}.${workspace}.${user}`,
    stateKey: `${AUTOSCUOLE_NAMESPACE_PREFIX}.${workspace}.${user}.state.v1`,
    eventsDb: `gdl-schools-events-${workspace}`,
    bankDb: `gdl-schools-db-${workspace}`,
    workspaceId: workspace,
    userId: user
  };
}

export function assertNamespaceIsolation(first, second) {
  if (!first || !second) throw new TypeError('Servono due namespace.');
  if (first.stateKey === second.stateKey) throw new Error('stateKey condivisa tra prodotti diversi.');
  if (first.eventsDb === second.eventsDb) throw new Error('eventsDb condiviso tra prodotti diversi.');
  if (first.bankDb === second.bankDb) throw new Error('bankDb condiviso tra prodotti diversi.');
  return true;
}
