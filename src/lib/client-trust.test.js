import { describe, test, expect } from 'bun:test';
import { clientTrustBadge } from './client-trust.ts';

describe('client rating badge on incoming requests', () => {
  test('rated clients show their average and number of ratings', () => {
    expect(clientTrustBadge({ rating_avg: 4.8, rating_count: 6, completed_count: 7 }, false)).toEqual({ label: '4.8 · 6 ratings', tone: 'good', rating: 4.8 });
    expect(clientTrustBadge({ rating_avg: 2.5, rating_count: 1, completed_count: 1 }, false)).toEqual({ label: '2.5 · 1 rating', tone: 'caution', rating: 2.5 });
  });
  test('unrated clients never show a zero', () => {
    expect(clientTrustBadge({ rating_avg: null, rating_count: 0, completed_count: 0 }, false).label).toBe('New client');
    expect(clientTrustBadge(null, false).label).toBe('New client');
    expect(clientTrustBadge({ rating_avg: null, rating_count: 0, completed_count: 2 }, false).label).toBe('2 completed bookings');
  });
  test('guests are marked as guests', () => {
    expect(clientTrustBadge(null, true).label).toBe('Guest booking');
  });
});
