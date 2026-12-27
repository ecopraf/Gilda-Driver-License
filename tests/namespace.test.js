import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AUTOSCUOLE_NAMESPACE_PREFIX,
  INDIVIDUAL_NAMESPACE,
  STORAGE_NAMESPACE_VERSION,
  assertNamespaceIsolation,
  createStorageNamespace
} from '../packages/storage-namespace/index.js';

test('il namespace individuale coincide con le chiavi 2.8.2', () => {
  const namespace = createStorageNamespace();
  assert.equal(STORAGE_NAMESPACE_VERSION, 1);
  assert.equal(namespace.stateKey, 'gdl.state.v1');
  assert.equal(namespace.eventsDb, 'gdl-events');
  assert.equal(namespace.bankDb, 'gdl-db');
  assert.equal(namespace.product, 'individual');
});

test('il namespace Autoscuole è separato e richiede workspace/utente', () => {
  const school = createStorageNamespace({ product: 'autoscuole', workspaceId: 'w1', userId: 'u1' });
  assert.match(school.stateKey, new RegExp(`^${AUTOSCUOLE_NAMESPACE_PREFIX}\\.w1\\.u1`));
  assert.equal(school.eventsDb, 'gdl-schools-events-w1');
  assert.equal(school.bankDb, 'gdl-schools-db-w1');
  assert.equal(assertNamespaceIsolation(INDIVIDUAL_NAMESPACE, school), true);
  assert.throws(() => createStorageNamespace({ product: 'autoscuole' }), /workspaceId/);
  assert.throws(() => createStorageNamespace({ product: 'autoscuole', workspaceId: 'w1' }), /userId/);
});

test('due workspace Autoscuole non condividono il database eventi', () => {
  const a = createStorageNamespace({ product: 'autoscuole', workspaceId: 'w1', userId: 'u1' });
  const b = createStorageNamespace({ product: 'autoscuole', workspaceId: 'w2', userId: 'u1' });
  assert.notEqual(a.eventsDb, b.eventsDb);
  assert.throws(() => assertNamespaceIsolation(a, a), /stateKey/);
});
