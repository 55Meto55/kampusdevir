import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import nodemailer from "npm:nodemailer@6.9.16";

/**
 * Katı .edu.tr kurumsal üniversite alan adı kontrolü.
 * Örn: ogrenci@alparslan.edu.tr, ad.soyad@ogr.itu.edu.tr -> GEÇERLİ
 * Örn: kullanici@gmail.com, sahte@edu.tr.com -> GEÇERSİZ
 */
const STRICT_EDU_TR_REGEX = /^[a-z0-9._%+-]+@([a-z0-9-]+\.)+edu\.tr$/i;
const OTP_EXPIRY_SECONDS = 300; // 5 dakika
const RESEND_COOLDOWN_SECONDS = 45;
const MAX_VERIFY_ATTEMPTS = 5;

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json; charset=utf-8" },
  });
}

function generateSecureSixDigitOtp(): string {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  const code = 100000 + (buf[0] % 900000);
  return String(code);
}

async function hmacSha256Hex(secret: string, payload: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(payload));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function sha256Hex(payload: string): Promise<string> {
  const enc = new TextEncoder();
  const digest = await crypto.subtle.digest("SHA-256", enc.encode(payload));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function extractClientIp(req: Request): string | null {
  const xff = req.headers.get("x-forwarded-for") || req.headers.get("cf-connecting-ip") || "";
  const ip = xff.split(",")[0]?.trim() || "";
  return ip.length >= 3 ? ip : null;
}

async function deriveInternalPassword(email: string, secret: string): Promise<string> {
  const hex = await hmacSha256Hex(secret, `kd-auth-v2:${email}`);
  return `Kd#${hex.slice(0, 28)}9z`;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }

  try {
    const body = await req.json();
    const action = String(body?.action || "").trim().toLowerCase();
    const normalizedEmail = String(body?.email || "").trim().toLowerCase();
    const trimmedName = typeof body?.displayName === "string" ? body.displayName.trim() : "";

    if (!STRICT_EDU_TR_REGEX.test(normalizedEmail)) {
      return jsonResponse(
        {
          error:
            "Kısıt İhlali: Yalnızca geçerli bir .edu.tr uzantılı üniversite e-posta adresi kabul edilir.",
        },
        400
      );
    }

    const universityDomain = normalizedEmail.split("@")[1] || "";
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // =========================================================================
    // 1) OTP GÖNDERİMİ (action = "send")
    // =========================================================================
    if (action === "send") {
      // Cooldown (hız sınırı) kontrolü
      const { data: latestOtp } = await adminClient
        .from("kd_email_otps")
        .select("id, created_at, consumed_at")
        .eq("edu_email", normalizedEmail)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (latestOtp && !latestOtp.consumed_at) {
        const elapsedSec = Math.floor(
          (Date.now() - new Date(latestOtp.created_at).getTime()) / 1000
        );
        if (elapsedSec < RESEND_COOLDOWN_SECONDS) {
          const waitSec = RESEND_COOLDOWN_SECONDS - elapsedSec;
          return jsonResponse(
            {
              error: `Yeni doğrulama kodu istemeden önce lütfen ${waitSec} saniye bekleyin.`,
              retryAfterSeconds: waitSec,
            },
            429
          );
        }
      }

      // Öncelik 1: Sunucu ortam değişkenleri (Resend API veya Kurumsal/Gmail SMTP — sıfır kesintili geçiş)
      // Öncelik 2: service_role kilitli şifreli Supabase Vault (kd_get_smtp_config)
      const resendApiKey = Deno.env.get("RESEND_API_KEY")?.trim();
      const resendFrom = Deno.env.get("SMTP_FROM")?.trim() || Deno.env.get("RESEND_FROM")?.trim();

      const envSmtpUser = Deno.env.get("SMTP_USER")?.trim();
      const envSmtpPass = Deno.env.get("SMTP_PASS")?.trim();
      let smtpCfg: { host?: string; port?: number; user?: string; pass?: string; from?: string } | null = null;

      if (envSmtpUser && envSmtpPass) {
        smtpCfg = {
          host: Deno.env.get("SMTP_HOST")?.trim() || "smtp.gmail.com",
          port: Number(Deno.env.get("SMTP_PORT") || 465),
          user: envSmtpUser,
          pass: envSmtpPass,
          from: Deno.env.get("SMTP_FROM")?.trim() || envSmtpUser,
        };
      } else if (!resendApiKey) {
        const { data: vaultCfg, error: smtpCfgErr } = await adminClient.rpc("kd_get_smtp_config");
        if (!smtpCfgErr && vaultCfg?.user && vaultCfg?.pass) {
          smtpCfg = { ...vaultCfg, from: vaultCfg.user };
        }
      }

      if (!resendApiKey && (!smtpCfg?.user || !smtpCfg?.pass)) {
        return jsonResponse(
          { error: "E-posta sunucu yapılandırması bulunamadı." },
          500
        );
      }

      const otpCode = generateSecureSixDigitOtp();
      const otpHash = await hmacSha256Hex(serviceRoleKey, `kd-otp:${normalizedEmail}:${otpCode}`);
      const expiresAt = new Date(Date.now() + OTP_EXPIRY_SECONDS * 1000).toISOString();

      // Önceki kullanılmamış kodları geçersiz kıl
      await adminClient
        .from("kd_email_otps")
        .update({ consumed_at: new Date().toISOString() })
        .eq("edu_email", normalizedEmail)
        .is("consumed_at", null);

      const { error: insertOtpErr } = await adminClient.from("kd_email_otps").insert({
        edu_email: normalizedEmail,
        university_domain: universityDomain,
        otp_hash: otpHash,
        attempts: 0,
        expires_at: expiresAt,
      });

      if (insertOtpErr) {
        return jsonResponse({ error: insertOtpErr.message }, 500);
      }

      const mailSubject = `${otpCode} — KampüsDevir (.edu.tr) Giriş Doğrulama Kodunuz`;
      const mailText = `Merhaba,\n\nKampüsDevir (${universityDomain}) hesabınız için tek kullanımlık doğrulama kodunuz: ${otpCode}\n\nBu kod 5 dakika boyunca geçerlidir. Kodu kimseyle paylaşmayın.\n\nKampüsDevir — Kampüs İçi Güvenli Paylaşım Ağı`;
      const mailHtml = `
            <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:520px;margin:0 auto;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;background:#ffffff;">
              <div style="background:linear-gradient(135deg,#0d47a1,#1976d2);padding:24px;text-align:center;color:#ffffff;">
                <h1 style="margin:0;font-size:24px;">KampüsDevir</h1>
                <p style="margin:6px 0 0;font-size:13px;opacity:0.9;">.edu.tr Doğrulamalı Kampüs Paylaşım Ağı</p>
              </div>
              <div style="padding:28px 24px;color:#0f172a;">
                <p style="margin:0 0 12px;font-size:15px;">Merhaba,</p>
                <p style="margin:0 0 20px;font-size:14px;color:#475569;line-height:1.5;">
                  <strong>${normalizedEmail}</strong> (${universityDomain}) kurumsal öğrenci hesabınızla giriş yapmak için tek kullanımlık 6 haneli doğrulama kodunuz:
                </p>
                <div style="background:#eff6ff;border:2px dashed #1d4ed8;border-radius:12px;padding:18px;text-align:center;margin:0 0 20px;">
                  <span style="font-size:34px;font-weight:800;letter-spacing:8px;color:#0d47a1;">${otpCode}</span>
                </div>
                <p style="margin:0;font-size:12px;color:#64748b;">
                  • Bu kod <strong>5 dakika</strong> süreyle geçerlidir ve yalnızca bir kez kullanılabilir.<br/>
                  • Bu isteği siz yapmadıysanız bu e-postayı dikkate almayabilirsiniz.
                </p>
              </div>
            </div>
          `;

      try {
        if (resendApiKey && resendFrom) {
          const resendRes = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${resendApiKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              from: `KampüsDevir Kampüs Doğrulama <${resendFrom}>`,
              to: [normalizedEmail],
              subject: mailSubject,
              text: mailText,
              html: mailHtml,
            }),
          });
          if (!resendRes.ok) {
            throw new Error("Mail API failed");
          }
        } else if (smtpCfg?.user && smtpCfg?.pass) {
          // Port 465 -> SSL (secure: true), Port 587 -> STARTTLS (secure: false)
          const smtpPort = Number(smtpCfg.port || 465);
          const transporter = nodemailer.createTransport({
            host: smtpCfg.host || "smtp.gmail.com",
            port: smtpPort,
            secure: smtpPort === 465,
            auth: {
              user: smtpCfg.user,
              pass: smtpCfg.pass,
            },
          });

          await transporter.sendMail({
            from: `"KampüsDevir Kampüs Doğrulama" <${smtpCfg.from || smtpCfg.user}>`,
            to: normalizedEmail,
            subject: mailSubject,
            text: mailText,
            html: mailHtml,
          });
        }
      } catch {
        // Asla SMTP kimlik veya iç sunucu hatasını istemciye sızdırma
        return jsonResponse(
          { error: "Doğrulama e-postası gönderilirken geçici bir sunucu hatası oluştu." },
          502
        );
      }

      return jsonResponse({
        success: true,
        email: normalizedEmail,
        universityDomain,
        expiresInSeconds: OTP_EXPIRY_SECONDS,
        cooldownSeconds: RESEND_COOLDOWN_SECONDS,
      });
    }

    // =========================================================================
    // 2) OTP DOĞRULAMA VE OTURUM AÇMA (action = "verify")
    // =========================================================================
    if (action === "verify") {
      const otpInput = String(body?.otp || "").trim();
      if (!/^\d{6}$/.test(otpInput)) {
        return jsonResponse(
          { error: "Lütfen e-postanıza gelen 6 haneli sayısal doğrulama kodunu girin." },
          400
        );
      }

      const { data: otpRecord } = await adminClient
        .from("kd_email_otps")
        .select("*")
        .eq("edu_email", normalizedEmail)
        .is("consumed_at", null)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!otpRecord) {
        return jsonResponse(
          { error: "Aktif bir doğrulama kodu bulunamadı. Lütfen önce kod gönderin." },
          400
        );
      }

      if (new Date(otpRecord.expires_at).getTime() < Date.now()) {
        await adminClient
          .from("kd_email_otps")
          .update({ consumed_at: new Date().toISOString() })
          .eq("id", otpRecord.id);
        return jsonResponse(
          { error: "Doğrulama kodunun 5 dakikalık süresi doldu. Lütfen yeni kod isteyin." },
          400
        );
      }

      if (otpRecord.attempts >= MAX_VERIFY_ATTEMPTS) {
        await adminClient
          .from("kd_email_otps")
          .update({ consumed_at: new Date().toISOString() })
          .eq("id", otpRecord.id);
        return jsonResponse(
          { error: "Çok fazla hatalı kod denemesi yapıldı. Lütfen yeni kod isteyin." },
          400
        );
      }

      const candidateHash = await hmacSha256Hex(
        serviceRoleKey,
        `kd-otp:${normalizedEmail}:${otpInput}`
      );

      if (candidateHash !== otpRecord.otp_hash) {
        const nextAttempts = otpRecord.attempts + 1;
        await adminClient
          .from("kd_email_otps")
          .update({
            attempts: nextAttempts,
            ...(nextAttempts >= MAX_VERIFY_ATTEMPTS
              ? { consumed_at: new Date().toISOString() }
              : {}),
          })
          .eq("id", otpRecord.id);

        const remaining = Math.max(0, MAX_VERIFY_ATTEMPTS - nextAttempts);
        return jsonResponse(
          {
            error:
              remaining > 0
                ? `Doğrulama kodu hatalı. Kalan deneme hakkınız: ${remaining}`
                : "Deneme hakkınız doldu. Lütfen yeni bir doğrulama kodu isteyin.",
          },
          400
        );
      }

      // Kod doğrulandı -> Tek kullanımlık olarak tüket
      await adminClient
        .from("kd_email_otps")
        .update({ consumed_at: new Date().toISOString() })
        .eq("id", otpRecord.id);

      // Gerçek Supabase Auth kullanıcısını hazırla ve JWT oturumu üret
      const publicClient = createClient(supabaseUrl, anonKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      const internalPassword = await deriveInternalPassword(normalizedEmail, serviceRoleKey);

      let signInRes = await publicClient.auth.signInWithPassword({
        email: normalizedEmail,
        password: internalPassword,
      });

      if (signInRes.error || !signInRes.data.session) {
        const createRes = await adminClient.auth.admin.createUser({
          email: normalizedEmail,
          password: internalPassword,
          email_confirm: true,
          user_metadata: trimmedName.length >= 2 ? { display_name: trimmedName } : undefined,
        });

        if (createRes.error) {
          let existingUserId: string | null = null;
          const { data: kdRow } = await adminClient
            .from("kd_users")
            .select("auth_user_id")
            .eq("edu_email", normalizedEmail)
            .maybeSingle();

          if (kdRow?.auth_user_id) {
            existingUserId = kdRow.auth_user_id;
          } else {
            const { data: listData } = await adminClient.auth.admin.listUsers({
              page: 1,
              perPage: 1000,
            });
            const found = listData?.users?.find(
              (u) => u.email?.toLowerCase() === normalizedEmail
            );
            if (found) existingUserId = found.id;
          }

          if (!existingUserId) {
            return jsonResponse(
              { error: createRes.error.message || "Öğrenci hesabı oluşturulamadı." },
              400
            );
          }

          const upd = await adminClient.auth.admin.updateUserById(existingUserId, {
            password: internalPassword,
            email_confirm: true,
            user_metadata: trimmedName.length >= 2 ? { display_name: trimmedName } : undefined,
          });
          if (upd.error) {
            return jsonResponse({ error: upd.error.message }, 400);
          }
        }

        signInRes = await publicClient.auth.signInWithPassword({
          email: normalizedEmail,
          password: internalPassword,
        });

        if (signInRes.error || !signInRes.data.session || !signInRes.data.user) {
          return jsonResponse(
            { error: signInRes.error?.message || "Oturum başlatılamadı." },
            400
          );
        }
      }

      const authUser = signInRes.data.user!;
      const fallbackName = normalizedEmail.split("@")[0] || "Öğrenci";
      const resolvedName =
        trimmedName.length >= 2
          ? trimmedName
          : authUser.user_metadata?.display_name &&
              String(authUser.user_metadata.display_name).trim().length >= 2
            ? String(authUser.user_metadata.display_name).trim()
            : fallbackName.length >= 2
              ? fallbackName
              : `${fallbackName} Öğrenci`;

      const { data: existingProfile } = await adminClient
        .from("kd_users")
        .select("*")
        .eq("auth_user_id", authUser.id)
        .maybeSingle();

      let profile = existingProfile;
      if (!profile) {
        const { data: inserted, error: insertErr } = await adminClient
          .from("kd_users")
          .insert({
            auth_user_id: authUser.id,
            edu_email: normalizedEmail,
            university_domain: universityDomain,
            display_name: resolvedName,
            trust_score: 100,
          })
          .select("*")
          .single();
        if (insertErr) {
          return jsonResponse({ error: insertErr.message }, 400);
        }
        profile = inserted;
      } else if (trimmedName.length >= 2 && profile.display_name !== trimmedName) {
        const { data: updated } = await adminClient
          .from("kd_users")
          .update({ display_name: trimmedName, updated_at: new Date().toISOString() })
          .eq("id", profile.id)
          .select("*")
          .single();
        if (updated) profile = updated;
      }

      // Sybil anti-gaming sinyali: ham IP saklamadan yalnızca tuzlu SHA-256 hash + cihaz hash kaydet
      try {
        const clientIp = extractClientIp(req);
        const ipHash = clientIp ? await sha256Hex(`kd-ip-salt-v1:${clientIp}`) : null;
        const rawDeviceHash =
          typeof body?.deviceHash === "string" && body.deviceHash.trim().length >= 8
            ? body.deviceHash.trim().slice(0, 128)
            : null;
        if (profile?.id && (ipHash || rawDeviceHash)) {
          await adminClient.from("kd_security_signals").insert({
            user_id: profile.id,
            device_hash: rawDeviceHash,
            ip_hash: ipHash,
            action: "otp_verify",
          });
        }
      } catch {
        // Sinyal kaydı ana oturum açma akışını kesmemeli
      }

      return jsonResponse({
        session: {
          access_token: signInRes.data.session.access_token,
          refresh_token: signInRes.data.session.refresh_token,
        },
        profile,
      });
    }

    return jsonResponse({ error: "Geçersiz işlem türü (send veya verify bekleniyor)." }, 400);
  } catch {
    return jsonResponse(
      { error: "İstek işlenirken beklenmeyen bir sunucu hatası oluştu." },
      500
    );
  }
});
