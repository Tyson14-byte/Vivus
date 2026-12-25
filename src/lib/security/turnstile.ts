/**
 * Optional Cloudflare Turnstile verification for the contact form.
 * When TURNSTILE_SECRET_KEY is not set, this returns "not_configured" and the
 * form relies on honeypot + token timing + rate limits instead.
 */
export type TurnstileResult = "ok" | "failed" | "not_configured";

export function turnstileEnabled(): boolean {
  return Boolean(process.env.TURNSTILE_SECRET_KEY?.trim());
}

export async function verifyTurnstile(
  token: string,
  ip: string,
  reqHost: string,
): Promise<TurnstileResult> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret) return "not_configured";
  if (!token || token.length > 4096) return "failed";

  const form = new FormData();
  form.append("secret", secret);
  form.append("response", token);
  if (ip && ip !== "shared" && ip !== "unknown") form.append("remoteip", ip);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: form,
      signal: controller.signal,
      cache: "no-store",
    });
    if (!res.ok) return "failed";
    const data = (await res.json().catch(() => null)) as
      | { success?: boolean; hostname?: string; action?: string }
      | null;
    if (!data?.success) return "failed";

    const expected =
      process.env.TURNSTILE_EXPECTED_HOSTNAME?.trim().toLowerCase() ||
      reqHost.split(":")[0].toLowerCase();
    if (data.hostname && expected && data.hostname.toLowerCase() !== expected) {
      console.warn("[turnstile] hostname mismatch");
      return "failed";
    }
    return "ok";
  } catch {
    return "failed";
  } finally {
    clearTimeout(timer);
  }
}
