import { describe, test, expect } from 'bun:test';
import { resolveAccountRole, dashboardForRole } from './account-role.ts';
describe('separate account dashboards', () => {
  test('provider registration goes to the provider dashboard', () => {
    expect(dashboardForRole('worker')).toBe('/dashboard/worker/overview');
  });
  test('clients have their own dashboard', () => {
    expect(dashboardForRole('client')).toBe('/dashboard/client/overview');
  });
  test('primary provider is not mistaken for a client or admin', () => {
    expect(resolveAccountRole([{ role: 'client' }, { role: 'admin' }, { role: 'worker', is_primary: true }])).toBe('worker');
  });
  test('primary client remains client even with a provider role', () => {
    expect(resolveAccountRole([{ role: 'worker' }, { role: 'client', is_primary: true }])).toBe('client');
  });
  test('missing roles are not silently treated as clients', () => {
    expect(resolveAccountRole([{ role: 'admin' }])).toBeNull();
  });
});