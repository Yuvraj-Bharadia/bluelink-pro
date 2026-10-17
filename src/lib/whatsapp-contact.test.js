import { describe, test, expect } from 'bun:test';
import { normalizeWhatsAppNumber, whatsAppContactHref } from './whatsapp-contact.ts';

describe('client WhatsApp contact', () => {
  test('requires a client number with an explicit country code', () => {
    expect(normalizeWhatsAppNumber('')).toBeNull();
    expect(normalizeWhatsAppNumber('0501234567')).toBeNull();
    expect(normalizeWhatsAppNumber('+971 50 123 4567')).toBe('+971501234567');
    expect(normalizeWhatsAppNumber('00971 50 123 4567')).toBe('+971501234567');
  });
  test('chat opens the exact client number without the plus sign', () => {
    expect(whatsAppContactHref('+971501234567')).toBe('https://wa.me/971501234567');
  });
  test('missing legacy contacts and invalid links cannot open WhatsApp', () => {
    expect(whatsAppContactHref(null)).toBeNull();
    expect(whatsAppContactHref('javascript:alert(1)')).toBeNull();
    expect(whatsAppContactHref('+97112345678901234')).toBeNull();
  });
});