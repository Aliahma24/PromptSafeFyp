export const apiEndpoints = {
  approvals: '/api/approvals/pending',
  approve: (id: number) => `/api/approvals/${id}/approve`,
  reject: (id: number) => `/api/approvals/${id}/reject`,
  snapshots: '/api/snapshots',
  restoreSnapshot: (id: number) => `/api/snapshots/${id}/restore`,
  audit: '/api/audit',
  verify: '/api/audit/verify',
  evaluateAction: '/api/actions/evaluate',
  runtimeMode: '/api/config/runtime',
};
