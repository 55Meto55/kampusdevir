/** Demo .edu.tr doğrulama + sabit OTP */

export const DEMO_OTP = '123456';

export function isEduTrEmail(email: string): boolean {
  const normalized = email.trim().toLocaleLowerCase('tr');
  return /^[^\s@]+@[^\s@]+\.edu\.tr$/i.test(normalized);
}

export function extractUniversityDomain(email: string): string {
  const normalized = email.trim().toLocaleLowerCase('tr');
  const at = normalized.lastIndexOf('@');
  return at >= 0 ? normalized.slice(at + 1) : '';
}

export function normalizeEmail(email: string): string {
  return email.trim().toLocaleLowerCase('tr');
}

export function verifyDemoOtp(code: string): boolean {
  return code.trim() === DEMO_OTP;
}
