/**
 * Katı .edu.tr kurumsal e-posta doğrulama ve alan adı ayrıştırma yardımcıları.
 * Sabit demo OTP kaldırılmış olup gerçek SMTP OTP servisi (kd-email-otp) ile çalışır.
 */

export const OTP_LENGTH = 6;
export const STRICT_EDU_TR_REGEX = /^[a-z0-9._%+-]+@([a-z0-9-]+\.)+edu\.tr$/i;

export function normalizeEmail(email: string): string {
  return email.trim().toLocaleLowerCase('en-US');
}

export function isEduTrEmail(email: string): boolean {
  const normalized = normalizeEmail(email);
  return STRICT_EDU_TR_REGEX.test(normalized);
}

export function extractUniversityDomain(email: string): string {
  const normalized = normalizeEmail(email);
  const at = normalized.lastIndexOf('@');
  return at >= 0 ? normalized.slice(at + 1) : '';
}

export function isSixDigitOtp(code: string): boolean {
  return /^\d{6}$/.test(code.trim());
}
