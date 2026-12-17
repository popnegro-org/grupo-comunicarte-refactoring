const OWNERSHIP_GATED_STATUSES = new Set(['quoted', 'enviado', 'closed', 'cerrado']);
const CONTACT_CLOSE_STATUSES = new Set(['closed', 'cerrado']);

/** General contact leads can be closed as inquiries, but cannot be quoted/sent without support ownership. */
export function requiresSupportOwnershipForRequestStatus(requestId: string, status: string): boolean {
  if (!OWNERSHIP_GATED_STATUSES.has(status)) return false;
  if (requestId.startsWith('CONTACT-') && CONTACT_CLOSE_STATUSES.has(status)) return false;
  return true;
}
