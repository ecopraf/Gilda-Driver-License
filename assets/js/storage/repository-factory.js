import { IDENTITY_KINDS } from './identity.js';
import { createLocalRepository } from './local-repository.js';
import { assertRepositoryContract } from '../core/storage.js';

export function createLearningRepository(options = {}) {
  const kind = options.identity?.kind || IDENTITY_KINDS.INDIVIDUAL;
  if (kind === IDENTITY_KINDS.INDIVIDUAL) return assertRepositoryContract(createLocalRepository(options), { label: 'LocalRepository' });
  throw new Error(`Repository non ancora disponibile per l’identità "${kind}".`);
}
