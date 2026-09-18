'use strict';

/** Presentation-safe views. Personal data is masked in public catalog views (NFR-008). */

function publicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    affiliation: user.affiliation,
    department: user.department,
    studentId: user.studentId,
    role: user.role,
    status: user.status,
    createdAt: user.createdAt,
  };
}

/** "Maria Dela Cruz" -> "Maria D." */
function maskName(fullName) {
  const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'Campus user';
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1][0]}.`;
}

/** Public catalog item: reporter identity reduced to a masked display name, no e-mail. */
function maskItem(item) {
  if (!item) return null;
  const { reporter, ...rest } = item;
  return {
    ...rest,
    reporter: reporter
      ? { displayName: maskName(reporter.fullName), affiliation: reporter.affiliation }
      : { displayName: 'Campus user', affiliation: 'Student' },
  };
}

const ITEM_STATUS_LABELS = {
  open: 'Open',
  claim_pending: 'Claim Pending',
  claimed: 'Claimed',
  returned: 'Returned',
  archived: 'Archived',
};

const CLAIM_STATUS_LABELS = {
  pending: 'Pending',
  needs_more_proof: 'Needs More Proof',
  approved: 'Approved',
  rejected: 'Rejected',
};

module.exports = {
  publicUser,
  maskName,
  maskItem,
  ITEM_STATUS_LABELS,
  CLAIM_STATUS_LABELS,
};
