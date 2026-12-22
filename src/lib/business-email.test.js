import { describe, test, expect } from 'bun:test';
import { businessEmailProblem, emailDomain, hasMailServer } from './business-email.ts';

describe('business email for registered companies', () => {
  test("a company's own domain is accepted", () => {
    expect(businessEmailProblem('info@coolbreeze-ac.ae')).toBeNull();
    expect(businessEmailProblem('  Ops@Mail.SparkleCleaning.com ')).toBeNull();
  });

  test('personal mailboxes are refused, whatever the country ending', () => {
    for (const email of ['a@gmail.com', 'a@GMAIL.com', 'a@yahoo.co.uk', 'a@hotmail.fr', 'a@outlook.ae', 'a@icloud.com', 'a@proton.me', 'a@live.com', 'a@emirates.net.ae']) {
      expect(businessEmailProblem(email)).toContain("company's own email");
    }
  });

  test('throwaway inboxes and BlueLink phone sign-in addresses are refused', () => {
    expect(businessEmailProblem('x@mailinator.com')).not.toBeNull();
    expect(businessEmailProblem('971501234567@phone.bluelink.life')).not.toBeNull();
  });

  test('a company whose name starts like a mailbox brand is still accepted', () => {
    expect(businessEmailProblem('hello@livewell.ae')).toBeNull();
    expect(businessEmailProblem('team@outlookinteriors.com')).toBeNull();
  });

  test('something that is not an email is refused', () => {
    expect(businessEmailProblem('not an email')).toBe('Enter a valid business email address.');
    expect(businessEmailProblem('a@localhost')).not.toBeNull();
    expect(emailDomain('A@Example.COM')).toBe('example.com');
  });
});

describe('a business email domain must be able to receive email', () => {
  test('a domain with a mail server passes', () => {
    expect(hasMailServer({ Status: 0, Answer: [{ type: 15, data: '10 mx1.coolbreeze.ae.' }] })).toBe(true);
  });
  test('a domain that does not exist, has no mail server or refuses all email fails', () => {
    expect(hasMailServer({ Status: 3 })).toBe(false);
    expect(hasMailServer({ Status: 0 })).toBe(false);
    expect(hasMailServer({ Status: 0, Answer: [{ type: 15, data: '0 .' }] })).toBe(false);
  });
  test('a failed lookup gives no verdict', () => {
    expect(hasMailServer({ Status: 2 })).toBeNull();
    expect(hasMailServer('oops')).toBeNull();
  });
});
