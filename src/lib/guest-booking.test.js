import { describe, test, expect } from 'bun:test';
import { validateGuestContact, requestMessage } from './guest-booking.ts';

describe('guest booking contact details', () => {
  test('a name, a WhatsApp number with country code and an area are enough', () => {
    const r = validateGuestContact({ name: '  Sara   Khan ', whatsapp: '+971 50 123 4567', area: 'dubai-marina', detail: 'Tower 4' });
    expect(r).toEqual({ ok: true, value: { name: 'Sara Khan', whatsapp: '+971501234567', location: 'Dubai Marina · Tower 4' } });
  });
  test('a missing name, a number without country code or no area is refused', () => {
    expect(validateGuestContact({ name: 'S', whatsapp: '+971501234567', area: 'dubai-marina' }).ok).toBe(false);
    expect(validateGuestContact({ name: 'Sara', whatsapp: '050 123 4567', area: 'dubai-marina' }).ok).toBe(false);
    expect(validateGuestContact({ name: 'Sara', whatsapp: '+971501234567', area: '' }).ok).toBe(false);
  });
  test('ticked extras are added to the note', () => {
    expect(requestMessage('Two bedrooms', ['Oven cleaning', 'Balcony'])).toBe('Two bedrooms\nAlso needed: Oven cleaning, Balcony');
    expect(requestMessage('  ', [])).toBeNull();
  });
});
