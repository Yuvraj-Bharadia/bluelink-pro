import { describe, test, expect } from 'bun:test';
import { sanitizeSuggestion } from './ai-search.ts';

const known = { categories: new Set(['ac-hvac', 'plumbing', 'cleaning', 'maths-tutoring']), areas: new Set(['dubai-marina']) };

describe('search assistant suggestions', () => {
  test('keeps only services and areas that exist', () => {
    const s = sanitizeSuggestion({ summary: 'AC leaking', categories: ['ac-hvac', 'made-up', 'plumbing'], area: 'atlantis', provider_type: 'company', verified_only: true }, known);
    expect(s.categories).toEqual(['ac-hvac', 'plumbing']);
    expect(s.area).toBeNull();
    expect(s.providerType).toBe('company');
    expect(s.verifiedOnly).toBe(true);
  });
  test('suggests at most three services, without repeats', () => {
    const s = sanitizeSuggestion({ categories: ['plumbing', 'plumbing', 'ac-hvac', 'cleaning', 'maths-tutoring'], area: 'dubai-marina' }, known);
    expect(s.categories).toEqual(['plumbing', 'ac-hvac', 'cleaning']);
    expect(s.area).toBe('dubai-marina');
  });
  test('a broken answer becomes an empty suggestion, not an error', () => {
    const s = sanitizeSuggestion('nonsense', known);
    expect(s).toEqual({ summary: '', categories: [], area: null, providerType: null, verifiedOnly: false, language: null });
  });
});
