import test from 'node:test';
import assert from 'node:assert/strict';
import { createQuestionAttempt, createLearningSession } from '../assets/js/events/model.js';
import {
  BACKUP_FORMAT,
  BACKUP_VERSION,
  BACKUP_KIND_EVENTS,
  BACKUP_KIND_PROGRESS,
  createBackup,
  createEventArchive,
  parseBackup,
  parseEventArchive
} from '../packages/progress-engine/backup.js';

const state = {
  version: 1,
  profile: { name: 'Gilda', onboarded: true },
  settings: { theme: 'dark', dailyGoal: 20 },
  lessons: { L01: { status: 'done', scroll: 1 } },
  questionStats: { Q1: { seen: 2, correct: 1, wrong: 1 } },
  sessions: [],
  activity: {},
  favorites: { lessons: [], signs: [] }
};

const question = { id: 'Q1', topic: 'precedenza' };

test('il backup canonico v2 contiene stato, versioni e metadati', () => {
  const backup = createBackup({ state, exportedAt: '2026-12-20T10:00:00.000Z' });
  assert.equal(backup.app, 'gilda-drive-license');
  assert.equal(backup.backupFormat, BACKUP_FORMAT);
  assert.equal(backup.backupVersion, BACKUP_VERSION);
  assert.equal(backup.kind, BACKUP_KIND_PROGRESS);
  assert.equal(backup.stateVersion, 1);
  assert.equal(backup.eventsIncluded, false);
  assert.deepEqual(backup.events, []);
  assert.equal(backup.state.profile.name, 'Gilda');
});

test('il backup canonico può includere eventi in envelope', () => {
  const attempt = createQuestionAttempt({
    question,
    answerGiven: true,
    answerCorrect: true,
    occurredAt: '2026-12-20T10:00:00.000Z'
  });
  const backup = createBackup({ state, events: [attempt], includeEvents: true });
  assert.equal(backup.eventsIncluded, true);
  assert.equal(backup.eventCount, 1);
  assert.ok(backup.events[0].eventId);
  assert.equal(backup.events[0].receivedAt, null);
});

test('parseBackup accetta legacy, canonico e segnala campi sconosciuti', () => {
  const legacy = { app: 'gilda-drive-license', version: 1, state };
  const parsedLegacy = parseBackup(legacy);
  assert.equal(parsedLegacy.ok, true);
  assert.equal(parsedLegacy.legacy, true);
  assert.equal(parsedLegacy.state.profile.name, 'Gilda');

  const canonical = createBackup({ state, includeEvents: true, events: [createQuestionAttempt({ question, answerGiven: true, answerCorrect: true, occurredAt: '2026-12-20T10:00:00.000Z' })] });
  const parsedCanonical = parseBackup(canonical);
  assert.equal(parsedCanonical.ok, true);
  assert.equal(parsedCanonical.legacy, false);
  assert.equal(parsedCanonical.events.length, 1);
  assert.equal(parsedCanonical.events[0].id, canonical.events[0].eventId);

  const withUnknown = parseBackup({ ...canonical, futureField: { keep: true } });
  assert.equal(withUnknown.ok, true);
  assert.deepEqual(withUnknown.unknownKeys, ['futureField']);
  assert.ok(withUnknown.warnings.some((warning) => warning.includes('futureField')));
});

test('parseBackup rifiuta archivi eventi e app diverse', () => {
  assert.equal(parseBackup({ app: 'altra-app', state }).ok, false);
  const archive = createEventArchive({ events: [createQuestionAttempt({ question, answerGiven: true, answerCorrect: true, occurredAt: '2026-12-20T10:00:00.000Z' })] });
  const parsed = parseBackup(archive);
  assert.equal(parsed.ok, false);
  assert.equal(parsed.kind, BACKUP_KIND_EVENTS);
});

test('l’archivio eventi canonico è separato dal backup progressi', () => {
  const events = [
    createQuestionAttempt({ question, answerGiven: true, answerCorrect: true, occurredAt: '2026-12-20T10:00:00.000Z' }),
    createLearningSession({ id: 's1', finishedAt: '2026-12-20T10:20:00.000Z', total: 30, correct: 27, wrong: 3 })
  ];
  const archive = createEventArchive({ events, exportedAt: '2026-12-20T10:30:00.000Z' });
  assert.equal(archive.kind, BACKUP_KIND_EVENTS);
  assert.equal(archive.eventCount, 2);
  assert.equal(archive.state, null);
  const parsed = parseEventArchive(archive);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.events.length, 2);
  assert.equal(parsed.events[0].type, 'question_attempt');
});
