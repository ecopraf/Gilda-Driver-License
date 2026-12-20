export const IDENTITY_KINDS = Object.freeze({
  INDIVIDUAL: 'individual',
  SCHOOL: 'school'
});

export function createIdentity({ kind = IDENTITY_KINDS.INDIVIDUAL, userId = null, tenantId = null } = {}) {
  const normalizedKind = kind === IDENTITY_KINDS.SCHOOL ? IDENTITY_KINDS.SCHOOL : IDENTITY_KINDS.INDIVIDUAL;
  return Object.freeze({
    kind: normalizedKind,
    userId: userId || null,
    tenantId: tenantId || null,
    key: normalizedKind === IDENTITY_KINDS.SCHOOL
      ? `school:${tenantId || 'unknown'}:${userId || 'unknown'}`
      : 'individual'
  });
}

export const INDIVIDUAL_IDENTITY = createIdentity();

export function isIndividualIdentity(identity) {
  return identity?.kind === IDENTITY_KINDS.INDIVIDUAL;
}
