"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Send,
  ShieldCheck,
} from "lucide-react";
import {
  CONTACT_TOPICS,
  CONTACT_TOPICS_EN,
  CONTACT_LIMITS,
} from "@/lib/contact-shared";
import { TURNSTILE_SITE_KEY } from "@/lib/site";
import { localePath, type Lang } from "@/lib/i18n";

interface TurnstileApi {
  render: (
    el: HTMLElement,
    options: {
      sitekey: string;
      callback: (token: string) => void;
      "error-callback"?: () => void;
      "expired-callback"?: () => void;
      theme?: "light" | "dark" | "auto";
      language?: string;
    },
  ) => string;
  reset: (widgetId?: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

type FieldName = "name" | "email" | "phone" | "topic" | "message" | "consent" | "form";

interface FormState {
  name: string;
  email: string;
  phone: string;
  topic: string;
  message: string;
  consent: boolean;
}

const INITIAL: FormState = {
  name: "",
  email: "",
  phone: "",
  topic: "general",
  message: "",
  consent: false,
};

const COPY = {
  hi: {
    nameRequired: "कृपया अपना नाम लिखिए।",
    contactRequired: "ईमेल या मोबाइल नंबर — कम से कम एक दीजिए।",
    emailInvalid: "ईमेल पता सही नहीं लग रहा।",
    phoneInvalid: "10 अंकों का मोबाइल नंबर लिखिए।",
    messageShort: (min: number) => `कृपया थोड़ा विस्तार से लिखिए (कम से कम ${min} अक्षर)।`,
    messageLong: "संदेश 2,000 अक्षरों तक रखिए।",
    consentRequired: "आगे बढ़ने के लिए सहमति बॉक्स पर निशान लगाइए।",
    turnstileWait: "कृपया सुरक्षा जाँच पूरी होने का इंतज़ार कीजिए, फिर भेजिए।",
    genericError: "संदेश नहीं भेजा जा सका। इंटरनेट जाँचकर थोड़ी देर बाद फिर कोशिश कीजिए।",
    successTitle: "आपका संदेश हमें मिल गया",
    successBody:
      "धन्यवाद! हम इस संदर्भ नंबर से आपके संदेश को पहचानेंगे। जवाब उसी ईमेल या मोबाइल नंबर पर दिया जाएगा जो आपने दिया है।",
    refLabel: "आपका संदर्भ नंबर",
    copied: "कॉपी हो गया",
    copyRef: "नंबर कॉपी कीजिए",
    successNote: "संदर्भ नंबर अपने पास लिख लीजिए। इसी नंबर के साथ आगे बात करनी होगी।",
    another: "एक और संदेश भेजना है",
    nameLabel: "आपका नाम",
    namePlaceholder: "जैसे: सुनीता देवी",
    topicLabel: "विषय",
    emailLabel: "ईमेल पता",
    emailPlaceholder: "जैसे: name@example.com",
    phoneLabel: "मोबाइल नंबर",
    phonePlaceholder: "10 अंकों का नंबर",
    contactHint:
      "जवाब के लिए ईमेल या मोबाइल नंबर — कम से कम एक ज़रूरी है। दोनों में से जो आप आराम से देख सकें, वही दीजिए।",
    messageLabel: "अपनी बात लिखिए",
    messagePlaceholder:
      "जैसे: मेरे पिताजी की पेंशन रुकी हुई है और पोर्टल पर 'मृत' दिख रहा है। कृपया बताइए क्या करूँ।",
    chars: (n: number, max: number) => `${n} / ${max} अक्षर`,
    honeypot: "इस बॉक्स को खाली छोड़िए",
    consentPre:
      "मैं सहमत हूँ कि Vivus मेरा संदेश पढ़कर जवाब देने के लिए अपने सर्वर पर सुरक्षित रख सकता है। मैंने ",
    consentLink: "प्राइवेसी नीति",
    consentPost: " पढ़ ली है।",
    turnstileLoad: "सुरक्षा जाँच लोड नहीं हो सकी। पेज दोबारा खोलिए या इंटरनेट जाँचिए।",
    turnstileHint: "स्पैम से बचाने के लिए Cloudflare Turnstile से एक छोटी सुरक्षा जाँच होती है।",
    submitting: "भेजा जा रहा है…",
    send: "संदेश भेजिए",
    privacyNote:
      "आपका संदेश सिर्फ़ जवाब देने के लिए इस्तेमाल होगा। कार्यालय को अपने आप नहीं भेजा जाता।",
    turnstileLang: "hi",
  },
  en: {
    nameRequired: "Please enter your name.",
    contactRequired: "Please give at least one — an email address or a mobile number.",
    emailInvalid: "That email address doesn’t look right.",
    phoneInvalid: "Please enter a 10-digit mobile number.",
    messageShort: (min: number) => `Please write a little more (at least ${min} characters).`,
    messageLong: "Please keep the message within 2,000 characters.",
    consentRequired: "Please tick the consent box to continue.",
    turnstileWait: "Please wait for the security check to finish, then send again.",
    genericError: "The message could not be sent. Please check your internet and try again shortly.",
    successTitle: "We’ve received your message",
    successBody:
      "Thank you! We will identify your message by this reference number. We will reply to the email address or mobile number you gave us.",
    refLabel: "Your reference number",
    copied: "Copied",
    copyRef: "Copy the number",
    successNote: "Please note down the reference number. You will need it for any follow-up.",
    another: "Send another message",
    nameLabel: "Your name",
    namePlaceholder: "e.g. Sunita Devi",
    topicLabel: "Topic",
    emailLabel: "Email address",
    emailPlaceholder: "e.g. name@example.com",
    phoneLabel: "Mobile number",
    phonePlaceholder: "10-digit number",
    contactHint:
      "For a reply we need an email address or a mobile number — at least one. Give whichever you can check comfortably.",
    messageLabel: "Write your message",
    messagePlaceholder:
      "e.g. My father’s pension has stopped and the portal shows him as ‘deceased’. Please tell me what to do.",
    chars: (n: number, max: number) => `${n} / ${max} characters`,
    honeypot: "Leave this box empty",
    consentPre:
      "I agree that Vivus may store my message on its server to read it and reply. I have read the ",
    consentLink: "privacy policy",
    consentPost: ".",
    turnstileLoad: "The security check could not load. Please reload the page or check your internet.",
    turnstileHint: "A short Cloudflare Turnstile security check helps keep spam out.",
    submitting: "Sending…",
    send: "Send message",
    privacyNote:
      "Your message will be used only to reply. It is never sent to any government office automatically.",
    turnstileLang: "en",
  },
} as const;

/** English replacements for the server’s Hindi error messages (which stay Hindi for the Hindi site). */
function englishApiMessage(code: string | undefined, fallback: string, lang: Lang): string {
  if (lang !== "en") return fallback;
  switch (code) {
    case "RATE_LIMITED":
      return "Too many messages have been sent. Please try again in an hour.";
    case "VALIDATION_ERROR":
      return "Please correct the highlighted fields.";
    case "TOKEN_EXPIRED":
      return "This form was open for a while. Please send it again.";
    case "CAPTCHA_FAILED":
      return "The security check did not complete. Please try again shortly.";
    default:
      return COPY.en.genericError;
  }
}

function englishFieldErrors(details: Record<string, string>): Partial<Record<FieldName, string>> {
  const out: Partial<Record<FieldName, string>> = {};
  for (const key of Object.keys(details)) {
    if (key === "name") out.name = COPY.en.nameRequired;
    else if (key === "email") out.email = COPY.en.emailInvalid;
    else if (key === "phone") out.phone = COPY.en.phoneInvalid;
    else if (key === "topic") out.topic = "Please choose a topic.";
    else if (key === "message") out.message = COPY.en.messageShort(CONTACT_LIMITS.messageMin);
    else if (key === "consent") out.consent = COPY.en.consentRequired;
    else if (key === "form") out.form = "Please check the form and try again.";
  }
  return out;
}

export function ContactForm({ lang = "hi" }: { lang?: Lang } = {}) {
  const T = COPY[lang];
  const topics = lang === "en" ? CONTACT_TOPICS_EN : CONTACT_TOPICS;
  const [form, setForm] = useState<FormState>(INITIAL);
  const [honeypot, setHoneypot] = useState("");
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [formError, setFormError] = useState("");
  const [reference, setReference] = useState("");
  const [copied, setCopied] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileError, setTurnstileError] = useState(false);

  const tokenRef = useRef<string>("");
  const tokenFetchedAt = useRef<number>(0);
  const turnstileWidget = useRef<string | null>(null);
  const turnstileContainer = useRef<HTMLDivElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);

  const loadToken = useCallback(async () => {
    try {
      const res = await fetch("/api/contact/token", {
        headers: { Accept: "application/json" },
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = (await res.json()) as { token?: string };
      if (typeof data.token === "string") {
        tokenRef.current = data.token;
        tokenFetchedAt.current = Date.now();
      }
    } catch {
      // The submit handler reports a clear message if the token is missing.
    }
  }, []);

  useEffect(() => {
    void loadToken();
  }, [loadToken]);

  // Cloudflare Turnstile is rendered only when a site key is configured.
  useEffect(() => {
    if (!TURNSTILE_SITE_KEY) return;
    let cancelled = false;

    const renderWidget = () => {
      if (cancelled || !window.turnstile || !turnstileContainer.current) return;
      if (turnstileWidget.current) return;
      turnstileWidget.current = window.turnstile.render(turnstileContainer.current, {
        sitekey: TURNSTILE_SITE_KEY,
        language: T.turnstileLang,
        theme: "light",
        callback: (token) => {
          setTurnstileToken(token);
          setTurnstileError(false);
        },
        "error-callback": () => setTurnstileError(true),
        "expired-callback": () => setTurnstileToken(""),
      });
    };

    if (window.turnstile) {
      renderWidget();
    } else {
      const existing = document.querySelector<HTMLScriptElement>(
        'script[data-vivus-turnstile="1"]',
      );
      if (existing) {
        existing.addEventListener("load", renderWidget, { once: true });
      } else {
        const script = document.createElement("script");
        script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.defer = true;
        script.dataset.vivusTurnstile = "1";
        script.addEventListener("load", renderWidget, { once: true });
        document.head.appendChild(script);
      }
    }

    return () => {
      cancelled = true;
    };
  }, [T.turnstileLang]);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key as FieldName]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  }

  function validateClient(): boolean {
    const next: Partial<Record<FieldName, string>> = {};
    const name = form.name.trim();
    if (name.length < CONTACT_LIMITS.nameMin) next.name = T.nameRequired;
    const email = form.email.trim();
    const phone = form.phone.replace(/\D/g, "");
    if (!email && !phone) {
      next.email = T.contactRequired;
    } else {
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        next.email = T.emailInvalid;
      }
      const normPhone = phone.length === 12 && phone.startsWith("91") ? phone.slice(2) : phone;
      if (phone && !/^[6-9]\d{9}$/.test(normPhone)) {
        next.phone = T.phoneInvalid;
      }
    }
    const message = form.message.trim();
    if (message.length < CONTACT_LIMITS.messageMin) {
      next.message = T.messageShort(CONTACT_LIMITS.messageMin);
    } else if (message.length > CONTACT_LIMITS.messageMax) {
      next.message = T.messageLong;
    }
    if (!form.consent) next.consent = T.consentRequired;
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "submitting") return;

    setFormError("");
    if (!validateClient()) {
      requestAnimationFrame(() => {
        const firstError = document.querySelector<HTMLElement>(".field-error");
        firstError?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
      return;
    }

    if (TURNSTILE_SITE_KEY && !turnstileToken) {
      setTurnstileError(true);
      setFormError(T.turnstileWait);
      return;
    }

    // Refresh the signed timing token if it is older than 90 minutes or missing.
    if (!tokenRef.current || Date.now() - tokenFetchedAt.current > 90 * 60 * 1000) {
      await loadToken();
    }

    setStatus("submitting");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          ...form,
          website: honeypot,
          token: tokenRef.current,
          turnstileToken,
        }),
      });
      const data = (await res.json().catch(() => null)) as
        | {
            ok?: boolean;
            reference?: string;
            error?: string;
            code?: string;
            details?: Record<string, string>;
          }
        | null;

      if (res.ok && data?.ok && data.reference) {
        setReference(data.reference);
        setStatus("success");
        setForm(INITIAL);
        setErrors({});
        setCopied(false);
        void loadToken();
        requestAnimationFrame(() => {
          summaryRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
          summaryRef.current?.focus();
        });
        return;
      }

      if (data?.details) {
        setErrors(
          lang === "en"
            ? englishFieldErrors(data.details)
            : (data.details as Partial<Record<FieldName, string>>),
        );
      }
      if (data?.code === "TOKEN_EXPIRED" || data?.code === "CAPTCHA_FAILED") {
        void loadToken();
        if (window.turnstile && turnstileWidget.current) {
          window.turnstile.reset(turnstileWidget.current);
          setTurnstileToken("");
        }
      }
      setFormError(englishApiMessage(data?.code, data?.error || T.genericError, lang));
      setStatus("error");
    } catch {
      setFormError(T.genericError);
      setStatus("error");
    }
  }

  async function copyReference() {
    try {
      await navigator.clipboard.writeText(reference);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  }

  if (status === "success") {
    return (
      <div
        className="form-success"
        ref={summaryRef}
        tabIndex={-1}
        role="status"
        aria-live="polite"
        lang={lang}
      >
        <span className="form-success-icon" aria-hidden="true">
          <CheckCircle2 size={34} />
        </span>
        <h3>{T.successTitle}</h3>
        <p>{T.successBody}</p>
        <div className="reference-box">
          <span>{T.refLabel}</span>
          <strong>{reference}</strong>
          <button type="button" className="btn btn-secondary btn-xs" onClick={copyReference}>
            {copied ? T.copied : T.copyRef}
          </button>
        </div>
        <p className="form-success-note">{T.successNote}</p>
        <button
          type="button"
          className="btn btn-quiet btn-sm"
          onClick={() => {
            setStatus("idle");
            setReference("");
          }}
        >
          {T.another}
        </button>
      </div>
    );
  }

  const star = <span aria-hidden="true">*</span>;

  return (
    <form className="contact-form" onSubmit={handleSubmit} noValidate lang={lang}>
      <div className="form-status" aria-live="polite">
        {formError ? (
          <p className="form-error-banner" role="alert">
            <AlertCircle size={20} aria-hidden="true" />
            <span>{formError}</span>
          </p>
        ) : null}
      </div>

      <div className="form-row">
        <div className="field">
          <label htmlFor="contact-name">
            {T.nameLabel} {star}
          </label>
          <input
            id="contact-name"
            name="name"
            type="text"
            autoComplete="name"
            maxLength={CONTACT_LIMITS.nameMax}
            value={form.name}
            onChange={(e) => update("name", e.target.value)}
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? "contact-name-error" : undefined}
            placeholder={T.namePlaceholder}
            required
          />
          {errors.name ? (
            <p className="field-error" id="contact-name-error">
              {errors.name}
            </p>
          ) : null}
        </div>

        <div className="field">
          <label htmlFor="contact-topic">{T.topicLabel}</label>
          <select
            id="contact-topic"
            name="topic"
            value={form.topic}
            onChange={(e) => update("topic", e.target.value)}
          >
            {topics.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="form-row">
        <div className="field">
          <label htmlFor="contact-email">{T.emailLabel}</label>
          <input
            id="contact-email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            maxLength={254}
            value={form.email}
            onChange={(e) => update("email", e.target.value)}
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? "contact-email-error" : "contact-contact-hint"}
            placeholder={T.emailPlaceholder}
          />
          {errors.email ? (
            <p className="field-error" id="contact-email-error">
              {errors.email}
            </p>
          ) : null}
        </div>

        <div className="field">
          <label htmlFor="contact-phone">{T.phoneLabel}</label>
          <input
            id="contact-phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            maxLength={16}
            value={form.phone}
            onChange={(e) => update("phone", e.target.value)}
            aria-invalid={errors.phone ? true : undefined}
            aria-describedby={errors.phone ? "contact-phone-error" : "contact-contact-hint"}
            placeholder={T.phonePlaceholder}
          />
          {errors.phone ? (
            <p className="field-error" id="contact-phone-error">
              {errors.phone}
            </p>
          ) : null}
        </div>
      </div>

      <p className="field-hint" id="contact-contact-hint">
        {T.contactHint}
      </p>

      <div className="field">
        <label htmlFor="contact-message">
          {T.messageLabel} {star}
        </label>
        <textarea
          id="contact-message"
          name="message"
          rows={5}
          maxLength={CONTACT_LIMITS.messageMax}
          value={form.message}
          onChange={(e) => update("message", e.target.value)}
          aria-invalid={errors.message ? true : undefined}
          aria-describedby={
            errors.message ? "contact-message-error contact-message-count" : "contact-message-count"
          }
          placeholder={T.messagePlaceholder}
          required
        />
        <p className="field-hint field-count" id="contact-message-count">
          {T.chars(form.message.trim().length, CONTACT_LIMITS.messageMax)}
        </p>
        {errors.message ? (
          <p className="field-error" id="contact-message-error">
            {errors.message}
          </p>
        ) : null}
      </div>

      {/* Honeypot: real visitors never see or fill this field. */}
      <div className="hp-field" aria-hidden="true">
        <label htmlFor="contact-website">{T.honeypot}</label>
        <input
          id="contact-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>

      <div className="field field--check">
        <label htmlFor="contact-consent" className="check-label">
          <input
            id="contact-consent"
            name="consent"
            type="checkbox"
            checked={form.consent}
            onChange={(e) => update("consent", e.target.checked)}
            aria-invalid={errors.consent ? true : undefined}
            aria-describedby={errors.consent ? "contact-consent-error" : undefined}
          />
          <span>
            {T.consentPre}
            <a href={localePath(lang, "/privacy")}>{T.consentLink}</a>
            {T.consentPost} {star}
          </span>
        </label>
        {errors.consent ? (
          <p className="field-error" id="contact-consent-error">
            {errors.consent}
          </p>
        ) : null}
      </div>

      {TURNSTILE_SITE_KEY ? (
        <div className="turnstile-wrap">
          <div ref={turnstileContainer} className="turnstile-slot" />
          {turnstileError ? <p className="field-error">{T.turnstileLoad}</p> : null}
          <p className="field-hint">{T.turnstileHint}</p>
        </div>
      ) : null}

      {errors.form ? <p className="field-error">{errors.form}</p> : null}

      <div className="form-actions">
        <button
          type="submit"
          className="btn btn-primary btn-lg"
          disabled={status === "submitting"}
          aria-busy={status === "submitting"}
        >
          {status === "submitting" ? (
            <>
              <Loader2 size={21} className="spin" aria-hidden="true" />
              {T.submitting}
            </>
          ) : (
            <>
              <Send size={20} aria-hidden="true" />
              {T.send}
            </>
          )}
        </button>
        <p className="form-privacy">
          <ShieldCheck size={18} aria-hidden="true" />
          {T.privacyNote}
        </p>
      </div>
    </form>
  );
}
