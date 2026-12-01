const APPLY_STATUS = {
  PENDING: 'pending',
  REVIEWED: 'reviewed',
  APPROVED: 'approved',
  REJECTED: 'rejected',
};

// Alur status lamaran: status akhir (approved/rejected) tidak dapat diubah lagi
const APPLY_STATUS_TRANSITIONS = {
  [APPLY_STATUS.PENDING]: [
    APPLY_STATUS.REVIEWED,
    APPLY_STATUS.APPROVED,
    APPLY_STATUS.REJECTED,
  ],
  [APPLY_STATUS.REVIEWED]: [APPLY_STATUS.APPROVED, APPLY_STATUS.REJECTED],
  [APPLY_STATUS.APPROVED]: [],
  [APPLY_STATUS.REJECTED]: [],
};

const canTransitionApplyStatus = (from, to) =>
  (APPLY_STATUS_TRANSITIONS[from] || []).includes(to);

module.exports = {
  APPLY_STATUS,
  APPLY_STATUS_TRANSITIONS,
  canTransitionApplyStatus,
};
