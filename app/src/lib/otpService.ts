import { isEduTrEmail, isSixDigitOtp, normalizeEmail } from './eduAuth';

const SUPABASE_URL =
  process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://cxmlocdvnqgskdprmcgs.supabase.co';
const SUPABASE_ANON_KEY =
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN4bWxvY2R2bnFnc2tkcHJtY2dzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI5OTE5NzYsImV4cCI6MjA4ODU2Nzk3Nn0.cWPu76Geg3nxfF2CpVNVDQRbys-LPWTLSAF_wUEs3cA';

export type SendOtpResponse = {
  success: boolean;
  error?: string;
  universityDomain?: string;
  expiresInSeconds?: number;
  cooldownSeconds?: number;
};

export type VerifyOtpResponse = {
  success: boolean;
  error?: string;
  email?: string;
  universityDomain?: string;
};

export async function requestRealEduOtp(email: string): Promise<SendOtpResponse> {
  const normalized = normalizeEmail(email);
  if (!isEduTrEmail(normalized)) {
    return {
      success: false,
      error: 'Yalnızca geçerli bir .edu.tr uzantılı üniversite e-posta adresi kabul edilir.',
    };
  }

  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/kd-email-otp`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        action: 'send',
        email: normalized,
      }),
    });

    const payload = await res.json();
    if (!res.ok || payload?.error) {
      return {
        success: false,
        error: payload?.error || 'Doğrulama kodu gönderilemedi.',
        cooldownSeconds: payload?.retryAfterSeconds,
      };
    }

    return {
      success: true,
      universityDomain: payload.universityDomain,
      expiresInSeconds: payload.expiresInSeconds ?? 300,
      cooldownSeconds: payload.cooldownSeconds ?? 45,
    };
  } catch {
    return {
      success: false,
      error: 'İnternet bağlantısı kurulamadı. OTP göndermek için bağlantınızı kontrol edin.',
    };
  }
}

export async function verifyRealEduOtp(
  email: string,
  otpCode: string,
): Promise<VerifyOtpResponse> {
  const normalized = normalizeEmail(email);
  const cleanCode = otpCode.trim();

  if (!isEduTrEmail(normalized)) {
    return {
      success: false,
      error: 'Yalnızca geçerli bir .edu.tr uzantılı üniversite e-posta adresi kabul edilir.',
    };
  }

  if (!isSixDigitOtp(cleanCode)) {
    return {
      success: false,
      error: 'Lütfen e-postanıza gönderilen 6 haneli sayısal doğrulama kodunu girin.',
    };
  }

  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/kd-email-otp`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        action: 'verify',
        email: normalized,
        otp: cleanCode,
      }),
    });

    const payload = await res.json();
    if (!res.ok || payload?.error || !payload?.session?.access_token) {
      return {
        success: false,
        error: payload?.error || 'Doğrulama kodu geçersiz veya süresi dolmuş.',
      };
    }

    return {
      success: true,
      email: normalized,
      universityDomain: payload.profile?.university_domain,
    };
  } catch {
    return {
      success: false,
      error: 'Doğrulama sunucusuna ulaşılamadı. Lütfen internet bağlantınızı kontrol edin.',
    };
  }
}
