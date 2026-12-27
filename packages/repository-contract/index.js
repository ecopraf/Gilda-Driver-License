/**
 * Facade package del contratto runtime.
 *
 * L'implementazione vive in `assets/js/core/storage.js` per essere inclusa
 * nella build statica Individual senza aggiungere `packages/` o nuovi moduli
 * al bundle pubblico. I test e i consumer package continuano a importare
 * questo percorso stabile.
 */
export {
  REPOSITORY_CONTRACT_VERSION,
  REPOSITORY_ERROR_CODES,
  REPOSITORY_METHODS,
  REPOSITORY_REQUIRED_MEMBERS,
  REPOSITORY_OPTIONAL_MEMBERS,
  LEARNING_REPOSITORY_METHODS,
  RepositoryError,
  isRepositoryError,
  createRepositoryError,
  assertLearningRepository,
  assertRepositoryContract,
  describeRepositoryContract
} from '../../assets/js/core/storage.js';
