import { describe, test, expect } from 'bun:test';
import { documentUploadError } from './document-upload.ts';
describe('verification document uploads', () => {
  test('photos and PDFs up to 10 MB are accepted', () => {
    expect(documentUploadError({ size: 10 * 1024 * 1024, type: 'application/pdf' })).toBeNull();
    expect(documentUploadError({ size: 2000, type: 'image/jpeg' })).toBeNull();
  });
  test('files over 10 MB are refused', () => {
    expect(documentUploadError({ size: 10 * 1024 * 1024 + 1, type: 'image/png' })).toMatch(/10 MB/);
  });
  test('other file types are refused', () => {
    expect(documentUploadError({ size: 2000, type: 'application/zip' })).toMatch(/photo/);
    expect(documentUploadError({ size: 2000, type: 'image/svg+xml' })).toMatch(/photo/);
  });
});
