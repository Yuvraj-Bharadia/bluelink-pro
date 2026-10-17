export type AccountRole = 'client' | 'worker';
export function resolveAccountRole(rows: { role: string; is_primary?: boolean }[]): AccountRole | null {
  const primary = rows.find((row) => row.is_primary && (row.role === 'client' || row.role === 'worker'));
  if (primary?.role === 'worker' || primary?.role === 'client') return primary.role;
  if (rows.some((row) => row.role === 'worker')) return 'worker';
  if (rows.some((row) => row.role === 'client')) return 'client';
  return null;
}
export function dashboardForRole(role: AccountRole) {
  return role === 'worker' ? '/dashboard/worker/overview' as const : '/dashboard/client/overview' as const;
}