import { data } from '../data.js';

const ACTIVE_KEY = 'gdl.exam.active';
const RESULT_PREFIX = 'gdl.exam.result.';

export function readActive() {
  try {
    return JSON.parse(sessionStorage.getItem(ACTIVE_KEY) || 'null');
  } catch {
    return null;
  }
}

export function writeActive(record) {
  try {
    sessionStorage.setItem(ACTIVE_KEY, JSON.stringify(record));
  } catch {
    /* l’esame resta in memoria se sessionStorage non è disponibile */
  }
}

export function clearActive() {
  try {
    sessionStorage.removeItem(ACTIVE_KEY);
  } catch {
    /* ignore */
  }
}

export function saveResult(snapshot) {
  try {
    sessionStorage.setItem(`${RESULT_PREFIX}${snapshot.id}`, JSON.stringify(snapshot));
  } catch {
    /* il risultato resta visibile nella sessione corrente */
  }
}

export function readResult(id) {
  try {
    return JSON.parse(sessionStorage.getItem(`${RESULT_PREFIX}${id}`) || 'null');
  } catch {
    return null;
  }
}

export function questionFromId(id) {
  return data.questionsById.get(id) || null;
}
