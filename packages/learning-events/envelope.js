export const EVENT_SCHEMA_VERSION = 1; // allineato a assets/js/core/app-meta.js
export const EVENT_ENVELOPE_SCHEMA_VERSION = 2;

export const EVENT_ENVELOPE_FIELDS = Object.freeze([
  'eventId',
  'eventType',
  'eventVersion',
  'userId',
  'workspaceId',
  'deviceId',
  'clientSeq',
  'assignmentId',
  'appVersion',
  'contentVersion',
  'occurredAt',
  'receivedAt',
  'payload'
]);

const ENVELOPE_KEYS = new Set(EVENT_ENVELOPE_FIELDS);
const LEGACY_KEYS = new Set(['id', 'type', 'schemaVersion']);

function isoOrNull(value) {
  if (value === null || value === undefined || value === '') return null;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toISOString() : null;
}

function textOrNull(value) {
  return typeof value === 'string' && value.trim() ? value : null;
}

function payloadFrom(event) {
  const source = event.payload && typeof event.payload === 'object' && !Array.isArray(event.payload)
    ? { ...event.payload }
    : { ...event };
  for (const key of ENVELOPE_KEYS) delete source[key];
  for (const key of LEGACY_KEYS) delete source[key];
  return source;
}

/**
 * Converte un evento legacy (flat) o un envelope già canonico in envelope v2.
 * `receivedAt` è accettato solo dal contesto server; un valore presente
 * sull'evento client viene ignorato.
 */
export function toEventEnvelope(event, context = {}) {
  if (!event || typeof event !== 'object' || Array.isArray(event)) {
    throw new TypeError('Evento non valido.');
  }
  const eventId = textOrNull(event.eventId) || textOrNull(event.id);
  const eventType = textOrNull(event.eventType) || textOrNull(event.type);
  if (!eventId) throw new TypeError('Evento senza eventId.');
  if (!eventType) throw new TypeError('Evento senza eventType.');

  const occurredAt = isoOrNull(
    event.occurredAt || event.finishedAt || event.startedAt || context.occurredAt
  );
  if (!occurredAt) throw new TypeError('Evento senza occurredAt valido.');

  return {
    eventId,
    eventType,
    eventVersion: Number.isInteger(event.eventVersion)
      ? event.eventVersion
      : Number.isInteger(event.schemaVersion)
        ? event.schemaVersion
        : EVENT_SCHEMA_VERSION,
    userId: textOrNull(context.userId) || textOrNull(event.userId),
    workspaceId: textOrNull(context.workspaceId) || textOrNull(event.workspaceId),
    deviceId: textOrNull(context.deviceId) || textOrNull(event.deviceId),
    clientSeq: Number.isInteger(context.clientSeq)
      ? context.clientSeq
      : Number.isInteger(event.clientSeq)
        ? event.clientSeq
        : null,
    assignmentId: textOrNull(context.assignmentId) || textOrNull(event.assignmentId),
    appVersion: textOrNull(event.appVersion) || textOrNull(context.appVersion),
    contentVersion: textOrNull(event.contentVersion) || textOrNull(context.contentVersion),
    occurredAt,
    receivedAt: isoOrNull(context.receivedAt),
    payload: payloadFrom(event)
  };
}

export function fromEventEnvelope(envelope) {
  const validation = validateEventEnvelope(envelope);
  if (!validation.ok) throw new TypeError(validation.errors.join(' '));
  return {
    id: envelope.eventId,
    type: envelope.eventType,
    schemaVersion: envelope.eventVersion,
    ...envelope.payload,
    appVersion: envelope.appVersion,
    contentVersion: envelope.contentVersion,
    occurredAt: envelope.occurredAt
  };
}

export function validateEventEnvelope(envelope) {
  const errors = [];
  if (!envelope || typeof envelope !== 'object' || Array.isArray(envelope)) {
    return { ok: false, errors: ['Envelope non valido.'] };
  }
  if (!textOrNull(envelope.eventId)) errors.push('eventId mancante.');
  if (!textOrNull(envelope.eventType)) errors.push('eventType mancante.');
  if (!Number.isInteger(envelope.eventVersion) || envelope.eventVersion < 1) {
    errors.push('eventVersion non valido.');
  }
  if (!isoOrNull(envelope.occurredAt)) errors.push('occurredAt non valido.');
  if (envelope.receivedAt !== null && envelope.receivedAt !== undefined && !isoOrNull(envelope.receivedAt)) {
    errors.push('receivedAt non valido.');
  }
  if (!envelope.payload || typeof envelope.payload !== 'object' || Array.isArray(envelope.payload)) {
    errors.push('payload non valido.');
  }
  for (const field of ['userId', 'workspaceId', 'deviceId', 'assignmentId']) {
    if (envelope[field] !== null && envelope[field] !== undefined && typeof envelope[field] !== 'string') {
      errors.push(`${field} non valido.`);
    }
  }
  if (envelope.clientSeq !== null && envelope.clientSeq !== undefined && !Number.isInteger(envelope.clientSeq)) {
    errors.push('clientSeq non valido.');
  }
  return { ok: errors.length === 0, errors };
}

export function isEventEnvelope(value) {
  return validateEventEnvelope(value).ok;
}
